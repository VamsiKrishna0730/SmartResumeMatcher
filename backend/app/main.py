import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_v1_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.core.middleware import RequestIDMiddleware
from app.schemas.health import HealthResponse
from app.services.health_service import build_health_report

logger = logging.getLogger("mini.lifecycle")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Manage startup and graceful shutdown without requiring external credentials."""
    settings = get_settings()
    configure_logging(settings.log_level)
    logger.info(
        "Starting %s backend (env=%s, db_configured=%s)",
        settings.app_name,
        settings.app_env,
        bool(settings.database_url),
    )
    app.state.settings = settings
    yield
    logger.info("Shutting down %s backend cleanly", settings.app_name)


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application instance."""
    settings = get_settings()

    app = FastAPI(
        title=f"{settings.app_name} API",
        version="0.1.0",
        description="MINI Career Intelligence & ATS-Validated Resume Platform API",
        lifespan=lifespan,
    )

    app.add_middleware(RequestIDMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID", "X-Process-Time-Ms"],
    )

    register_exception_handlers(app)

    @app.get("/health", response_model=HealthResponse, tags=["Health"])
    async def root_health(cfg: Settings = Depends(get_settings)) -> HealthResponse:
        return build_health_report(cfg)

    app.include_router(api_v1_router, prefix=settings.api_v1_prefix)
    return app


app = create_app()
