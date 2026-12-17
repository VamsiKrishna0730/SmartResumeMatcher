from __future__ import annotations

import io
import os

import docx
import pytest
from app.documents import (
    DocumentCategory,
    DocumentProcessingPipeline,
    DocumentProcessingStatus,
    ExtractionMethod,
    RapidOCRAdapter,
)
from PIL import Image, ImageDraw, ImageFont
from pypdf import PdfWriter


def _load_font(size: int = 28) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    win_arial = "C:/Windows/Fonts/arial.ttf"
    if os.path.exists(win_arial):
        return ImageFont.truetype(win_arial, size)
    return ImageFont.load_default(size=size)


def _pdf_escape(text: str) -> str:
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def build_searchable_text_pdf(pages_lines: list[list[str]]) -> bytes:
    """Create a genuine multi-page searchable PDF using pure-Python PDF 1.4 objects."""
    objects: list[bytes] = []
    # Obj 1: Catalog, Obj 2: Pages, Obj 3: Helvetica Font
    objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
    page_ids = [4 + idx * 2 for idx in range(len(pages_lines))]
    kids_refs = " ".join(f"{pid} 0 R" for pid in page_ids).encode("ascii")
    objects.append(
        b"<< /Type /Pages /Kids ["
        + kids_refs
        + b"] /Count "
        + str(len(pages_lines)).encode("ascii")
        + b" >>"
    )
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")

    for idx, lines in enumerate(pages_lines):
        page_obj_id = 4 + idx * 2
        stream_obj_id = page_obj_id + 1
        cmds: list[str] = ["BT", "/F1 11 Tf", "50 760 Td", "15 TL"]
        for line_idx, line in enumerate(lines):
            escaped = _pdf_escape(line)
            if line_idx == 0:
                cmds.append(f"({escaped}) Tj")
            else:
                cmds.append(f"T* ({escaped}) Tj")
        cmds.append("ET")
        stream_bytes = "\n".join(cmds).encode("latin-1", errors="replace")

        objects.append(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            f"/Resources << /Font << /F1 3 0 R >> >> /Contents {stream_obj_id} 0 R >>".encode(
                "ascii"
            )
        )
        objects.append(
            f"<< /Length {len(stream_bytes)} >>\nstream\n".encode("ascii")
            + stream_bytes
            + b"\nendstream"
        )

    out = bytearray(b"%PDF-1.4\n")
    offsets: list[int] = [0]
    for obj_id, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out.extend(f"{obj_id} 0 obj\n".encode("ascii"))
        out.extend(body)
        out.extend(b"\nendobj\n")

    xref_pos = len(out)
    out.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("ascii"))
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    out.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
        f"startxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    return bytes(out)


def build_scanned_image_png(
    lines: list[str], *, width: int = 1100, height: int = 480, rotate: int = 0
) -> bytes:
    img = Image.new("RGB", (width, height), "white")
    draw = ImageDraw.Draw(img)
    font = _load_font(28)
    y = 40
    for line in lines:
        draw.text((40, y), line, fill="black", font=font)
        y += 48
    if rotate:
        img = img.rotate(rotate, expand=True)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def build_scanned_page_pdf(lines: list[str]) -> bytes:
    img = Image.new("RGB", (1100, 520), "white")
    draw = ImageDraw.Draw(img)
    font = _load_font(28)
    y = 50
    for line in lines:
        draw.text((45, y), line, fill="black", font=font)
        y += 50
    buf = io.BytesIO()
    img.save(buf, format="PDF", resolution=150.0)
    return buf.getvalue()


def build_docx_bytes(paragraphs: list[str], *, table_rows: list[list[str]] | None = None) -> bytes:
    doc = docx.Document()
    for p in paragraphs:
        doc.add_paragraph(p)
    if table_rows:
        tbl = doc.add_table(rows=len(table_rows), cols=len(table_rows[0]))
        for r_idx, row in enumerate(table_rows):
            for c_idx, val in enumerate(row):
                tbl.cell(r_idx, c_idx).text = val
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture(scope="module")
def shared_ocr_adapter() -> RapidOCRAdapter:
    return RapidOCRAdapter(max_workers=2)


@pytest.mark.anyio
async def test_real_01_text_based_resume_pdf(shared_ocr_adapter: RapidOCRAdapter) -> None:
    pdf_bytes = build_searchable_text_pdf(
        [
            [
                "Aarav Mehta",
                "Email: aarav.mehta@example.com | Phone: +91 98111 22334",
                "Location: Bengaluru, India",
                "https://linkedin.com/in/aarav-mehta | https://github.com/aarav-mehta",
                "SUMMARY",
                "Software Engineer building distributed systems.",
                "WORK EXPERIENCE",
                "Backend Engineer at CloudScale Systems (Jan 2024 - Present)",
                "TECHNICAL SKILLS",
                "Python, FastAPI, PostgreSQL, C++, Docker, AWS",
                "EDUCATION",
                "B.Tech in Computer Science, NIT Karnataka (Passing Year: 2024) CGPA: 8.9/10",
                "Project: Career Memory Indexing Pipeline",
            ]
        ]
    )
    pipeline = DocumentProcessingPipeline(ocr_adapter=shared_ocr_adapter)
    res = await pipeline.process_document(filename="aarav_resume.pdf", raw_bytes=pdf_bytes)

    assert res.status == DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW
    assert res.classification is not None
    assert res.classification.category == DocumentCategory.RESUME
    assert res.ocr_results == []  # Native extraction sufficient -> skipped OCR
    assert res.extracted_career_data is not None
    assert res.extracted_career_data.personal.full_name == "Aarav Mehta"
    assert res.extracted_career_data.personal.email == "aarav.mehta@example.com"
    assert "C++" in res.extracted_career_data.technical_skills.programming_languages
    assert "FastAPI" in res.extracted_career_data.technical_skills.frameworks
    assert res.extracted_career_data.education[0].cgpa == "8.9"
    assert res.extracted_career_data.education[0].cgpa_scale == "10"
    assert res.temporary_workspace_cleaned is True


@pytest.mark.anyio
async def test_real_02_and_28_scanned_certificate_image_and_rotated_ocr(
    shared_ocr_adapter: RapidOCRAdapter,
) -> None:
    cert_png = build_scanned_image_png(
        [
            "AWS Certified Solutions Architect - Associate",
            "Awarded to: Aarav Mehta",
            "Issued by: Amazon Web Services",
            "Credential ID: AWS-SAA-99812",
            "Verify: https://aws.amazon.com/verification/AWS-SAA-99812",
        ]
    )
    pipeline = DocumentProcessingPipeline(ocr_adapter=shared_ocr_adapter)
    res = await pipeline.process_document(filename="aws_cert.png", raw_bytes=cert_png)

    assert res.status == DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW
    assert len(res.ocr_results) == 1
    assert res.ocr_results[0].mean_confidence >= 0.75
    assert res.classification is not None
    assert res.classification.category == DocumentCategory.PROFESSIONAL_CERTIFICATION
    assert res.extracted_career_data is not None
    assert res.extracted_career_data.certifications[0].credential_id == "AWS-SAA-99812"
    assert any(
        c.extraction_method == ExtractionMethod.OCR for c in res.extracted_career_data.claims
    )

    # Also test rotated 90-degree scan handled cleanly by preprocessing + RapidOCR
    rotated_png = build_scanned_image_png(
        [
            "CERTIFICATE OF INTERNSHIP",
            "Student Name: Aarav Mehta",
            "Worked as an Intern at Nimbus Labs",
            "May 2023 - Aug 2023",
        ],
        rotate=90,
    )
    rot_res = await pipeline.process_document(filename="rotated_intern.png", raw_bytes=rotated_png)
    assert rot_res.status == DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW
    assert len(rot_res.ocr_results) == 1
    assert rot_res.ocr_results[0].mean_confidence >= 0.70
    assert "Nimbus Labs" in rot_res.native_extraction.full_text


@pytest.mark.anyio
async def test_real_03_and_27_multipage_pdf_preserves_source_pages(
    shared_ocr_adapter: RapidOCRAdapter,
) -> None:
    pdf_bytes = build_searchable_text_pdf(
        [
            [
                "Aarav Mehta",
                "Email: aarav.mehta@example.com",
                "EDUCATION",
                "B.Tech Computer Science, National Institute of Technology",
                "Passing Year: 2024 | CGPA: 8.85/10",
            ],
            [
                "EXPERIENCE",
                "Software Engineer at Vertex Systems (Jun 2024 - Present)",
                "Built FastAPI microservices and PostgreSQL pipelines.",
                "Project: Multi-Tenant Document Router",
            ],
        ]
    )
    pipeline = DocumentProcessingPipeline(ocr_adapter=shared_ocr_adapter)
    res = await pipeline.process_document(filename="multipage_cv.pdf", raw_bytes=pdf_bytes)

    assert res.status == DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW
    assert res.file_info is not None and res.file_info.page_count == 2
    assert res.extracted_career_data is not None
    edu_claims = [c for c in res.extracted_career_data.claims if c.target_category == "education"]
    exp_claims = [c for c in res.extracted_career_data.claims if c.target_category == "experience"]
    assert any(c.source_page == 1 for c in edu_claims)
    assert any(c.source_page == 2 for c in exp_claims)


@pytest.mark.anyio
async def test_real_04_mixed_native_text_and_scanned_pdf(
    shared_ocr_adapter: RapidOCRAdapter,
) -> None:
    native_p1 = build_searchable_text_pdf(
        [
            [
                "Aarav Mehta - Curriculum Vitae",
                "Email: aarav.mehta@example.com",
                "B.Tech Computer Science, NIT Karnataka, Passing Year: 2024",
            ]
        ]
    )
    scanned_p2 = build_scanned_page_pdf(
        [
            "CERTIFICATE OF INTERNSHIP",
            "Awarded to Aarav Mehta",
            "Worked as an Intern at Nimbus Technologies",
            "Credential ID: NIMB-2023-44",
        ]
    )
    writer = PdfWriter()
    writer.append(io.BytesIO(native_p1))
    writer.append(io.BytesIO(scanned_p2))
    out_buf = io.BytesIO()
    writer.write(out_buf)

    pipeline = DocumentProcessingPipeline(ocr_adapter=shared_ocr_adapter)
    res = await pipeline.process_document(
        filename="mixed_portfolio.pdf", raw_bytes=out_buf.getvalue()
    )

    assert res.status == DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW
    assert res.native_extraction is not None
    assert res.native_extraction.pages_requiring_ocr == [2]
    assert res.native_extraction.pages[0].extraction_method == ExtractionMethod.NATIVE_TEXT
    assert res.native_extraction.pages[1].extraction_method == ExtractionMethod.OCR
    assert len(res.ocr_results) == 1
    assert "Nimbus Technologies" in res.native_extraction.full_text


@pytest.mark.anyio
async def test_real_05_to_08_docx_marksheet_internship_experience_and_txt(
    shared_ocr_adapter: RapidOCRAdapter,
) -> None:
    pipeline = DocumentProcessingPipeline(ocr_adapter=shared_ocr_adapter)

    # 5. DOCX Resume with paragraph + table
    docx_bytes = build_docx_bytes(
        [
            "Aarav Mehta",
            "Email: aarav.mehta@example.com",
            "WORK EXPERIENCE",
            "Backend Developer at Horizon Labs (Jul 2024 - Present)",
            "TECHNICAL SKILLS",
            "Python, Next.js, TypeScript, PostgreSQL, Docker",
        ],
        table_rows=[["Degree", "University", "Passing Year"], ["B.Tech", "NIT Karnataka", "2024"]],
    )
    docx_res = await pipeline.process_document(filename="resume.docx", raw_bytes=docx_bytes)
    assert docx_res.status == DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW
    assert docx_res.native_extraction is not None
    assert docx_res.native_extraction.tables_count == 1
    assert docx_res.classification and docx_res.classification.category == DocumentCategory.RESUME

    # 6. Academic Marksheet (CGPA present, no scale -> NO invented percentage conversion)
    marksheet_pdf = build_searchable_text_pdf(
        [
            [
                "UNIVERSITY MARKSHEET - STATEMENT OF MARKS",
                "Student Name: Aarav Mehta",
                "Semester 8 Consolidated Grade Sheet - State Engineering University",
                "B.Tech Computer Science and Engineering",
                "CGPA: 9.12 | Passing Year: 2024",
            ]
        ]
    )
    ms_res = await pipeline.process_document(filename="sem8_marksheet.pdf", raw_bytes=marksheet_pdf)
    assert (
        ms_res.classification
        and ms_res.classification.category == DocumentCategory.UNIVERSITY_MARKSHEET
    )
    assert ms_res.extracted_career_data is not None
    assert ms_res.extracted_career_data.education[0].cgpa == "9.12"
    assert ms_res.extracted_career_data.education[0].percentage is None

    # 7. Internship Certificate
    intern_png = build_scanned_image_png(
        [
            "INTERNSHIP CERTIFICATE",
            "Candidate Name: Aarav Mehta",
            "Summer Intern at Aurora Cloud Technologies",
            "Duration: May 2023 - July 2023",
        ]
    )
    intern_res = await pipeline.process_document(
        filename="internship_cert.png", raw_bytes=intern_png
    )
    assert (
        intern_res.classification
        and intern_res.classification.category == DocumentCategory.INTERNSHIP_CERTIFICATE
    )

    # 8. Experience Letter
    exp_pdf = build_searchable_text_pdf(
        [
            [
                "EXPERIENCE LETTER",
                "To Whom It May Concern",
                "Aarav Mehta served as a Full-time employee and Software Engineer at Orion Labs",
                "Employment Verification Tenure: Jan 2024 - Nov 2026",
            ]
        ]
    )
    exp_res = await pipeline.process_document(filename="experience_letter.pdf", raw_bytes=exp_pdf)
    assert (
        exp_res.classification
        and exp_res.classification.category == DocumentCategory.EXPERIENCE_LETTER
    )

    # Plain TXT profile notes
    txt_res = await pipeline.process_document(
        filename="notes.txt",
        raw_bytes=b"Aarav Mehta\nEmail: aarav.mehta@example.com\nSkills: Python, FastAPI, SQL\n",
    )
    assert txt_res.status == DocumentProcessingStatus.AWAITING_CANDIDATE_REVIEW
    assert "Python" in txt_res.extracted_career_data.technical_skills.programming_languages
