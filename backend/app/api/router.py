from fastapi import APIRouter

from app.api.v1 import health as health_v1

api_v1_router = APIRouter()
api_v1_router.include_router(health_v1.router)
