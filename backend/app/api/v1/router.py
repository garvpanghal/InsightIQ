"""API v1 router — aggregates all endpoint modules."""
from fastapi import APIRouter

from app.api.v1.endpoints import (
    datasets, visualize, detective, health_score, executive_summary, chart_explain, recommendations, ai_status,
)

api_router = APIRouter()
api_router.include_router(datasets.router)
api_router.include_router(visualize.router)
api_router.include_router(detective.router)
api_router.include_router(health_score.router)
api_router.include_router(executive_summary.router)
api_router.include_router(chart_explain.router)
api_router.include_router(recommendations.router)
api_router.include_router(ai_status.router)
