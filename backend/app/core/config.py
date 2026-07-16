from pydantic_settings import BaseSettings
from pydantic import ConfigDict
import os

class Settings(BaseSettings):
    PROJECT_NAME: str = "NovaERP REST API"
    API_V1_STR: str = "/api/v1"
    MONGODB_URL: str = "mongodb://127.0.0.1:27017"
    DATABASE_NAME: str = "nova_erp"
    
    JWT_SECRET_KEY: str = "9a304e28cdba768d712ce6a8771da4d01dc8a2d1dcdfa7481baef8c34f2d348a"
    JWT_REFRESH_SECRET_KEY: str = "b81ca82cdb4791ea83bf4d3c3dcf441e8c18bd2f0fa5a4fa9bfcf7faee3017a8"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Seeding defaults
    SEED_ADMIN_EMAIL: str = "admin@novaerp.com"
    SEED_ADMIN_PASSWORD: str = "Admin_password_123!"
    SEED_MANAGER_EMAIL: str = "manager@novaerp.com"
    SEED_MANAGER_PASSWORD: str = "Manager_password_123!"
    SEED_HR_EMAIL: str = "hr@novaerp.com"
    SEED_HR_PASSWORD: str = "HR_password_123!"
    SEED_EMPLOYEE_EMAIL: str = "employee@novaerp.com"
    SEED_EMPLOYEE_PASSWORD: str = "Employee_password_123!"

    model_config = ConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
