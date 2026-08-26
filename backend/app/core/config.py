from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    DB_HOST: str = "localhost"
    DB_PORT: int = 3306
    DB_USER: str = "root"
    DB_PASSWORD: str = "password"
    DB_NAME: str = "three_two_one_os"
    DB_POOL_SIZE: int = 5

    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""
    NOTIFICATION_RECIPIENT: str = ""
    EMAIL_ENABLED: bool = True

    API_HOST: str = "127.0.0.1"
    API_PORT: int = 8000
    FRONTEND_ORIGIN: str = "http://localhost:5173"

    SUNDAY_BUFFER_CAP: int = 3
    MAX_TASK_TYPES: int = 2
    DEFAULT_PHASE1_NAME: str = "Academics & Deadlines"
    DEFAULT_PHASE2_NAME: str = "Growth & Projects"
    APP_TIMEZONE: str = "Asia/Kolkata"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
