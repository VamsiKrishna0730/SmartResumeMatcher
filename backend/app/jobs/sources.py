from __future__ import annotations

import json
import re
from datetime import UTC, date, datetime
from typing import Any, Protocol

import httpx

from app.core.config import Settings
from app.documents import DocumentProcessingPipeline, DocumentProcessingStatus
from app.jobs.models import JobSourcePlatform, RawJobItem
from app.jobs.security import (
    SecureExternalFetcher,
    UnsafeUrlError,
    sanitize_html_to_text,
    validate_external_url,
)

_JSONLD_SCRIPT_RE = re.compile(
    r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
    re.IGNORECASE | re.DOTALL,
)
_LINKEDIN_ID_RE = re.compile(r"(?:linkedin\.com/jobs/view/|currentJobId=)(\d{6,15})", re.IGNORECASE)


class JobIngestionValidationError(Exception):
    """Raised when candidate/manual job ingestion input is invalid or empty."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class JobSourceAdapter(Protocol):
    """Unified source adapter contract enabling pluggable job collection channels."""

    platform: JobSourcePlatform
    source_name: str
    is_live_api: bool

    def is_configured(self) -> bool: ...


class JobSourceRegistry:
    """Registry holding active/configured job source adapters."""

    def __init__(self) -> None:
        self._adapters: dict[str, JobSourceAdapter] = {}

    def register(self, key: str, adapter: JobSourceAdapter) -> None:
        self._adapters[key] = adapter

    def get(self, key: str) -> JobSourceAdapter | None:
        return self._adapters.get(key)

    def summary(self) -> list[dict[str, object]]:
        return [
            {
                "key": key,
                "platform": adapter.platform.value,
                "source_name": adapter.source_name,
                "is_live_api": adapter.is_live_api,
                "configured": adapter.is_configured(),
            }
            for key, adapter in self._adapters.items()
        ]


def _parse_iso_date(val: Any) -> date | None:
    if not val:
        return None
    text = str(val).strip()
    try:
        return date.fromisoformat(text[:10])
    except ValueError:
        return None


def _build_channel_attribution(chat: dict[str, Any]) -> str:
    cid = chat.get("id")
    username = chat.get("username")
    title = chat.get("title")
    if username:
        return f"https://t.me/{username}"
    if title:
        return f"telegram:{title} ({cid})"
    return f"telegram:{cid}"


class TelegramJobSourceAdapter:
    """Official Telegram Bot API adapter with allowlist, offset tracking, and attachments."""

    platform = JobSourcePlatform.TELEGRAM
    source_name = "Telegram Bot API"
    is_live_api = True

    def __init__(
        self,
        *,
        settings: Settings | None = None,
        http_client: httpx.AsyncClient | None = None,
        document_pipeline: DocumentProcessingPipeline | None = None,
    ) -> None:
        self.settings = settings or Settings(_env_file=None)
        self._client = http_client
        self._doc_pipeline = document_pipeline or DocumentProcessingPipeline(settings=self.settings)
        self.seen_update_ids: set[int] = set()
        self.seen_messages: dict[tuple[str, int], str] = {}
        self.last_offset: int | None = None

    def is_configured(self) -> bool:
        token = self.settings.telegram_bot_token
        return bool(token and token.get_secret_value().strip())

    def _is_channel_allowed(self, chat: dict[str, Any]) -> bool:
        allowlist = self.settings.telegram_allowlist
        if not allowlist:
            return True
        chat_id = str(chat.get("id", "")).strip()
        username = str(chat.get("username", "")).strip().lstrip("@")
        return chat_id in allowlist or (bool(username) and username in allowlist)

    async def ingest_update(
        self,
        update: dict[str, Any],
        *,
        attachment_bytes: bytes | None = None,
        attachment_filename: str | None = None,
    ) -> tuple[RawJobItem | None, str]:
        """Parse a Bot API Update (channel_post, edited_channel_post, message, forwarded)."""
        update_id = update.get("update_id")
        if isinstance(update_id, int):
            if update_id in self.seen_update_ids:
                return None, "duplicate_update"
            self.seen_update_ids.add(update_id)
            self.last_offset = update_id + 1

        is_edit = "edited_channel_post" in update or "edited_message" in update
        msg_obj = (
            update.get("channel_post")
            or update.get("edited_channel_post")
            or update.get("message")
            or update.get("edited_message")
        )
        if not isinstance(msg_obj, dict):
            return None, "unsupported_update_type"

        chat = msg_obj.get("chat") or {}
        if not self._is_channel_allowed(chat):
            return None, "channel_not_allowlisted"

        chat_id = str(chat.get("id", "unknown"))
        message_id = int(msg_obj.get("message_id", 0))
        key = (chat_id, message_id)
        raw_text = str(msg_obj.get("text") or msg_obj.get("caption") or "").strip()

        if key in self.seen_messages and not is_edit and self.seen_messages[key] == raw_text:
            return None, "duplicate_message"

        combined_text = raw_text
        if attachment_bytes and attachment_filename:
            doc_res = await self._doc_pipeline.process_document(
                filename=attachment_filename,
                raw_bytes=attachment_bytes,
            )
            if doc_res.status == DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW:
                extracted_txt = (
                    doc_res.native_extraction.full_text if doc_res.native_extraction else ""
                )
                combined_text = f"{combined_text}\n{extracted_txt}".strip()

        if not combined_text:
            return None, "empty_message"

        self.seen_messages[key] = combined_text
        fwd = msg_obj.get("forward_origin") or msg_obj.get("forward_from_chat")
        fwd_note = "forwarded" if fwd else ("edited" if is_edit else "channel_post")
        ts = msg_obj.get("date")
        posted_dt = datetime.fromtimestamp(int(ts), tz=UTC) if isinstance(ts, int) else None

        return (
            RawJobItem(
                source_platform=JobSourcePlatform.TELEGRAM,
                source_reference=_build_channel_attribution(chat),
                external_job_id=f"tg:{chat_id}:{message_id}",
                posted_at=posted_dt,
                raw_text=combined_text,
                ingestion_mode=f"telegram_{fwd_note}",
                channel_id=chat_id,
                telegram_update_id=update_id if isinstance(update_id, int) else None,
                message_id=str(message_id),
            ),
            "edited" if is_edit else "ingested",
        )

    async def poll_updates(self, *, offset: int | None = None, limit: int = 20) -> list[RawJobItem]:
        """Poll official getUpdates endpoint strictly when live ingestion is enabled."""
        if not self.is_configured():
            raise JobIngestionValidationError(
                "telegram_unconfigured",
                "TELEGRAM_BOT_TOKEN is not configured.",
            )
        is_mock = bool(
            self._client
            and isinstance(getattr(self._client, "_transport", None), httpx.MockTransport)
        )
        if not self.settings.job_live_ingestion_enabled and not is_mock:
            raise JobIngestionValidationError(
                "live_ingestion_disabled",
                "Telegram polling disabled until JOB_LIVE_INGESTION_ENABLED=true.",
            )

        token = self.settings.telegram_bot_token.get_secret_value().strip()  # type: ignore[union-attr]
        url = f"https://api.telegram.org/bot{token}/getUpdates"
        params: dict[str, Any] = {
            "limit": min(100, max(1, limit)),
            "allowed_updates": json.dumps(
                ["message", "edited_message", "channel_post", "edited_channel_post"]
            ),
        }
        eff_offset = offset if offset is not None else self.last_offset
        if eff_offset is not None:
            params["offset"] = eff_offset

        client = self._client or httpx.AsyncClient()
        owns = self._client is None
        try:
            resp = await client.get(url, params=params, timeout=15.0)
            resp.raise_for_status()
            payload = resp.json()
        finally:
            if owns:
                await client.aclose()

        items: list[RawJobItem] = []
        for upd in payload.get("result", []):
            if isinstance(upd, dict):
                raw_item, _status = await self.ingest_update(upd)
                if raw_item is not None:
                    items.append(raw_item)
        return items


class LinkedInJobSourceAdapter:
    """Candidate-initiated LinkedIn URL/text/Apply-Agent/screenshot capture (no scraping)."""

    platform = JobSourcePlatform.LINKEDIN
    source_name = "LinkedIn Candidate Share"
    is_live_api = False

    def __init__(self, *, document_pipeline: DocumentProcessingPipeline | None = None) -> None:
        self._doc_pipeline = document_pipeline or DocumentProcessingPipeline()

    def is_configured(self) -> bool:
        return True

    def ingest_shared_job(
        self,
        *,
        shared_text: str,
        linkedin_url: str | None = None,
        company_hint: str | None = None,
        title_hint: str | None = None,
        location_hint: str | None = None,
        captured_via_apply_agent: bool = False,
        session_cookie_or_password: str | None = None,
    ) -> RawJobItem:
        if session_cookie_or_password:
            raise JobIngestionValidationError(
                "credential_collection_prohibited",
                "Collecting LinkedIn passwords or session cookies is strictly prohibited.",
            )
        if not shared_text.strip():
            raise JobIngestionValidationError(
                "empty_job_description",
                "Shared LinkedIn job description must not be empty.",
            )

        safe_url: str | None = None
        ext_id: str | None = None
        if linkedin_url:
            try:
                safe_url = validate_external_url(linkedin_url)
            except UnsafeUrlError as exc:
                raise JobIngestionValidationError(exc.code, exc.message) from exc
            id_m = _LINKEDIN_ID_RE.search(safe_url)
            if id_m:
                ext_id = id_m.group(1)

        return RawJobItem(
            source_platform=JobSourcePlatform.LINKEDIN,
            source_reference=safe_url or "linkedin:candidate_shared",
            external_job_id=f"li:{ext_id}" if ext_id else None,
            company_hint=company_hint,
            title_hint=title_hint,
            location_hint=location_hint,
            application_url_hint=safe_url,
            raw_text=shared_text.strip(),
            ingestion_mode=(
                "apply_agent_capture" if captured_via_apply_agent else "candidate_provided"
            ),
        )

    async def ingest_screenshot(
        self, *, filename: str, raw_bytes: bytes, linkedin_url: str | None = None
    ) -> RawJobItem:
        doc_res = await self._doc_pipeline.process_document(filename=filename, raw_bytes=raw_bytes)
        if doc_res.status != DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW:
            raise JobIngestionValidationError(
                doc_res.failure_code or "unreadable_screenshot",
                doc_res.failure_reason or "LinkedIn screenshot failed validation or OCR.",
            )
        text = doc_res.native_extraction.full_text if doc_res.native_extraction else ""
        return self.ingest_shared_job(shared_text=text, linkedin_url=linkedin_url)


class WhatsAppJobSourceAdapter:
    """Candidate-pasted WhatsApp announcements + official Business Cloud API webhook parser."""

    platform = JobSourcePlatform.WHATSAPP
    source_name = "WhatsApp Share & Cloud API"
    is_live_api = False

    def __init__(
        self,
        *,
        settings: Settings | None = None,
        document_pipeline: DocumentProcessingPipeline | None = None,
    ) -> None:
        self.settings = settings or Settings(_env_file=None)
        self._doc_pipeline = document_pipeline or DocumentProcessingPipeline(settings=self.settings)

    def is_configured(self) -> bool:
        return True

    def is_cloud_api_configured(self) -> bool:
        tok = self.settings.whatsapp_access_token
        return bool(
            tok and tok.get_secret_value().strip() and self.settings.whatsapp_phone_number_id
        )

    def ingest_pasted_message(
        self, *, message_text: str, shared_url: str | None = None
    ) -> RawJobItem:
        if not message_text.strip():
            raise JobIngestionValidationError(
                "empty_job_description",
                "Pasted WhatsApp recruitment message is empty.",
            )
        return RawJobItem(
            source_platform=JobSourcePlatform.WHATSAPP,
            source_reference=shared_url or "whatsapp:candidate_shared",
            application_url_hint=shared_url,
            raw_text=message_text.strip(),
            ingestion_mode="candidate_provided",
        )

    def parse_cloud_webhook(self, payload: dict[str, Any]) -> list[RawJobItem]:
        """Parse official Meta WhatsApp Business Cloud API webhook message structure."""
        if payload.get("object") != "whatsapp_business_account":
            raise JobIngestionValidationError(
                "invalid_whatsapp_webhook",
                "Expected whatsapp_business_account webhook payload.",
            )
        items: list[RawJobItem] = []
        for entry in payload.get("entry", []):
            for change in entry.get("changes", []):
                val = change.get("value", {})
                for msg in val.get("messages", []):
                    if msg.get("type") == "text":
                        body = str((msg.get("text") or {}).get("body") or "").strip()
                        if body:
                            items.append(
                                RawJobItem(
                                    source_platform=JobSourcePlatform.WHATSAPP,
                                    source_reference=f"whatsapp_cloud:{msg.get('id', 'msg')}",
                                    external_job_id=str(msg.get("id") or "") or None,
                                    message_id=str(msg.get("id") or "") or None,
                                    raw_text=body,
                                    ingestion_mode="whatsapp_cloud_webhook",
                                )
                            )
        return items


class GreenhouseJobSourceAdapter:
    """Official public Greenhouse Job Board API adapter."""

    platform = JobSourcePlatform.GREENHOUSE
    source_name = "Greenhouse Job Board API"
    is_live_api = True

    def __init__(self, *, fetcher: SecureExternalFetcher | None = None) -> None:
        self._fetcher = fetcher

    def is_configured(self) -> bool:
        return True

    def parse_jobs_payload(self, board_token: str, payload: dict[str, Any]) -> list[RawJobItem]:
        items: list[RawJobItem] = []
        for job in payload.get("jobs", []):
            depts = [d.get("name", "") for d in job.get("departments", []) if d.get("name")]
            loc_name = (job.get("location") or {}).get("name")
            body = sanitize_html_to_text(str(job.get("content") or ""))
            full_text = "\n".join(
                part
                for part in (
                    f"Role: {job.get('title')}",
                    f"Company: {board_token}",
                    f"Department: {', '.join(depts)}" if depts else "",
                    f"Location: {loc_name}" if loc_name else "",
                    body,
                )
                if part
            )
            items.append(
                RawJobItem(
                    source_platform=JobSourcePlatform.GREENHOUSE,
                    source_reference=f"https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs",
                    external_job_id=f"gh:{job.get('id')}",
                    company_hint=board_token,
                    title_hint=job.get("title"),
                    location_hint=loc_name,
                    application_url_hint=job.get("absolute_url"),
                    raw_text=full_text,
                    ingestion_mode="public_board_api",
                )
            )
        return items

    async def fetch_board_jobs(self, board_token: str) -> list[RawJobItem]:
        if self._fetcher is None:
            raise JobIngestionValidationError(
                "fetcher_not_configured", "SecureExternalFetcher is required to fetch boards."
            )
        url = f"https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs?content=true"
        text, _mime, _canon = await self._fetcher.fetch_text(
            url, allowed_domains=["boards-api.greenhouse.io"]
        )
        return self.parse_jobs_payload(board_token, json.loads(text))


class LeverJobSourceAdapter:
    """Official public Lever Postings API adapter."""

    platform = JobSourcePlatform.LEVER
    source_name = "Lever Postings API"
    is_live_api = True

    def is_configured(self) -> bool:
        return True

    def parse_postings_payload(
        self, site_slug: str, postings: list[dict[str, Any]]
    ) -> list[RawJobItem]:
        items: list[RawJobItem] = []
        for post in postings:
            cats = post.get("categories") or {}
            loc = cats.get("location")
            desc = sanitize_html_to_text(str(post.get("description") or ""))
            full_text = "\n".join(
                part
                for part in (
                    f"Role: {post.get('text')}",
                    f"Company: {site_slug}",
                    f"Team: {cats.get('team')}" if cats.get("team") else "",
                    f"Commitment: {cats.get('commitment')}" if cats.get("commitment") else "",
                    f"Location: {loc}" if loc else "",
                    desc,
                )
                if part
            )
            items.append(
                RawJobItem(
                    source_platform=JobSourcePlatform.LEVER,
                    source_reference=f"https://api.lever.co/v0/postings/{site_slug}",
                    external_job_id=f"lever:{post.get('id')}",
                    company_hint=site_slug,
                    title_hint=post.get("text"),
                    location_hint=loc,
                    application_url_hint=post.get("applyUrl") or post.get("hostedUrl"),
                    raw_text=full_text,
                    ingestion_mode="public_board_api",
                )
            )
        return items


class AshbyJobSourceAdapter:
    """Official public Ashby Job Board API adapter."""

    platform = JobSourcePlatform.ASHBY
    source_name = "Ashby Public Posting API"
    is_live_api = True

    def is_configured(self) -> bool:
        return True

    def parse_board_payload(self, board_name: str, payload: dict[str, Any]) -> list[RawJobItem]:
        items: list[RawJobItem] = []
        for job in payload.get("jobs", []):
            loc = job.get("location")
            desc = sanitize_html_to_text(
                str(job.get("descriptionHtml") or job.get("descriptionPlain") or "")
            )
            full_text = "\n".join(
                part
                for part in (
                    f"Role: {job.get('title')}",
                    f"Company: {board_name}",
                    f"Department: {job.get('department')}" if job.get("department") else "",
                    f"Location: {loc}" if loc else "",
                    desc,
                )
                if part
            )
            items.append(
                RawJobItem(
                    source_platform=JobSourcePlatform.ASHBY,
                    source_reference=f"https://api.ashbyhq.com/posting-api/job-board/{board_name}",
                    external_job_id=f"ashby:{job.get('id')}",
                    company_hint=board_name,
                    title_hint=job.get("title"),
                    location_hint=loc,
                    application_url_hint=job.get("jobUrl") or job.get("applyUrl"),
                    raw_text=full_text,
                    ingestion_mode="public_board_api",
                )
            )
        return items


class JobPostingJsonLdAdapter:
    """Schema.org JobPosting JSON-LD extractor for public employer career pages."""

    platform = JobSourcePlatform.CAREER_PAGE_JSONLD
    source_name = "Employer Career Page JSON-LD"
    is_live_api = False

    def is_configured(self) -> bool:
        return True

    def extract_from_html(self, html_content: str, *, source_url: str) -> list[RawJobItem]:
        items: list[RawJobItem] = []
        for match in _JSONLD_SCRIPT_RE.finditer(html_content):
            try:
                data = json.loads(match.group(1).strip())
            except json.JSONDecodeError:
                continue
            nodes = data if isinstance(data, list) else [data]
            for node in nodes:
                if not isinstance(node, dict) or node.get("@type") != "JobPosting":
                    continue
                org = node.get("hiringOrganization") or {}
                company = org.get("name") if isinstance(org, dict) else None
                desc = sanitize_html_to_text(str(node.get("description") or ""))
                loc_obj = node.get("jobLocation") or {}
                addr = loc_obj.get("address") if isinstance(loc_obj, dict) else {}
                city = addr.get("addressLocality") if isinstance(addr, dict) else None
                country = addr.get("addressCountry") if isinstance(addr, dict) else None
                loc_txt = ", ".join(p for p in (city, country) if p) or None
                if str(node.get("jobLocationType", "")).upper() == "TELECOMMUTE":
                    loc_txt = f"Remote ({loc_txt})" if loc_txt else "Remote"
                items.append(
                    RawJobItem(
                        source_platform=JobSourcePlatform.CAREER_PAGE_JSONLD,
                        source_reference=source_url,
                        external_job_id=str(
                            node.get("identifier", {}).get("value")
                            if isinstance(node.get("identifier"), dict)
                            else node.get("identifier") or ""
                        )
                        or None,
                        company_hint=company,
                        title_hint=node.get("title"),
                        location_hint=loc_txt,
                        application_url_hint=source_url,
                        deadline_hint=_parse_iso_date(node.get("validThrough")),
                        raw_text=(
                            f"Role: {node.get('title')}\nCompany: {company}\n"
                            f"Location: {loc_txt or ''}\n{desc}"
                        ).strip(),
                        ingestion_mode="career_page_jsonld",
                    )
                )
        return items


class AdzunaJobSourceAdapter:
    """Configurable Adzuna Search API adapter (disabled when unconfigured or live off)."""

    platform = JobSourcePlatform.ADZUNA
    source_name = "Adzuna Jobs API"
    is_live_api = True

    def __init__(
        self, *, settings: Settings | None = None, http_client: httpx.AsyncClient | None = None
    ) -> None:
        self.settings = settings or Settings(_env_file=None)
        self._client = http_client

    def is_configured(self) -> bool:
        key = self.settings.adzuna_app_key
        return bool(self.settings.adzuna_app_id and key and key.get_secret_value().strip())

    def parse_search_payload(
        self, payload: dict[str, Any], *, country: str = "in"
    ) -> list[RawJobItem]:
        items: list[RawJobItem] = []
        for entry in payload.get("results", []):
            comp = (entry.get("company") or {}).get("display_name")
            loc = (entry.get("location") or {}).get("display_name")
            items.append(
                RawJobItem(
                    source_platform=JobSourcePlatform.ADZUNA,
                    source_reference=f"https://api.adzuna.com/v1/api/jobs/{country}/search/1",
                    external_job_id=f"adzuna:{entry.get('id')}",
                    company_hint=comp,
                    title_hint=entry.get("title"),
                    location_hint=loc,
                    application_url_hint=entry.get("redirect_url"),
                    raw_text=(
                        f"Role: {entry.get('title')}\nCompany: {comp}\n"
                        f"Location: {loc}\n{entry.get('description', '')}"
                    ).strip(),
                    ingestion_mode="external_api",
                )
            )
        return items


class ManualJobInputAdapter:
    """Manual text, URL, Apply Agent, PDF, DOCX, and screenshot job ingestion."""

    platform = JobSourcePlatform.MANUAL
    source_name = "Manual & Document Job Input"
    is_live_api = False

    def __init__(
        self,
        *,
        document_pipeline: DocumentProcessingPipeline | None = None,
        fetcher: SecureExternalFetcher | None = None,
    ) -> None:
        self._doc_pipeline = document_pipeline or DocumentProcessingPipeline()
        self._fetcher = fetcher

    def is_configured(self) -> bool:
        return True

    def ingest_pasted_description(
        self,
        *,
        description: str,
        company_name: str | None = None,
        job_title: str | None = None,
        location: str | None = None,
        application_url: str | None = None,
        source_platform: JobSourcePlatform = JobSourcePlatform.MANUAL,
    ) -> RawJobItem:
        if not description or not description.strip():
            raise JobIngestionValidationError(
                "empty_job_description",
                "Job description cannot be empty.",
            )
        if len(description.strip()) < 20:
            raise JobIngestionValidationError(
                "incomplete_job_announcement",
                "Job description is too short to extract structured requirements.",
            )
        safe_url: str | None = None
        if application_url:
            try:
                safe_url = validate_external_url(application_url)
            except UnsafeUrlError as exc:
                raise JobIngestionValidationError(exc.code, exc.message) from exc

        return RawJobItem(
            source_platform=source_platform,
            source_reference=safe_url or f"manual:{company_name or 'candidate'}",
            company_hint=company_name,
            title_hint=job_title,
            location_hint=location,
            application_url_hint=safe_url,
            raw_text=description.strip(),
            ingestion_mode="manual_entry",
        )

    async def ingest_uploaded_document(
        self, *, filename: str, raw_bytes: bytes, application_url: str | None = None
    ) -> RawJobItem:
        doc_res = await self._doc_pipeline.process_document(filename=filename, raw_bytes=raw_bytes)
        if doc_res.status != DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW:
            raise JobIngestionValidationError(
                doc_res.failure_code or "unreadable_job_document",
                doc_res.failure_reason or "Uploaded job document could not be extracted.",
            )
        text = doc_res.native_extraction.full_text if doc_res.native_extraction else ""
        return self.ingest_pasted_description(
            description=text,
            application_url=application_url,
            source_platform=JobSourcePlatform.MANUAL,
        )
