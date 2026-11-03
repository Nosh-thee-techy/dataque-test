from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    jwt_secret: str = "local-dev-secret-change-me"
    jwt_iss: str = "farmer-coop"
    jwt_aud: str = "farmer-coop-app"
    access_ttl_seconds: int = 15 * 60
    refresh_ttl_seconds: int = 7 * 24 * 60 * 60
    database_url: str | None = None
    migrations_dir: str = "../db/migrations"
    seed_path: str = "../db/seed.sql"


settings = Settings()
