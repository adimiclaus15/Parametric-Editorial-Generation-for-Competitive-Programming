from datetime import datetime

from pydantic import BaseModel

from app.models.conversation import File, Message, Parameters


class StatusOk(BaseModel):
    status: str = "Ok"


class VerifyTokenResponse(BaseModel):
    status: str = "Ok"


class NewEditorialResponse(BaseModel):
    status: str = "Ok"
    conversation_id: str


class EditorialResponse(BaseModel):
    conversation_id: str
    created_at: datetime
    updated_at: datetime
    files: list[File]
    parameters: Parameters
    messages: list[Message]
    latest_editorial: str


class EditorialSummary(BaseModel):
    conversation_id: str
    created_at: datetime
    updated_at: datetime
    model: str
    language: str
    latest_editorial_preview: str  # first 200 chars


class AllEditorialsResponse(BaseModel):
    status: str = "Ok"
    editorials: list[EditorialSummary]


class ModelInfo(BaseModel):
    id: str
    name: str
    description: str = ""


class ModelsResponse(BaseModel):
    status: str = "Ok"
    models: list[ModelInfo]


class SendMessageResponse(BaseModel):
    status: str = "Ok"
    reply: str
