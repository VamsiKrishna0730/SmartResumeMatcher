from __future__ import annotations

import re
from io import BytesIO

import docx
import pypdfium2 as pdfium
from PIL import Image
from pypdf import PdfReader

from app.documents.models import (
    ExtractedPageText,
    ExtractionMethod,
    NativeTextExtractionResult,
    SupportedFileFormat,
    ValidatedFileInfo,
)

_HEADING_CANDIDATE_RE = re.compile(r"^[A-Z][A-Za-z0-9 &/\-]{2,55}$")


def _extract_headings_from_lines(lines: list[str]) -> list[str]:
    headings: list[str] = []
    for line in lines:
        cleaned = line.strip()
        if not cleaned or len(cleaned) > 60:
            continue
        if cleaned.isupper() or _HEADING_CANDIDATE_RE.match(cleaned):
            headings.append(cleaned)
    return headings


def _extract_pdf_native(
    raw_bytes: bytes, *, min_native_chars: int = 35
) -> NativeTextExtractionResult:
    reader = PdfReader(BytesIO(raw_bytes), strict=False)
    pages: list[ExtractedPageText] = []
    pages_requiring_ocr: list[int] = []
    all_headings: list[str] = []
    warnings: list[str] = []

    metadata: dict[str, str] = {}
    if reader.metadata:
        for key in ("/Title", "/Producer", "/Creator", "/CreationDate"):
            val = reader.metadata.get(key)
            if val is not None and str(val).strip():
                metadata[key.lstrip("/").lower()] = str(val).strip()[:200]

    for idx, page in enumerate(reader.pages, start=1):
        try:
            raw_text = page.extract_text() or ""
        except Exception as exc:
            raw_text = ""
            warnings.append(f"Page {idx} native text extraction warning: {type(exc).__name__}")

        normalized = raw_text.replace("\r\n", "\n").replace("\r", "\n").strip()
        non_ws_count = sum(1 for ch in normalized if not ch.isspace())
        paragraphs = [p.strip() for p in re.split(r"\n{2,}", normalized) if p.strip()]
        lines = [line.strip() for line in normalized.splitlines() if line.strip()]
        headings = _extract_headings_from_lines(lines)
        all_headings.extend(headings)

        needs_ocr = non_ws_count < min_native_chars
        if needs_ocr:
            pages_requiring_ocr.append(idx)

        pages.append(
            ExtractedPageText(
                page_number=idx,
                text=normalized,
                paragraphs=paragraphs,
                headings=headings,
                char_count=len(normalized),
                needs_ocr=needs_ocr,
                extraction_method=ExtractionMethod.NATIVE_TEXT,
            )
        )

    full_text = "\n\n".join(p.text for p in pages if p.text).strip()
    return NativeTextExtractionResult(
        pages=pages,
        full_text=full_text,
        metadata=metadata,
        headings=list(dict.fromkeys(all_headings)),
        tables_count=0,
        pages_requiring_ocr=pages_requiring_ocr,
        warnings=warnings,
    )


def _extract_docx_native(raw_bytes: bytes) -> NativeTextExtractionResult:
    document = docx.Document(BytesIO(raw_bytes))
    metadata: dict[str, str] = {}
    props = document.core_properties
    if props.title:
        metadata["title"] = str(props.title).strip()[:200]
    if props.created:
        metadata["created"] = props.created.isoformat()

    pages_paragraphs: dict[int, list[str]] = {1: []}
    pages_headings: dict[int, list[str]] = {1: []}
    current_page = 1

    for para in document.paragraphs:
        xml_str = para._p.xml
        if 'w:type="page"' in xml_str or "<w:lastRenderedPageBreak" in xml_str:
            current_page += 1
            pages_paragraphs.setdefault(current_page, [])
            pages_headings.setdefault(current_page, [])

        text = para.text.strip()
        if not text:
            continue
        pages_paragraphs.setdefault(current_page, []).append(text)
        style_name = (para.style.name or "").lower() if para.style else ""
        if "heading" in style_name or text.isupper():
            pages_headings.setdefault(current_page, []).append(text)

    extracted_tables: list[list[list[str]]] = []
    table_lines: list[str] = []
    for table in document.tables:
        rows_data: list[list[str]] = []
        for row in table.rows:
            cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
            if any(cells):
                rows_data.append(cells)
                table_lines.append(" | ".join(cells))
        if rows_data:
            extracted_tables.append(rows_data)

    pages: list[ExtractedPageText] = []
    all_headings: list[str] = []
    for page_num in sorted(pages_paragraphs.keys()):
        paras = pages_paragraphs[page_num]
        if page_num == 1 and table_lines:
            paras = [*paras, *table_lines]
        page_text = "\n".join(paras).strip()
        headings = pages_headings.get(page_num, [])
        all_headings.extend(headings)
        pages.append(
            ExtractedPageText(
                page_number=page_num,
                text=page_text,
                paragraphs=paras,
                tables=extracted_tables if page_num == 1 else [],
                headings=headings,
                char_count=len(page_text),
                needs_ocr=False,
                extraction_method=ExtractionMethod.NATIVE_TEXT,
            )
        )

    full_text = "\n\n".join(p.text for p in pages if p.text).strip()
    return NativeTextExtractionResult(
        pages=pages,
        full_text=full_text,
        metadata=metadata,
        headings=list(dict.fromkeys(all_headings)),
        tables_count=len(extracted_tables),
        pages_requiring_ocr=[],
    )


def _extract_txt_native(raw_bytes: bytes) -> NativeTextExtractionResult:
    decoded = ""
    warnings: list[str] = []
    for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            decoded = raw_bytes.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    else:
        decoded = raw_bytes.decode("utf-8", errors="replace")
        warnings.append("Used lossy UTF-8 replacement for non-standard text bytes.")

    normalized = decoded.replace("\r\n", "\n").replace("\r", "\n").strip()
    paragraphs = [p.strip() for p in re.split(r"\n{2,}", normalized) if p.strip()]
    lines = [line.strip() for line in normalized.splitlines() if line.strip()]
    headings = _extract_headings_from_lines(lines)

    page = ExtractedPageText(
        page_number=1,
        text=normalized,
        paragraphs=paragraphs,
        headings=headings,
        char_count=len(normalized),
        needs_ocr=False,
        extraction_method=ExtractionMethod.NATIVE_TEXT,
    )
    return NativeTextExtractionResult(
        pages=[page],
        full_text=normalized,
        metadata={"encoding_mode": "safe_text_decode"},
        headings=headings,
        tables_count=0,
        pages_requiring_ocr=[],
        warnings=warnings,
    )


def extract_native_text(
    raw_bytes: bytes,
    file_info: ValidatedFileInfo,
    *,
    min_native_chars: int = 35,
) -> NativeTextExtractionResult:
    """Extract native text synchronously (runs inside worker executor from async pipeline)."""
    fmt = file_info.detected_format
    if fmt == SupportedFileFormat.PDF:
        return _extract_pdf_native(raw_bytes, min_native_chars=min_native_chars)
    if fmt == SupportedFileFormat.DOCX:
        return _extract_docx_native(raw_bytes)
    if fmt == SupportedFileFormat.TXT:
        return _extract_txt_native(raw_bytes)

    # Standalone images require OCR
    return NativeTextExtractionResult(
        pages=[
            ExtractedPageText(
                page_number=1,
                text="",
                char_count=0,
                needs_ocr=True,
                extraction_method=ExtractionMethod.NATIVE_TEXT,
            )
        ],
        full_text="",
        metadata={
            "width": str(file_info.image_width or 0),
            "height": str(file_info.image_height or 0),
        },
        pages_requiring_ocr=[1],
    )


def render_pdf_pages_for_ocr(
    raw_bytes: bytes,
    page_numbers: list[int],
    *,
    scale: float = 2.0,
    max_width: int = 4000,
    max_height: int = 4000,
) -> dict[int, Image.Image]:
    """Render specific PDF pages to PIL RGB images cleanly via pypdfium2."""
    rendered: dict[int, Image.Image] = {}
    if not page_numbers:
        return rendered

    pdf_doc = pdfium.PdfDocument(raw_bytes)
    try:
        total = len(pdf_doc)
        for page_num in page_numbers:
            if page_num < 1 or page_num > total:
                continue
            page = pdf_doc[page_num - 1]
            try:
                bitmap = page.render(scale=scale)
                try:
                    pil_img = bitmap.to_pil().convert("RGB")
                finally:
                    bitmap.close()
            finally:
                page.close()

            if pil_img.width > max_width or pil_img.height > max_height:
                pil_img.thumbnail((max_width, max_height), Image.Resampling.LANCZOS)
            rendered[page_num] = pil_img
    finally:
        pdf_doc.close()

    return rendered
