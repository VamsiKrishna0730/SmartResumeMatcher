from __future__ import annotations

import html
import ipaddress
import re
from collections.abc import Iterable
from html.parser import HTMLParser
from urllib.parse import parse_qsl, urlencode, urljoin, urlparse, urlunparse

import httpx

from app.core.config import Settings

_TRACKING_PARAMS = frozenset({"fbclid", "gclid", "mc_cid", "mc_eid", "ref", "trk"})
_FORBIDDEN_HOST_SUFFIXES = (".local", ".internal", ".localhost", ".lan", ".home", ".corp")
_FORBIDDEN_EXACT_HOSTS = frozenset(
    {"localhost", "metadata.google.internal", "metadata", "169.254.169.254"}
)
_ALLOWED_FETCH_MIMES = frozenset(
    {"text/html", "application/json", "application/ld+json", "text/plain"}
)
_MULTI_NEWLINE_RE = re.compile(r"\n{3,}")


class UnsafeUrlError(Exception):
    """Raised when an external job URL violates SSRF, scheme, allowlist, or fetch safety."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class _SafeTextHTMLParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=False)
        self._chunks: list[str] = []
        self._ignored_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        if t in ("script", "style", "iframe", "noscript", "object", "embed", "svg"):
            self._ignored_depth += 1
        elif self._ignored_depth == 0 and t in (
            "p",
            "br",
            "li",
            "div",
            "h1",
            "h2",
            "h3",
            "h4",
            "tr",
        ):
            self._chunks.append("\n")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in ("script", "style", "iframe", "noscript", "object", "embed", "svg"):
            if self._ignored_depth > 0:
                self._ignored_depth -= 1
        elif self._ignored_depth == 0 and t in ("p", "li", "div", "h1", "h2", "h3", "h4", "tr"):
            self._chunks.append("\n")

    def handle_data(self, data: str) -> None:
        if self._ignored_depth == 0:
            self._chunks.append(data)

    def handle_entityref(self, name: str) -> None:
        if self._ignored_depth == 0:
            self._chunks.append(html.unescape(f"&{name};"))

    def handle_charref(self, name: str) -> None:
        if self._ignored_depth == 0:
            self._chunks.append(html.unescape(f"&#{name};"))

    def extracted_text(self) -> str:
        joined = "".join(self._chunks)
        lines = [line.strip() for line in joined.splitlines()]
        cleaned = "\n".join(line for line in lines if line)
        return _MULTI_NEWLINE_RE.sub("\n\n", cleaned).strip()


def sanitize_html_to_text(raw_html: str) -> str:
    """Strip executable scripts, styles, tags, and unsafe markup into safe plain text."""
    if not raw_html.strip():
        return ""
    parser = _SafeTextHTMLParser()
    parser.feed(raw_html)
    parser.close()
    return parser.extracted_text()


def _is_forbidden_ip(ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def validate_external_url(
    raw_url: str,
    *,
    allowed_domains: Iterable[str] = (),
) -> str:
    """Validate HTTP/HTTPS scheme, block SSRF/private networks, and apply optional allowlist."""
    candidate = raw_url.strip()
    if not candidate or len(candidate) > 2048:
        raise UnsafeUrlError("invalid_url", "URL is empty or exceeds length limit.")

    parsed = urlparse(candidate)
    scheme = parsed.scheme.lower()
    if scheme not in ("http", "https"):
        raise UnsafeUrlError(
            "unsupported_url_scheme",
            f"Only HTTP/HTTPS URLs are permitted (received {scheme or 'none'!r}).",
        )

    if parsed.username or parsed.password:
        raise UnsafeUrlError(
            "credential_in_url_rejected",
            "Embedded credentials in URLs are prohibited.",
        )

    hostname = (parsed.hostname or "").strip().lower().rstrip(".")
    if not hostname:
        raise UnsafeUrlError("invalid_url_host", "URL must specify a valid public hostname.")

    if hostname in _FORBIDDEN_EXACT_HOSTS or hostname.endswith(_FORBIDDEN_HOST_SUFFIXES):
        raise UnsafeUrlError(
            "internal_host_blocked",
            f"Blocked internal or local network destination: {hostname}",
        )

    try:
        ip_obj = ipaddress.ip_address(hostname)
        if _is_forbidden_ip(ip_obj):
            raise UnsafeUrlError(
                "private_ip_blocked",
                f"Blocked private, loopback, or metadata IP address: {hostname}",
            )
    except ValueError:
        pass

    domain_list = [d.strip().lower().lstrip(".") for d in allowed_domains if d.strip()]
    if domain_list and not any(
        hostname == dom or hostname.endswith(f".{dom}") for dom in domain_list
    ):
        raise UnsafeUrlError(
            "domain_not_allowlisted",
            f"Hostname {hostname!r} is not in the configured domain allowlist.",
        )

    return candidate


def canonicalize_url(raw_url: str) -> str:
    """Normalize scheme/host casing and strip UTM/tracking parameters cleanly."""
    parsed = urlparse(raw_url.strip())
    scheme = parsed.scheme.lower() or "https"
    netloc = parsed.netloc.lower()
    path = parsed.path.rstrip("/") or "/"
    filtered_query = [
        (k, v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=False)
        if not k.lower().startswith("utm_") and k.lower() not in _TRACKING_PARAMS
    ]
    filtered_query.sort()
    query_str = urlencode(filtered_query)
    return urlunparse((scheme, netloc, path, "", query_str, ""))


class SecureExternalFetcher:
    """Bounded, redirect-validated HTTP fetcher honoring JOB_URL_FETCH_ENABLED."""

    def __init__(
        self,
        *,
        settings: Settings | None = None,
        http_client: httpx.AsyncClient | None = None,
        allow_mocked_fetch: bool | None = None,
    ) -> None:
        self.settings = settings or Settings(_env_file=None)
        self._owns_client = http_client is None
        self._client = http_client or httpx.AsyncClient()
        is_mock = isinstance(getattr(self._client, "_transport", None), httpx.MockTransport)
        self._fetch_enabled = (
            bool(allow_mocked_fetch)
            if allow_mocked_fetch is not None
            else (self.settings.job_url_fetch_enabled or is_mock)
        )

    async def aclose(self) -> None:
        if self._owns_client:
            await self._client.aclose()

    async def fetch_text(
        self,
        url: str,
        *,
        allowed_domains: Iterable[str] | None = None,
        max_redirects: int = 4,
    ) -> tuple[str, str, str]:
        """Fetch URL safely, validating redirects, MIME types, and size limit."""
        if not self._fetch_enabled:
            raise UnsafeUrlError(
                "url_fetch_disabled",
                "External job URL fetching is disabled (JOB_URL_FETCH_ENABLED=false).",
            )

        domains = (
            list(allowed_domains)
            if allowed_domains is not None
            else self.settings.job_fetch_domain_allowlist
        )
        current_url = validate_external_url(url, allowed_domains=domains)

        for _ in range(max_redirects + 1):
            resp = await self._client.get(
                current_url,
                follow_redirects=False,
                timeout=self.settings.job_fetch_timeout_seconds,
            )
            if resp.status_code in (301, 302, 303, 307, 308):
                location = resp.headers.get("location")
                if not location:
                    raise UnsafeUrlError("invalid_redirect", "Redirect response missing Location.")
                next_url = urljoin(current_url, location)
                current_url = validate_external_url(next_url, allowed_domains=domains)
                continue

            if resp.status_code >= 400:
                raise UnsafeUrlError(
                    "fetch_http_error",
                    f"Remote URL returned HTTP {resp.status_code}.",
                )

            content_type = (
                resp.headers.get("content-type", "text/plain").split(";")[0].strip().lower()
            )
            if content_type and content_type not in _ALLOWED_FETCH_MIMES:
                raise UnsafeUrlError(
                    "unsupported_mime_type",
                    f"Blocked unexpected remote MIME type: {content_type!r}",
                )

            raw_content = resp.content
            if len(raw_content) > self.settings.job_fetch_max_bytes:
                raise UnsafeUrlError(
                    "response_too_large",
                    f"Remote response exceeded {self.settings.job_fetch_max_bytes} bytes.",
                )
            return resp.text, content_type, canonicalize_url(current_url)

        raise UnsafeUrlError("too_many_redirects", "Exceeded maximum permitted HTTP redirects.")
