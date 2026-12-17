from __future__ import annotations

from datetime import date

from app.ai.router import CyclicAIRouter
from app.core.config import Settings
from app.jobs.extraction import JobDescriptionExtractor
from app.jobs.models import NormalizedJobRecord, RawJobItem
from app.jobs.normalization import JobDeduplicationService, JobNormalizer
from app.jobs.repository import InMemoryCandidateJobRepository


class JobIngestionService:
    """Orchestrates JD extraction, normalization, quality analysis, and candidate deduplication."""

    def __init__(
        self,
        *,
        settings: Settings | None = None,
        extractor: JobDescriptionExtractor | None = None,
        normalizer: JobNormalizer | None = None,
        deduplicator: JobDeduplicationService | None = None,
        repository: InMemoryCandidateJobRepository | None = None,
        ai_router: CyclicAIRouter | None = None,
    ) -> None:
        self.settings = settings or Settings(_env_file=None)
        self.extractor = extractor or JobDescriptionExtractor(ai_router=ai_router)
        self.normalizer = normalizer or JobNormalizer()
        self.deduplicator = deduplicator or JobDeduplicationService()
        self.repository = repository or InMemoryCandidateJobRepository()

    async def ingest_raw_item(
        self,
        *,
        candidate_id: str,
        raw_item: RawJobItem,
        use_ai: bool | None = None,
        reference_date: date | None = None,
    ) -> list[NormalizedJobRecord]:
        """Extract one or more jobs from a raw announcement and persist candidate-scoped."""
        allow_ai = self.settings.job_ai_extraction_enabled if use_ai is None else bool(use_ai)
        extracted_list = await self.extractor.extract_jobs(raw_item, use_ai_enrichment=allow_ai)

        existing = self.repository.list_jobs(candidate_id)
        results: list[NormalizedJobRecord] = []
        for posting in extracted_list:
            normalized = self.normalizer.normalize(posting, reference_date=reference_date)
            deduped = self.deduplicator.deduplicate(normalized, existing)
            if not deduped.is_duplicate:
                self.repository.save_job(candidate_id, deduped)
                existing.append(deduped)
            elif deduped.is_updated_listing and deduped.duplicate_of_job_id:
                updated_existing = self.repository.get_job(
                    candidate_id, deduped.duplicate_of_job_id
                )
                if updated_existing is not None:
                    self.repository.save_job(candidate_id, updated_existing)
            results.append(deduped)

        return results


class JobDiscoveryService:
    """High-level candidate-scoped discovery coordinator across registered sources."""

    def __init__(
        self,
        *,
        ingestion_service: JobIngestionService | None = None,
        repository: InMemoryCandidateJobRepository | None = None,
    ) -> None:
        self.repository = repository or InMemoryCandidateJobRepository()
        self.ingestion_service = ingestion_service or JobIngestionService(
            repository=self.repository
        )

    async def ingest_and_list(
        self,
        *,
        candidate_id: str,
        raw_items: list[RawJobItem],
        use_ai: bool | None = None,
        reference_date: date | None = None,
    ) -> list[NormalizedJobRecord]:
        all_results: list[NormalizedJobRecord] = []
        for item in raw_items:
            ingested = await self.ingestion_service.ingest_raw_item(
                candidate_id=candidate_id,
                raw_item=item,
                use_ai=use_ai,
                reference_date=reference_date,
            )
            all_results.extend(ingested)
        return all_results

    def list_candidate_jobs(self, candidate_id: str) -> list[NormalizedJobRecord]:
        return self.repository.list_jobs(candidate_id)
