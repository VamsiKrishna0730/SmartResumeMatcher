from enum import StrEnum


class WorkflowStatus(StrEnum):
    """Canonical lifecycle statuses for asynchronous MINI workflows."""

    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    LOCKED = "locked"
