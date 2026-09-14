"""FastAPI application entrypoint.

Run locally (port from PORT / BACKEND_PORT in backend/.env.local):
    uvicorn app.main:app --reload --host 0.0.0.0 --port $PORT
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import __version__
from .api.routes import github, health, incidents, runbooks, sentry, slack
from .config import get_settings


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="SentinelAI Backend",
        version=__version__,
        description=(
            "Autonomous incident response: GitHub commit analysis, ChromaDB "
            "runbook search, Gemini reasoning, and Slack alerting."
        ),
    )

    cors_kwargs: dict[str, object] = {
        "allow_origins": settings.cors_origin_list,
        "allow_credentials": True,
        "allow_methods": ["*"],
        "allow_headers": ["*"],
    }
    if settings.cors_origin_regex:
        cors_kwargs["allow_origin_regex"] = settings.cors_origin_regex

    app.add_middleware(CORSMiddleware, **cors_kwargs)

    app.include_router(health.router)
    app.include_router(github.router)
    app.include_router(slack.router)
    app.include_router(runbooks.router)
    app.include_router(incidents.router)
    app.include_router(sentry.router)

    return app


app = create_app()
