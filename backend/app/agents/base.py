from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class AgentContext:
    """Candidate-scoped execution context passed to MINI domain agents."""

    candidate_id: str
    request_id: str


class BaseAgent(Protocol):
    """Contract for single-purpose MINI AI agents."""

    name: str

    async def describe(self) -> str: ...
