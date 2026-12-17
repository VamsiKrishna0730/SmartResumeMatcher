from __future__ import annotations

from datetime import UTC, datetime
from typing import Protocol

from app.core.exceptions import MiniAppError
from app.jobs.models import (
    CandidateJobDecisionRecord,
    JobWorkflowStatus,
    NormalizedJobRecord,
)


class JobRepository(Protocol):
    """Port interface ready for future Neon PostgreSQL jobs persistence."""

    def save_job(self, candidate_id: str, job: NormalizedJobRecord) -> None: ...

    def list_jobs(self, candidate_id: str) -> list[NormalizedJobRecord]: ...

    def get_job(self, candidate_id: str, job_id: str) -> NormalizedJobRecord | None: ...


class JobDecisionRepository(Protocol):
    """Port interface for future Neon PostgreSQL candidate decision persistence."""

    def record_decision(self, decision: CandidateJobDecisionRecord) -> None: ...

    def get_decision(self, candidate_id: str, job_id: str) -> CandidateJobDecisionRecord | None: ...


class InMemoryCandidateJobRepository:
    """Candidate-scoped in-memory job & decision store enforcing strict tenant isolation."""

    def __init__(self) -> None:
        self._jobs: dict[str, dict[str, NormalizedJobRecord]] = {}
        self._decisions: dict[tuple[str, str], CandidateJobDecisionRecord] = {}

    def save_job(self, candidate_id: str, job: NormalizedJobRecord) -> None:
        bucket = self._jobs.setdefault(candidate_id, {})
        bucket[job.job_id] = job

    def list_jobs(self, candidate_id: str) -> list[NormalizedJobRecord]:
        return list(self._jobs.get(candidate_id, {}).values())

    def get_job(self, candidate_id: str, job_id: str) -> NormalizedJobRecord | None:
        return self._jobs.get(candidate_id, {}).get(job_id)

    def record_decision(self, decision: CandidateJobDecisionRecord) -> None:
        self._decisions[(decision.candidate_id, decision.job_id)] = decision

    def get_decision(self, candidate_id: str, job_id: str) -> CandidateJobDecisionRecord | None:
        return self._decisions.get((candidate_id, job_id))


class CandidateApprovalPolicy:
    """Enforces explicit candidate approval before any resume generation is unlocked."""

    @staticmethod
    def apply_decision(
        *,
        candidate_id: str,
        job: NormalizedJobRecord,
        action: JobWorkflowStatus,
        reason: str | None = None,
        repository: InMemoryCandidateJobRepository | None = None,
    ) -> CandidateJobDecisionRecord:
        if action == JobWorkflowStatus.APPROVED and job.is_expired:
            raise MiniAppError(
                message="Expired opportunities cannot be approved for resume generation.",
                code="expired_job_approval_blocked",
                status_code=400,
            )

        if action not in (
            JobWorkflowStatus.AWAITING_CANDIDATE_APPROVAL,
            JobWorkflowStatus.APPROVED,
            JobWorkflowStatus.DECLINED,
            JobWorkflowStatus.SAVED,
        ):
            raise MiniAppError(
                message=f"Unsupported candidate decision status: {action.value}",
                code="invalid_job_decision",
                status_code=400,
            )

        # Viewing or saving a job NEVER unlocks resume generation; only APPROVED unlocks it
        resume_unlocked = action == JobWorkflowStatus.APPROVED
        job.workflow_status = action
        job.resume_generation_unlocked = resume_unlocked

        decision = CandidateJobDecisionRecord(
            candidate_id=candidate_id,
            job_id=job.job_id,
            workflow_status=action,
            resume_generation_permitted=resume_unlocked,
            application_submitted_externally=False,
            decision_reason=reason,
            decided_at=datetime.now(UTC),
        )
        if repository is not None:
            repository.save_job(candidate_id, job)
            repository.record_decision(decision)
        return decision
