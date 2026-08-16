"""InsightIQ FastAPI entrypoint."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.database import init_db


def create_app() -> FastAPI:
    app = FastAPI(
        title=f"{settings.app_name} API",
        version="0.1.0",
        description="AI Data Analyst — MVP backend",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Initialize DB eagerly (also works under TestClient / gunicorn workers)
    init_db()

    @app.on_event("startup")
    def _startup() -> None:  # pragma: no cover — belt-and-suspenders
        init_db()

    @app.get("/", tags=["health"])
    def root():
        return {"app": settings.app_name, "status": "ok", "docs": "/docs"}

    @app.get("/health", tags=["health"])
    def health():
        return {"status": "healthy"}

    app.include_router(api_router, prefix=settings.api_v1_prefix)
    return app


app = create_app()
