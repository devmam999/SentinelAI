"""Central application settings.

All configuration is read from environment variables (or a local ``.env`` file)
so nothing sensitive is ever committed. Access settings through
``get_settings()`` which is cached for the lifetime of the process.
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env.local", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # --- Gemini (AI) ---
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-2.5-flash"
    gemini_embedding_model: str = "gemini-embedding-001"

    # --- GitHub ---
    github_token: str | None = None
    github_api_url: str = "https://api.github.com"
    github_api_version: str = "2022-11-28"
    # How many recent commits to hand to the model when hunting the bad commit.
    commit_scan_limit: int = 30

    # --- Slack ---
    # Optional global fallback webhook. Per-project webhooks (sent in the request
    # body) always take precedence over this value.
    slack_webhook_url: str | None = None

    # --- ChromaDB (runbook vector store) ---
    chroma_persist_dir: str = "./data/chroma"
    runbooks_collection: str = "runbooks"

    # --- Server ---
    # Public backend URL (no trailing slash). Used to derive SENTRY_REDIRECT_URI when unset.
    backend_url: str | None = None
    # Host/port for uvicorn inside Docker (set via .env.local / Render).
    host: str = "0.0.0.0"
    port: int = 8000
    # Comma-separated browser origins for CORS (local dev defaults in .env.example).
    cors_origins: str = ""
    # Optional regex for extra CORS origins (e.g. Vercel preview deployments).
    cors_origin_regex: str = ""
    # Deployed frontend origin — OAuth return URLs and CORS (e.g. your Vercel URL).
    frontend_url: str | None = None

    # --- Sentry (autonomous mode) ---
    sentry_client_id: str | None = None
    sentry_client_secret: str | None = None
    sentry_redirect_uri: str | None = None
    # Internal Integration client secret (webhook signing). Falls back to sentry_client_secret.
    sentry_webhook_secret: str | None = None

    # --- Supabase admin (server-side Sentry token storage) ---
    supabase_url: str | None = None
    supabase_service_role_key: str | None = None


    @property
    def cors_origin_list(self) -> list[str]:
        origins: list[str] = []
        if self.cors_origins:
            origins.extend(part.strip() for part in self.cors_origins.split(",") if part.strip())
        if self.frontend_url:
            origin = self.frontend_url.rstrip("/")
            if origin not in origins:
                origins.append(origin)
        return origins

    @property
    def sentry_oauth_redirect_uri(self) -> str | None:
        if self.sentry_redirect_uri:
            return self.sentry_redirect_uri.strip()
        if self.backend_url:
            return f"{self.backend_url.rstrip('/')}/api/sentry/callback"
        return None


@lru_cache
def get_settings() -> Settings:
    return Settings()
