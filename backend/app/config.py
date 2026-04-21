from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    secret_token: str = "change-me"
    enable_swagger: bool = False
    rate_limit_per_hour: int = 200
    together_api_key: str = ""
    google_api_key: str = ""
    together_model: str = "meta-llama/Llama-3.3-70B-Instruct-Turbo"
    mongo_uri: str = "mongodb://localhost:27017"
    mongo_db: str = "editoriallm"


settings = Settings()
