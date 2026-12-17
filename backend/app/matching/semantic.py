from __future__ import annotations

import math
import re
from collections import Counter
from dataclasses import dataclass
from typing import Protocol

_WORD_RE = re.compile(r"[a-z0-9+#.]{2,}")


@dataclass(frozen=True)
class EmbeddingModelDescriptor:
    """Versioned embedding descriptor ensuring compatible vector comparisons."""

    model_name: str
    model_version: str
    dimensions: int


class EmbeddingProvider(Protocol):
    """Port interface ready for future ChromaDB / local sentence-transformer integration."""

    descriptor: EmbeddingModelDescriptor

    def is_available(self) -> bool: ...

    async def embed_texts(self, texts: list[str]) -> list[list[float]]: ...


class VectorStorePort(Protocol):
    """Future ChromaDB persistence interface without runtime DB dependency."""

    def collection_name(self, kind: str) -> str: ...


class DeferredChromaEmbeddingAdapter:
    """Unconfigured ChromaDB embedding readiness adapter requiring zero model downloads."""

    def __init__(
        self,
        *,
        model_name: str = "BAAI/bge-small-en-v1.5",
        model_version: str = "1.5",
        dimensions: int = 384,
    ) -> None:
        self.descriptor = EmbeddingModelDescriptor(
            model_name=model_name,
            model_version=model_version,
            dimensions=dimensions,
        )

    def is_available(self) -> bool:
        return False

    async def embed_texts(self, texts: list[str]) -> list[list[float]]:
        raise RuntimeError("ChromaDB vector embedding backend is not enabled in offline mode.")


def cosine_similarity(vec_a: list[float], vec_b: list[float]) -> float:
    """Compute validated cosine similarity across equal-dimension vectors."""
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        raise ValueError(f"Incompatible embedding dimensions: {len(vec_a)} vs {len(vec_b)}.")
    dot = sum(a * b for a, b in zip(vec_a, vec_b, strict=True))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return max(0.0, min(1.0, dot / (norm_a * norm_b)))


def validate_embedding_compatibility(
    left: EmbeddingModelDescriptor, right: EmbeddingModelDescriptor
) -> None:
    if left.dimensions != right.dimensions or left.model_name != right.model_name:
        raise ValueError(
            f"Incompatible embedding descriptors: {left.model_name}({left.dimensions}) vs "
            f"{right.model_name}({right.dimensions})."
        )


class TfIdfLexicalMatcher:
    """Deterministic offline TF-IDF cosine similarity fallback (zero model downloads)."""

    @staticmethod
    def tokenize(text: str) -> list[str]:
        return _WORD_RE.findall(text.lower())

    def similarity(self, candidate_text: str, job_text: str) -> float:
        toks_a = self.tokenize(candidate_text)
        toks_b = self.tokenize(job_text)
        if not toks_a or not toks_b:
            return 0.0

        vocab = sorted(set(toks_a) | set(toks_b))
        tf_a = Counter(toks_a)
        tf_b = Counter(toks_b)

        vec_a: list[float] = []
        vec_b: list[float] = []
        for term in vocab:
            df = (1 if tf_a[term] > 0 else 0) + (1 if tf_b[term] > 0 else 0)
            idf = math.log((2.0 + 1.0) / (df + 1.0)) + 1.0
            vec_a.append((tf_a[term] / len(toks_a)) * idf)
            vec_b.append((tf_b[term] / len(toks_b)) * idf)

        return round(cosine_similarity(vec_a, vec_b), 4)
