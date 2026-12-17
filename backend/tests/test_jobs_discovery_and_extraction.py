from __future__ import annotations

import io
import os
from datetime import date

import docx
import httpx
import pytest
from app.core.config import Settings
from app.jobs import (
    AdzunaJobSourceAdapter,
    AshbyJobSourceAdapter,
    EmploymentType,
    ExperienceLevel,
    GreenhouseJobSourceAdapter,
    InMemoryCandidateJobRepository,
    JobDeduplicationService,
    JobDescriptionExtractor,
    JobDiscoveryService,
    JobIngestionValidationError,
    JobNormalizer,
    JobPostingJsonLdAdapter,
    JobRiskCategory,
    JobSourcePlatform,
    JobSourceRegistry,
    LeverJobSourceAdapter,
    LinkedInJobSourceAdapter,
    ManualJobInputAdapter,
    SecureExternalFetcher,
    TelegramJobSourceAdapter,
    UnsafeUrlError,
    WhatsAppJobSourceAdapter,
    sanitize_html_to_text,
    validate_external_url,
)
from PIL import Image, ImageDraw, ImageFont


def _load_font(size: int = 26) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    win_arial = "C:/Windows/Fonts/arial.ttf"
    if os.path.exists(win_arial):
        return ImageFont.truetype(win_arial, size)
    return ImageFont.load_default(size=size)


def _build_pdf(lines: list[str]) -> bytes:
    cmds = ["BT", "/F1 11 Tf", "50 750 Td", "15 TL"]
    for idx, line in enumerate(lines):
        esc = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        cmds.append(f"({esc}) Tj" if idx == 0 else f"T* ({esc}) Tj")
    cmds.append("ET")
    stream = "\n".join(cmds).encode("latin-1")
    objs = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [4 0 R] /Count 1 >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
        b"/Resources << /Font << /F1 3 0 R >> >> /Contents 5 0 R >>",
        f"<< /Length {len(stream)} >>\nstream\n".encode("ascii") + stream + b"\nendstream",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offs = [0]
    for idx, b in enumerate(objs, start=1):
        offs.append(len(out))
        out.extend(f"{idx} 0 obj\n".encode("ascii") + b + b"\nendobj\n")
    xref = len(out)
    out.extend(f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode("ascii"))
    for o in offs[1:]:
        out.extend(f"{o:010d} 00000 n \n".encode("ascii"))
    out.extend(
        f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode(
            "ascii"
        )
    )
    return bytes(out)


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.mark.anyio
async def test_01_to_05_manual_telegram_whatsapp_linkedin_and_multi_job_extraction() -> None:
    repo = InMemoryCandidateJobRepository()
    discovery = JobDiscoveryService(repository=repo)
    manual = ManualJobInputAdapter()
    tg = TelegramJobSourceAdapter(
        settings=Settings(_env_file=None, telegram_allowed_channel_ids="-100999")
    )
    wa = WhatsAppJobSourceAdapter()
    li = LinkedInJobSourceAdapter()

    # Empty description rejected cleanly
    with pytest.raises(JobIngestionValidationError):
        manual.ingest_pasted_description(description="   ")

    # 1. Manual Python Developer JD (mandatory vs preferred + Indian salary + batch)
    manual_raw = manual.ingest_pasted_description(
        company_name="Aurora Cloud AI",
        job_title="Python Developer",
        location="Bengaluru, India",
        description=(
            "Role: Python Developer (Off-campus drive)\n"
            "Eligible Batches: 2025 and 2026 graduates | B.Tech CSE, IT\n"
            "Minimum 7.0 CGPA | No active backlogs\n"
            "CTC: 6-10 LPA\n"
            "Required Skills: Python, FastAPI, Postgres, Docker, JS\n"
            "Preferred Skills: K8s, ML, Redis\n"
            "Apply: https://careers.auroracloud.example/jobs/python-dev?utm_source=tg\n"
            "Deadline: 2099-12-31"
        ),
    )

    # 2. Telegram channel post & edited update + allowlist blocking unauthorized channel
    blocked, status = await tg.ingest_update(
        {"update_id": 10, "channel_post": {"message_id": 1, "chat": {"id": -100111}, "text": "x"}}
    )
    assert blocked is None and status == "channel_not_allowlisted"

    tg_item, tg_status = await tg.ingest_update(
        {
            "update_id": 11,
            "channel_post": {
                "message_id": 42,
                "chat": {"id": -100999, "username": "mini_jobs_in", "type": "channel"},
                "date": 1765000000,
                "text": (
                    "CloudScale Systems - Backend Engineer\n"
                    "Location: Hyderabad (Hybrid)\n"
                    "2-4 years experience | 12-18 LPA\n"
                    "Required: Java, PostgreSQL, Spring Boot\n"
                    "https://cloudscale.example/apply/be-42"
                ),
            },
        }
    )
    assert tg_item is not None and tg_status == "ingested"

    # 3. WhatsApp internship announcement with stipend & PPO
    wa_raw = wa.ingest_pasted_message(
        message_text=(
            "Nimbus Data - AI/ML Engineer Internship + PPO\n"
            "Location: Pune, India (On-site)\n"
            "Stipend: 15,000 INR per month\n"
            "Mandatory Skills: Python, PyTorch, SQL\n"
            "Apply: https://nimbusdata.example/intern-aiml"
        )
    )
    assert wa.is_cloud_api_configured() is False

    # 4. LinkedIn shared description (no password/cookie permitted)
    with pytest.raises(JobIngestionValidationError) as cred_err:
        li.ingest_shared_job(shared_text="Engineer role", session_cookie_or_password="cookie=xyz")
    assert cred_err.value.code == "credential_collection_prohibited"

    li_raw = li.ingest_shared_job(
        shared_text=(
            "Vertex Systems - Data Engineer\nLocation: Remote\n"
            "3+ years experience\nMandatory: Python, PySpark, AWS, SQL\n"
        ),
        linkedin_url="https://www.linkedin.com/jobs/view/3981234567/?utm_source=share",
        captured_via_apply_agent=True,
    )
    assert li_raw.external_job_id == "li:3981234567"

    # 5. Multiple jobs inside a single WhatsApp/Telegram digest
    digest_raw = wa.ingest_pasted_message(
        message_text=(
            "1. AlphaFin - Python Developer\n"
            "Location: Mumbai | 8 LPA | Required: Python, Django\n"
            "Apply: https://alphafin.example/py\n"
            "2. BetaMetrics - Data Analyst\n"
            "Location: Chennai | 6 LPA | Required: SQL, Power BI, Excel\n"
            "Apply: https://betametrics.example/da\n"
            "3. GammaUI - Frontend Developer\n"
            "Location: Remote | 10 LPA | Required: TypeScript, React, Next.js\n"
            "Apply: https://gammaui.example/fe"
        )
    )

    jobs = await discovery.ingest_and_list(
        candidate_id="cand-1",
        raw_items=[manual_raw, tg_item, wa_raw, li_raw, digest_raw],
    )
    assert len(jobs) == 7  # 4 single + 3 separated multi-jobs

    # Verify Java != JavaScript, aliases normalized, mandatory vs preferred separated
    aurora = next(j for j in jobs if j.extracted.company_name == "Aurora Cloud AI")
    assert "JavaScript" in aurora.extracted.skills.mandatory_skills
    assert "Java" not in aurora.extracted.skills.mandatory_skills
    assert "Kubernetes" in aurora.extracted.skills.preferred_skills
    assert aurora.extracted.education.graduation_batches == [2025, 2026]
    assert aurora.extracted.education.minimum_cgpa == 7.0
    assert aurora.extracted.education.backlog_allowed is False
    assert aurora.extracted.compensation.lpa_min == 6.0
    assert aurora.extracted.compensation.lpa_max == 10.0

    # Verify multi-job links did not cross-contaminate between AlphaFin, BetaMetrics, GammaUI
    alpha = next(j for j in jobs if j.extracted.company_name == "AlphaFin")
    beta = next(j for j in jobs if j.extracted.company_name == "BetaMetrics")
    gamma = next(j for j in jobs if j.extracted.company_name == "GammaUI")
    assert alpha.canonical_application_url == "https://alphafin.example/py"
    assert beta.canonical_application_url == "https://betametrics.example/da"
    assert gamma.canonical_application_url == "https://gammaui.example/fe"
    assert "Django" in alpha.extracted.skills.mandatory_skills
    assert "SQL" in beta.extracted.skills.mandatory_skills
    assert "React" in gamma.extracted.skills.mandatory_skills


@pytest.mark.anyio
async def test_06_to_14_documents_ocr_dedup_repost_skills_and_distinct_openings() -> None:
    manual = ManualJobInputAdapter()
    extractor = JobDescriptionExtractor()
    normalizer = JobNormalizer()
    dedup = JobDeduplicationService()

    # 6. PDF JD extraction (C vs C++ distinction + unknown salary)
    pdf_bytes = _build_pdf(
        [
            "Role: Software Developer (Java Full Stack Developer Track)",
            "Company: QuantumSoft",
            "Location: Bengaluru, India",
            "Required Skills: C++, C, C#, Java, React Native, NoSQL",
            "Preferred Skills: Spring Boot",
            "Salary: Competitive (Not disclosed)",
        ]
    )
    pdf_raw = await manual.ingest_uploaded_document(filename="jd.pdf", raw_bytes=pdf_bytes)
    pdf_postings = await extractor.extract_jobs(pdf_raw)
    qsoft = normalizer.normalize(pdf_postings[0])
    assert {"C++", "C", "C#", "Java", "React Native", "NoSQL"} <= set(
        qsoft.extracted.skills.mandatory_skills
    )
    assert "JavaScript" not in qsoft.extracted.skills.mandatory_skills
    assert "React" not in qsoft.extracted.skills.mandatory_skills
    assert "SQL" not in qsoft.extracted.skills.mandatory_skills
    assert qsoft.extracted.compensation.is_disclosed is False
    assert "salary_not_disclosed" in qsoft.extracted.missing_information

    # 7. DOCX JD extraction (Fresher graduate trainee)
    doc = docx.Document()
    doc.add_paragraph("Company: NexaCore Pvt. Ltd.")
    doc.add_paragraph("Role: Graduate Trainee Software Developer")
    doc.add_paragraph("Freshers hiring (2026 graduates) | Mandatory Skills: Python, SQL")
    buf = io.BytesIO()
    doc.save(buf)
    docx_raw = await manual.ingest_uploaded_document(filename="jd.docx", raw_bytes=buf.getvalue())
    docx_job = (await extractor.extract_jobs(docx_raw))[0]
    assert docx_job.experience_level == ExperienceLevel.FRESHER
    assert docx_job.employment_type == EmploymentType.FULL_TIME

    # 8. Real OCR screenshot JD extraction
    img = Image.new("RGB", (1100, 420), "white")
    draw = ImageDraw.Draw(img)
    font = _load_font(26)
    lines = [
        "Orion Labs - Data Engineer",
        "Location: Hyderabad, India",
        "Required Skills: Python, PySpark, Apache Spark, AWS",
        "CTC: 14 LPA",
    ]
    for i, ln in enumerate(lines):
        draw.text((40, 40 + i * 50), ln, fill="black", font=font)
    png_buf = io.BytesIO()
    img.save(png_buf, format="PNG")
    img_raw = await manual.ingest_uploaded_document(
        filename="jd_screenshot.png", raw_bytes=png_buf.getvalue()
    )
    img_postings = await extractor.extract_jobs(img_raw)
    assert img_postings[0].company_name == "Orion Labs"
    assert "PySpark" in img_postings[0].skills.mandatory_skills

    # 9 & 10. Duplicate across Telegram vs LinkedIn & distinct city opening NOT merged
    tg_job = normalizer.normalize(
        (
            await extractor.extract_jobs(
                manual.ingest_pasted_description(
                    description=(
                        "Company: Aurora AI\nRole: Python Developer\nLocation: Bengaluru\n"
                        "Required: Python, FastAPI\nhttps://aurora.example/jobs/101"
                    ),
                    source_platform=JobSourcePlatform.TELEGRAM,
                )
            )
        )[0]
    )
    li_dup = normalizer.normalize(
        (
            await extractor.extract_jobs(
                manual.ingest_pasted_description(
                    description=(
                        "Company: Aurora AI\nRole: Python Developer\nLocation: Bengaluru\n"
                        "Required: Python, FastAPI\nhttps://aurora.example/jobs/101?utm_source=li"
                    ),
                    source_platform=JobSourcePlatform.LINKEDIN,
                )
            )
        )[0]
    )
    deduped = dedup.deduplicate(li_dup, [tg_job])
    assert deduped.is_duplicate is True
    assert len(deduped.source_attributions) == 2

    different_city = normalizer.normalize(
        (
            await extractor.extract_jobs(
                manual.ingest_pasted_description(
                    description=(
                        "Company: Aurora AI\nRole: Python Developer\nLocation: Pune\n"
                        "Required: Python, FastAPI\nhttps://aurora.example/jobs/202"
                    ),
                    source_platform=JobSourcePlatform.LINKEDIN,
                )
            )
        )[0]
    )
    diff_res = dedup.deduplicate(different_city, [tg_job])
    assert diff_res.is_duplicate is False


@pytest.mark.anyio
async def test_21_and_34_expired_risk_url_security_and_official_api_parsers() -> None:
    extractor = JobDescriptionExtractor()
    normalizer = JobNormalizer()
    manual = ManualJobInputAdapter()

    # 21. Expired deadline & suspicious fee risk detection
    expired_raw = manual.ingest_pasted_description(
        description=(
            "Role: Software Developer\nCompany: Unverified Corp\n"
            "Pay Rs 2500 registration fee before interview.\n"
            "Apply: https://bit.ly/demo-apply\nDeadline: 2020-01-01"
        )
    )
    norm_exp = normalizer.normalize(
        (await extractor.extract_jobs(expired_raw))[0], reference_date=date(2026, 12, 17)
    )
    assert norm_exp.is_expired is True
    risk_cats = {r.category for r in norm_exp.quality_report.risk_indicators}
    assert JobRiskCategory.EXPIRED_DEADLINE in risk_cats
    assert JobRiskCategory.SUSPICIOUS_PAYMENT_REQUEST in risk_cats
    assert JobRiskCategory.UNVERIFIED_LINK in risk_cats

    # 34. Unsafe SSRF/scheme URLs blocked & HTML <script> stripped cleanly
    for bad_url in (
        "file:///etc/passwd",
        "http://127.0.0.1:8000/secret",
        "http://localhost:3000/api",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "https://user:pass@public.example.com/job",
    ):
        with pytest.raises(UnsafeUrlError):
            validate_external_url(bad_url)

    assert "Apply now" in sanitize_html_to_text("<p>Apply now</p><script>stealTokens()</script>")
    assert "stealTokens" not in sanitize_html_to_text("<p>Apply</p><script>stealTokens()</script>")

    # Redirect SSRF protection in SecureExternalFetcher with mocked HTTP transport
    async def redirect_handler(request: httpx.Request) -> httpx.Response:
        if "public.example" in str(request.url):
            return httpx.Response(302, headers={"location": "http://127.0.0.1:8080/admin"})
        return httpx.Response(200, text="should never reach")

    client = httpx.AsyncClient(transport=httpx.MockTransport(redirect_handler))
    fetcher = SecureExternalFetcher(http_client=client, allow_mocked_fetch=True)
    with pytest.raises(UnsafeUrlError) as redir_err:
        await fetcher.fetch_text("https://public.example/jobs/1")
    assert redir_err.value.code == "private_ip_blocked"
    await client.aclose()

    # Official Greenhouse, Lever, Ashby, Adzuna, JSON-LD payload parsers + Registry
    registry = JobSourceRegistry()
    gh = GreenhouseJobSourceAdapter()
    lv = LeverJobSourceAdapter()
    ash = AshbyJobSourceAdapter()
    adz = AdzunaJobSourceAdapter()
    jld = JobPostingJsonLdAdapter()
    registry.register("greenhouse", gh)
    registry.register("lever", lv)
    registry.register("ashby", ash)
    registry.register("adzuna", adz)

    assert adz.is_configured() is False  # Unconfigured when ADZUNA credentials omitted
    assert (
        len(
            gh.parse_jobs_payload(
                "acme",
                {
                    "jobs": [
                        {
                            "id": 1,
                            "title": "Backend Engineer",
                            "location": {"name": "Remote"},
                            "content": "<p>Python</p>",
                        }
                    ]
                },
            )
        )
        == 1
    )
    assert (
        len(
            lv.parse_postings_payload(
                "acme", [{"id": "l1", "text": "ML Engineer", "categories": {"location": "NY"}}]
            )
        )
        == 1
    )
    assert (
        len(
            ash.parse_board_payload(
                "acme", {"jobs": [{"id": "a1", "title": "Frontend", "location": "SF"}]}
            )
        )
        == 1
    )
    assert (
        len(
            jld.extract_from_html(
                '<script type="application/ld+json">{"@type":"JobPosting",'
                '"title":"Data Analyst","hiringOrganization":{"name":"FinCo"}}</script>',
                source_url="https://finco.example/careers",
            )
        )
        == 1
    )
