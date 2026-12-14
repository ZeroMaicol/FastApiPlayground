from pydantic_settings import BaseSettings, SettingsConfigDict
import os 
class Settings(BaseSettings):
    PROJECT_NAME: str = "fastapi-react"
    DATABASE_URL: str
    JWT_SECRET: str

    model_config = SettingsConfigDict(
        env_file=f"{os.path.dirname(os.path.abspath(__file__))}/../../../.env",
        env_file_encoding="utf-8",
    )

settings = Settings()