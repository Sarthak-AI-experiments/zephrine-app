from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    # Branding (white-label): override per deployment via env
    APP_NAME: str = "Acme Lab"
    BACKEND_URL: str = "https://app.example.com/api"

    # Database settings
    POSTGRES_HOST: str
    POSTGRES_USER: str
    POSTGRES_PORT: int
    POSTGRES_PASSWORD: str
    POSTGRES_DB: str
    SQLALCHEMY_DATABASE_URL: str
    
    # Token settings
    ACCESS_TOKEN_SECRET: str
    REFRESH_TOKEN_SECRET: str
    ALGORITHM: str
    ACCESS_TOKEN_EXPIRE_MINUTES: str
    REFRESH_TOKEN_EXPIRE_DAYS: str
    
    # SSO settings
    SECRET_KEY: str
    SESSION_COOKIE_NAME: str = "session_token"
    
    # Google SSO settings
    GOOGLE_CLIENT_ID: str 
    GOOGLE_CLIENT_SECRET: str
    GOOGLE_REDIRECT_URI: str = "https://app.example.com/api/auth/google/callback"  # Default value, can be overridden by env
    FRONTEND_URL: str = "https://app.example.com"  # Default value, can be overridden by env

    # Mail settings
    MAIL_USERNAME: str
    MAIL_PASSWORD: str
    MAIL_FROM: str
    MAIL_PORT: int
    MAIL_SERVER: str
    MAIL_TLS: bool = True
    MAIL_SSL: bool = False

    #AWS
    S3_BUCKET_NAME: str
    AWS_REGION: str

    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
