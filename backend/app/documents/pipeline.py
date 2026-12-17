from __future__ import annotations

import asyncio
import inspect
import time
import uuid
from collections.abc import Callable
from io import BytesIO
from pathlib import Path
from typing import Any

from PIL import Image

from app.ai.router import CyclicAIRouter
from app.core.config import Settings, get_settings
from app.documents.classification import classify_document
from app.documents.conflicts import (
    CandidateCareerRepository,
    detect_duplicates_and_conflicts,
)
from app.documents.extraction import extract_career_data
from app.documents.identity import verify_document_identity
from app.documents.models import (
    CandidateIdentityContext,
    DocumentProcessingResult,
    DocumentProcessingStatus,
    ExtractionMethod,
    IdentityVerificationStatus,
    OCRPageResult,
    ProcessingProgressEvent,
    SupportedFileFormat,
)
from app.documents.ocr import OCRAdapter, RapidOCRAdapter
from app.documents.security import (
    DocumentValidationError,
    DocumentValidationLimits,
    temporary_document_workspace,
    validate_uploaded_document,
)
from app.documents.text_extraction import extract_native_text, render_pdf_pages_for_ocr


async def _emit_progress(
    events: list[ProcessingProgressEvent],
    stage: DocumentProcessingStatus,
    detail: str,
    callback: Callable[[ProcessingProgressEvent], Any] | None,
) -> None:
    evt = ProcessingProgressEvent(
        stage=stage,
        detail=detail,
        timestamp_epoch=round(time.time(), 4),
    )
    events.append(evt)
    if callback is not None:
        outcome = callback(evt)
        if inspect.isawaitable(outcome):
            await outcome


class DocumentProcessingPipeline:
    """Async, isolated document processing pipeline with strict temp cleanup."""

    def __init__(
        self,
        *,
        settings: Settings | None = None,
        ocr_adapter: OCRAdapter | None = None,
        ai_router: CyclicAIRouter | None = None,
        repository: CandidateCareerRepository | None = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.limits = DocumentValidationLimits.from_settings(self.settings)
        self.ocr_adapter: OCRAdapter = ocr_adapter or RapidOCRAdapter(
            max_workers=self.settings.document_ocr_workers
        )
        self.ai_router = ai_router
        self.repository = repository
        self.last_workspace_path: Path | None = None

    async def process_document(
        self,
        *,
        filename: str,
        raw_bytes: bytes,
        claimed_mime_type: str | None = None,
        candidate_id: str | None = None,
        identity_context: CandidateIdentityContext | None = None,
        use_ai: bool = False,
        ai_consent_granted: bool = False,
        timeout_seconds: float | None = None,
        on_progress: Callable[[ProcessingProgressEvent], Any] | None = None,
        register_on_success: bool = True,
    ) -> DocumentProcessingResult:
        """Validate, extract, OCR, classify, verify identity, and check conflicts."""
        doc_id = f"doc-{uuid.uuid4().hex[:12]}"
        events: list[ProcessingProgressEvent] = []
        current_workspace: Path | None = None
        effective_timeout = (
            timeout_seconds
            if timeout_seconds is not None
            else self.settings.document_processing_timeout_seconds
        )

        async def _run_pipeline() -> DocumentProcessingResult:
            await _emit_progress(
                events,
                DocumentProcessingStatus.RECEIVED,
                "Document payload accepted into temporary processing pipeline.",
                on_progress,
            )
            await _emit_progress(
                events,
                DocumentProcessingStatus.VALIDATING,
                "Running signature, size, archive, XML, and page limits validation.",
                on_progress,
            )

            try:
                file_info = await asyncio.to_thread(
                    validate_uploaded_document,
                    filename=filename,
                    raw_bytes=raw_bytes,
                    claimed_mime_type=claimed_mime_type,
                    limits=self.limits,
                )
            except DocumentValidationError as err:
                terminal = (
                    DocumentProcessingStatus.UNSUPPORTED
                    if err.is_unsupported
                    else DocumentProcessingStatus.EXTRACTION_FAILED
                )
                await _emit_progress(events, terminal, err.message, on_progress)
                return DocumentProcessingResult(
                    document_id=doc_id,
                    candidate_id=candidate_id,
                    status=terminal,
                    progress_events=events,
                    failure_code=err.code,
                    failure_reason=err.message,
                    temporary_workspace_cleaned=True,
                )

            await _emit_progress(
                events,
                DocumentProcessingStatus.VALIDATED,
                f"Validated {file_info.detected_format.value} ({file_info.page_count} page(s)).",
                on_progress,
            )

            # Duplicate fingerprint check in candidate scope before expensive OCR/AI work
            baseline = (
                self.repository.get_baseline(candidate_id)
                if (self.repository is not None and candidate_id is not None)
                else None
            )
            if baseline and file_info.sha256_fingerprint in baseline.document_fingerprints:
                from app.documents.models import StructuredCareerExtraction

                is_dup, dup_conflicts = detect_duplicates_and_conflicts(
                    baseline=baseline,
                    fingerprint=file_info.sha256_fingerprint,
                    extracted=StructuredCareerExtraction(),
                    source_label=file_info.sanitized_filename,
                )
                await _emit_progress(
                    events,
                    DocumentProcessingStatus.DUPLICATE,
                    "Identical document fingerprint already registered for candidate.",
                    on_progress,
                )
                return DocumentProcessingResult(
                    document_id=doc_id,
                    candidate_id=candidate_id,
                    status=DocumentProcessingStatus.DUPLICATE,
                    file_info=file_info,
                    is_duplicate_file=is_dup,
                    conflicts=dup_conflicts,
                    progress_events=events,
                    temporary_workspace_cleaned=True,
                )

            with temporary_document_workspace() as workspace_dir:
                nonlocal current_workspace
                current_workspace = workspace_dir
                self.last_workspace_path = workspace_dir
                staged_path = workspace_dir / file_info.sanitized_filename
                staged_path.write_bytes(raw_bytes)

                await _emit_progress(
                    events,
                    DocumentProcessingStatus.EXTRACTING_TEXT,
                    "Extracting native text, tables, and structure.",
                    on_progress,
                )
                native_res = await asyncio.to_thread(extract_native_text, raw_bytes, file_info)
                warnings: list[str] = [*file_info.security_warnings, *native_res.warnings]
                page_methods: dict[int, ExtractionMethod] = {
                    p.page_number: ExtractionMethod.NATIVE_TEXT for p in native_res.pages
                }
                page_confidences: dict[int, float] = {}
                ocr_results: list[OCRPageResult] = []
                ocr_failed_pages: list[int] = []

                if native_res.pages_requiring_ocr:
                    if (
                        not self.settings.document_ocr_enabled
                        or not self.ocr_adapter.is_available()
                    ):
                        warnings.append(
                            "OCR required on one or more pages, but OCR is disabled or unavailable."
                        )
                        ocr_failed_pages.extend(native_res.pages_requiring_ocr)
                    else:
                        await _emit_progress(
                            events,
                            DocumentProcessingStatus.OCR_PROCESSING,
                            f"Running local CPU OCR on page(s) {native_res.pages_requiring_ocr}.",
                            on_progress,
                        )
                        rendered_images: dict[int, Image.Image] = {}
                        if file_info.detected_format == SupportedFileFormat.PDF:
                            rendered_images = await asyncio.to_thread(
                                render_pdf_pages_for_ocr,
                                raw_bytes,
                                native_res.pages_requiring_ocr,
                                max_width=self.limits.max_image_width,
                                max_height=self.limits.max_image_height,
                            )
                        else:
                            with Image.open(BytesIO(raw_bytes)) as img:
                                rendered_images[1] = img.convert("RGB")

                        for page_num in native_res.pages_requiring_ocr:
                            page_img = rendered_images.get(page_num)
                            if page_img is None:
                                ocr_failed_pages.append(page_num)
                                continue
                            ocr_res = await self.ocr_adapter.recognize_image(
                                page_img, page_number=page_num
                            )
                            ocr_results.append(ocr_res)
                            warnings.extend(ocr_res.warnings)

                            target_page = next(
                                (p for p in native_res.pages if p.page_number == page_num), None
                            )
                            if ocr_res.text:
                                page_methods[page_num] = ExtractionMethod.OCR
                                page_confidences[page_num] = ocr_res.mean_confidence
                                if target_page is not None:
                                    merged = (
                                        f"{target_page.text}\n{ocr_res.text}".strip()
                                        if target_page.text
                                        else ocr_res.text
                                    )
                                    target_page.text = merged
                                    target_page.char_count = len(merged)
                                    target_page.extraction_method = ExtractionMethod.OCR
                            else:
                                ocr_failed_pages.append(page_num)

                combined_full_text = "\n\n".join(
                    p.text for p in native_res.pages if p.text.strip()
                ).strip()
                native_res.full_text = combined_full_text

                if not combined_full_text:
                    await _emit_progress(
                        events,
                        DocumentProcessingStatus.EXTRACTION_FAILED,
                        "No readable native or OCR text could be extracted from document.",
                        on_progress,
                    )
                    return DocumentProcessingResult(
                        document_id=doc_id,
                        candidate_id=candidate_id,
                        status=DocumentProcessingStatus.EXTRACTION_FAILED,
                        file_info=file_info,
                        native_extraction=native_res,
                        ocr_results=ocr_results,
                        progress_events=events,
                        warnings=warnings,
                        failure_code="empty_text_extraction",
                        failure_reason=(
                            "Document produced zero readable text across native and OCR stages."
                        ),
                        temporary_workspace_cleaned=not workspace_dir.exists(),
                    )

                await _emit_progress(
                    events,
                    DocumentProcessingStatus.CLASSIFYING,
                    "Classifying document category.",
                    on_progress,
                )
                classification = await classify_document(
                    combined_full_text,
                    filename=file_info.sanitized_filename,
                    ai_router=self.ai_router,
                    use_ai_fallback=use_ai,
                    consent_granted=ai_consent_granted,
                    request_id=f"{doc_id}-cls",
                )

                await _emit_progress(
                    events,
                    DocumentProcessingStatus.EXTRACTING_INFORMATION,
                    f"Extracting structured career fields ({classification.category.value}).",
                    on_progress,
                )
                extracted = await extract_career_data(
                    pages=native_res.pages,
                    full_text=combined_full_text,
                    category=classification.category,
                    fingerprint=file_info.sha256_fingerprint,
                    page_methods=page_methods,
                    page_confidences=page_confidences,
                    ai_router=self.ai_router,
                    use_ai_enrichment=use_ai,
                    consent_granted=ai_consent_granted,
                    request_id=f"{doc_id}-ext",
                )
                warnings.extend(extracted.warnings)

                await _emit_progress(
                    events,
                    DocumentProcessingStatus.VERIFYING_IDENTITY,
                    "Comparing extracted identity claims against verified profile context.",
                    on_progress,
                )
                ext_names = [extracted.personal.full_name] if extracted.personal.full_name else []
                ext_emails = [extracted.personal.email] if extracted.personal.email else []
                identity_res = verify_document_identity(
                    context=identity_context,
                    extracted_names=ext_names,
                    extracted_emails=ext_emails,
                )

                await _emit_progress(
                    events,
                    DocumentProcessingStatus.CHECKING_CONFLICTS,
                    "Checking extracted records against existing candidate facts.",
                    on_progress,
                )
                is_dup, conflicts = detect_duplicates_and_conflicts(
                    baseline=baseline,
                    fingerprint=file_info.sha256_fingerprint,
                    extracted=extracted,
                    source_label=file_info.sanitized_filename,
                )

                if identity_res.status == IdentityVerificationStatus.MISMATCH:
                    terminal_status = DocumentProcessingStatus.IDENTITY_MISMATCH
                elif ocr_failed_pages:
                    terminal_status = DocumentProcessingStatus.PARTIALLY_EXTRACTED
                else:
                    terminal_status = DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW

                if (
                    register_on_success
                    and self.repository is not None
                    and candidate_id is not None
                    and terminal_status != DocumentProcessingStatus.IDENTITY_MISMATCH
                ):
                    self.repository.register_fingerprint(candidate_id, file_info.sha256_fingerprint)

                await _emit_progress(
                    events,
                    terminal_status,
                    f"Completed with status {terminal_status.value}.",
                    on_progress,
                )
                return DocumentProcessingResult(
                    document_id=doc_id,
                    candidate_id=candidate_id,
                    status=terminal_status,
                    file_info=file_info,
                    native_extraction=native_res,
                    ocr_results=ocr_results,
                    classification=classification,
                    extracted_career_data=extracted,
                    identity_verification=identity_res,
                    is_duplicate_file=is_dup,
                    conflicts=conflicts,
                    progress_events=events,
                    warnings=warnings,
                    temporary_workspace_cleaned=True,
                )

        try:
            result = await asyncio.wait_for(_run_pipeline(), timeout=effective_timeout)
            if current_workspace is not None:
                result.temporary_workspace_cleaned = not current_workspace.exists()
            return result
        except asyncio.CancelledError:
            await _emit_progress(
                events,
                DocumentProcessingStatus.CANCELLED,
                "Document processing cancelled; temporary files cleaned up.",
                on_progress,
            )
            raise
        except TimeoutError:
            await _emit_progress(
                events,
                DocumentProcessingStatus.EXTRACTION_FAILED,
                f"Document processing exceeded {effective_timeout}s timeout.",
                on_progress,
            )
            return DocumentProcessingResult(
                document_id=doc_id,
                candidate_id=candidate_id,
                status=DocumentProcessingStatus.EXTRACTION_FAILED,
                progress_events=events,
                failure_code="processing_timeout",
                failure_reason=f"Processing exceeded {effective_timeout}s deadline.",
                temporary_workspace_cleaned=(
                    not current_workspace.exists() if current_workspace is not None else True
                ),
            )
