import logging
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from app.models.requests import GenerateNewEditorialRequest, RegenerateExistingEditorialRequest
from app.models.responses import (
    AllEditorialsResponse,
    EditorialResponse,
    ModelInfo,
    ModelsResponse,
    TemplateInfo,
    TemplatesResponse,
)
from app.routers.auth import verify_token
from app.routers.sse import sse_stream
from app.services import conversation as conv_service
from app.services.llm import AVAILABLE_MODELS
from app.services.rate_limiter import check_rate_limit
from app.services.response_builder import build_editorial_response

logger = logging.getLogger(__name__)

_TEMPLATES_DIR = Path(__file__).parent.parent.parent.parent / "templates"

router = APIRouter(prefix="/api", tags=["editorials"])


@router.get(
    "/models",
    response_model=ModelsResponse,
    summary="List available LLM models",
)
async def list_models(token: str = Query()) -> ModelsResponse:
    verify_token(token)
    models = [ModelInfo(**m) for m in AVAILABLE_MODELS]
    return ModelsResponse(models=models)


@router.get(
    "/templates",
    response_model=TemplatesResponse,
    summary="List available editorial templates",
)
async def list_templates(token: str = Query()) -> TemplatesResponse:
    verify_token(token)
    templates: list[TemplateInfo] = []
    if _TEMPLATES_DIR.is_dir():
        for path in sorted(_TEMPLATES_DIR.glob("*.tex")):
            templates.append(TemplateInfo(name=path.stem, content=path.read_text(encoding="utf-8")))
    return TemplatesResponse(templates=templates)


@router.post(
    "/generate-new-editorial-stream",
    summary="Generate a new editorial with streaming (SSE)",
)
async def generate_new_editorial_stream(body: GenerateNewEditorialRequest) -> StreamingResponse:
    verify_token(body.token)
    check_rate_limit()
    logger.info("Request parameters: %s", body.parameters.model_dump())
    return StreamingResponse(
        sse_stream(conv_service.create_conversation_stream(body.files, body.parameters)),
        media_type="text/event-stream",
    )


@router.post(
    "/generate-new-editorial",
    response_model=EditorialResponse,
    summary="Generate a new editorial (creates a new conversation)",
)
async def generate_new_editorial(body: GenerateNewEditorialRequest) -> EditorialResponse:
    verify_token(body.token)
    check_rate_limit()
    try:
        conversation = await conv_service.create_conversation(body.files, body.parameters)
    except Exception as exc:
        logger.exception("create_conversation failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return await build_editorial_response(conversation)


@router.post(
    "/regenerate-existing-editorial",
    response_model=EditorialResponse,
    summary="Regenerate an editorial for an existing conversation",
)
async def regenerate_existing_editorial(body: RegenerateExistingEditorialRequest) -> EditorialResponse:
    verify_token(body.token)
    check_rate_limit()
    try:
        conversation = await conv_service.regenerate_editorial(body.conversation_id, body.parameters)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("regenerate_editorial failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return await build_editorial_response(conversation)


@router.get(
    "/get-all-editorials",
    response_model=AllEditorialsResponse,
    summary="List all editorial conversations",
)
async def get_all_editorials(token: str = Query()) -> AllEditorialsResponse:
    verify_token(token)
    summaries = await conv_service.get_all_conversations()
    return AllEditorialsResponse(editorials=summaries)


@router.get(
    "/get-editorial/{conversation_id}",
    response_model=EditorialResponse,
    summary="Get a full editorial conversation by ID",
)
async def get_editorial(conversation_id: str, token: str = Query()) -> EditorialResponse:
    verify_token(token)
    try:
        conv = await conv_service.get_conversation(conversation_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return await build_editorial_response(conv)


@router.delete(
    "/delete-editorial/{conversation_id}",
    response_model=dict,
    summary="Delete an editorial conversation",
)
async def delete_editorial(conversation_id: str, token: str = Query()) -> dict:
    verify_token(token)
    try:
        await conv_service.delete_conversation(conversation_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"status": "Ok"}
