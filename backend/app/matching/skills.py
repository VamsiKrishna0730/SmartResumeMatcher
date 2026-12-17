from __future__ import annotations

import re

# Canonical skill -> curated category
SKILL_CATEGORY_MAP: dict[str, str] = {
    "Python": "programming_languages",
    "Java": "programming_languages",
    "JavaScript": "programming_languages",
    "TypeScript": "programming_languages",
    "C": "programming_languages",
    "C++": "programming_languages",
    "C#": "programming_languages",
    "Go": "programming_languages",
    "Rust": "programming_languages",
    "SQL": "programming_languages",
    "HTML": "programming_languages",
    "CSS": "programming_languages",
    "FastAPI": "frameworks",
    "Django": "frameworks",
    "Flask": "frameworks",
    "Spring": "frameworks",
    "Spring Boot": "frameworks",
    "React": "frameworks",
    "React Native": "frameworks",
    "Next.js": "frameworks",
    "Node.js": "frameworks",
    "Express": "frameworks",
    "Angular": "frameworks",
    ".NET": "frameworks",
    "Tailwind CSS": "frameworks",
    "PostgreSQL": "databases",
    "MySQL": "databases",
    "MongoDB": "databases",
    "Redis": "databases",
    "NoSQL": "databases",
    "ChromaDB": "databases",
    "SQLite": "databases",
    "AWS": "cloud_technologies",
    "Azure": "cloud_technologies",
    "GCP": "cloud_technologies",
    "Cloudflare": "cloud_technologies",
    "Vercel": "cloud_technologies",
    "Docker": "tools",
    "Kubernetes": "tools",
    "Git": "tools",
    "GitHub Actions": "tools",
    "CI/CD": "tools",
    "Linux": "tools",
    "Playwright": "tools",
    "Pytest": "tools",
    "Power BI": "tools",
    "Tableau": "tools",
    "Excel": "tools",
    "Pandas": "tools",
    "NumPy": "tools",
    "PySpark": "tools",
    "Apache Spark": "tools",
    "Kafka": "tools",
    "Airflow": "tools",
    "dbt": "tools",
    "Machine Learning": "tools",
    "Deep Learning": "tools",
    "Artificial Intelligence": "tools",
    "PyTorch": "tools",
    "TensorFlow": "tools",
    "ONNX": "tools",
    "scikit-learn": "tools",
    "RAG": "tools",
    "LangChain": "tools",
}

SKILL_ALIASES: dict[str, str] = {
    "js": "JavaScript",
    "ts": "TypeScript",
    "postgres": "PostgreSQL",
    "psql": "PostgreSQL",
    "amazon web services": "AWS",
    "microsoft azure": "Azure",
    "google cloud": "GCP",
    "google cloud platform": "GCP",
    "ml": "Machine Learning",
    "dl": "Deep Learning",
    "ai": "Artificial Intelligence",
    "k8s": "Kubernetes",
    "reactjs": "React",
    "react.js": "React",
    "nextjs": "Next.js",
    "nodejs": "Node.js",
    "node": "Node.js",
    "golang": "Go",
    "dotnet": ".NET",
    "csharp": "C#",
    "cpp": "C++",
    "sklearn": "scikit-learn",
}

SOFT_SKILL_TERMS: tuple[str, ...] = (
    "Communication",
    "Teamwork",
    "Leadership",
    "Problem Solving",
    "Collaboration",
    "Time Management",
    "Analytical Thinking",
)

# Multi-word skills matched before single-word subsets (e.g., Spring Boot before Spring)
_ORDERED_MATCH_TOKENS: list[tuple[str, str]] = sorted(
    [
        *[(s, s) for s in SKILL_CATEGORY_MAP],
        *[(alias, canonical) for alias, canonical in SKILL_ALIASES.items()],
    ],
    key=lambda pair: (-len(pair[0]), pair[0]),
)

# Related transferable skills (NEVER treated as exact matches)
RELATED_SKILL_MAP: dict[str, tuple[str, ...]] = {
    "PostgreSQL": ("MySQL", "SQL"),
    "MySQL": ("PostgreSQL", "SQL"),
    "FastAPI": ("Django", "Flask", "Python"),
    "Django": ("FastAPI", "Flask", "Python"),
    "Next.js": ("React", "TypeScript"),
    "React": ("Next.js",),
    "Spring Boot": ("Spring", "Java"),
    "Spring": ("Spring Boot", "Java"),
    "AWS": ("GCP", "Azure"),
    "Azure": ("AWS", "GCP"),
    "GCP": ("AWS", "Azure"),
    "PyTorch": ("TensorFlow", "Machine Learning"),
    "TensorFlow": ("PyTorch", "Machine Learning"),
    "Deep Learning": ("Machine Learning",),
    "Machine Learning": ("Deep Learning", "scikit-learn"),
    "PySpark": ("Apache Spark", "Python"),
    "Apache Spark": ("PySpark",),
}


def normalize_skill(raw_skill: str) -> str:
    """Normalize known skill aliases cleanly while preserving critical language boundaries."""
    cleaned = " ".join(raw_skill.strip().split())
    if not cleaned:
        return ""
    lower = cleaned.lower()
    if lower in SKILL_ALIASES:
        return SKILL_ALIASES[lower]
    for canonical in SKILL_CATEGORY_MAP:
        if canonical.lower() == lower:
            return canonical
    return cleaned


def normalize_skill_list(raw_skills: list[str]) -> list[str]:
    seen: set[str] = set()
    ordered: list[str] = []
    for item in raw_skills:
        norm = normalize_skill(item)
        if norm and norm.lower() not in seen:
            seen.add(norm.lower())
            ordered.append(norm)
    return ordered


def _find_exact_spans(text: str, token: str) -> list[tuple[int, int]]:
    # Guard boundaries against word/symbol characters so Java != JavaScript, C != C++, SQL != NoSQL
    pattern = re.compile(
        rf"(?<![A-Za-z0-9+#./]){re.escape(token)}(?![A-Za-z0-9+#./])", re.IGNORECASE
    )
    return [(m.start(), m.end()) for m in pattern.finditer(text)]


def extract_skills_from_text(text: str) -> list[str]:
    """Extract canonical technical skills cleanly without blurring distinct skills."""
    if not text.strip():
        return []

    occupied_spans: list[tuple[int, int]] = []
    found: list[str] = []
    seen_lower: set[str] = set()

    def _overlaps(span: tuple[int, int]) -> bool:
        return any(not (span[1] <= s0 or span[0] >= s1) for s0, s1 in occupied_spans)

    for token, canonical in _ORDERED_MATCH_TOKENS:
        spans = _find_exact_spans(text, token)
        if not spans:
            continue
        non_overlapping = [sp for sp in spans if not _overlaps(sp)]
        if non_overlapping:
            occupied_spans.extend(non_overlapping)
            if canonical.lower() not in seen_lower:
                seen_lower.add(canonical.lower())
                found.append(canonical)

    return found


def extract_soft_skills_from_text(text: str) -> list[str]:
    if not text.strip():
        return []
    found: list[str] = []
    for term in SOFT_SKILL_TERMS:
        if _find_exact_spans(text, term):
            found.append(term)
    return found


def categorize_skills(skills: list[str]) -> dict[str, list[str]]:
    buckets: dict[str, list[str]] = {
        "programming_languages": [],
        "frameworks": [],
        "databases": [],
        "cloud_technologies": [],
        "tools": [],
    }
    for skill in normalize_skill_list(skills):
        cat = SKILL_CATEGORY_MAP.get(skill, "tools")
        buckets[cat].append(skill)
    return buckets


def find_transferable_relations(
    *, missing_skills: list[str], candidate_skills: list[str]
) -> list[dict[str, str]]:
    """Identify related/transferable skills without falsely elevating them to exact matches."""
    cand_norm = {normalize_skill(s) for s in candidate_skills}
    relations: list[dict[str, str]] = []
    for miss in normalize_skill_list(missing_skills):
        related_opts = RELATED_SKILL_MAP.get(miss, ())
        matched_rel = [r for r in related_opts if r in cand_norm]
        if matched_rel:
            relations.append(
                {
                    "required_skill": miss,
                    "candidate_related_skill": matched_rel[0],
                    "note": "Transferable experience — not counted as an exact skill match.",
                }
            )
    return relations
