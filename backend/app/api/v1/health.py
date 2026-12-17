from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse
from app.services.health_service import build_health_report

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse, summary="Service & subsystem health")
async def get_health(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return service health along with honest configuration status of subsystems."""
    return build_health_report(settings)
