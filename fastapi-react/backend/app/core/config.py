"""Le variabili di distema hanno priorità su .env"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]

class Settings(BaseSettings):
    DATABASE_URL: str
    JWT_SECRET: str
    JWT_ALGORITHM: str
    JWT_EXPIRATION: int = 30
    FRONTEND_URL: str = "http://localhost:5173"
    ENVIRONMENT: str = "development"
    CSRF_SECRET: str
    @property
    def COOKIE_SECURE(self) -> bool:
        return self.ENVIRONMENT == "production"
    
    @property
    def COOKIE_SAMESITE(self) -> str:
        return "none" if self.ENVIRONMENT == "production" else "lax"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()