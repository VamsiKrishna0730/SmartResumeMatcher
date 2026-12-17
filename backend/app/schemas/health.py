from typing import Literal

from pydantic import BaseModel

ServiceState = Literal["healthy", "configured", "unconfigured", "unavailable"]


class ComponentHealth(BaseModel):
    """Health and configuration state of a single platform subsystem."""

    status: ServiceState
    checked: bool
    detail: str


class HealthResponse(BaseModel):
    """Unified health response returned by /health and /api/v1/health."""

    status: Literal["ok", "degraded"]
    service: str
    environment: str
    version: str
    timestamp: str
    request_id: str
    services: dict[str, ComponentHealth]
    ai_providers: dict[str, ComponentHealth]
