from datetime import datetime

from pydantic import BaseModel

from app.models.conversation import File, Message, Parameters


class StatusOk(BaseModel):
    status: str = "Ok"


class VerifyTokenResponse(BaseModel):
    status: str = "Ok"


class EditorialResponse(BaseModel):
    conversation_id: str
    created_at: datetime
    updated_at: datetime
    files: list[File]
    parameters: Parameters
    messages: list[Message]
    latest_editorial: str
    pdf: str | None = None        # base64-encoded PDF, or None if rendering failed
    pdf_error: str | None = None  # human-readable reason if PDF rendering failed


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
    vision: bool = False


class ModelsResponse(BaseModel):
    status: str = "Ok"
    models: list[ModelInfo]


class TemplateInfo(BaseModel):
    name: str       # filename stem, e.g. "editorial"
    content: str    # full .tex file content


class TemplatesResponse(BaseModel):
    status: str = "Ok"
    templates: list[TemplateInfo]


