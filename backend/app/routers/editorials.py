import logging

from fastapi import APIRouter, HTTPException, Query

from app.models.requests import GenerateNewEditorialRequest, RegenerateExistingEditorialRequest

logger = logging.getLogger(__name__)
from app.models.responses import (
    AllEditorialsResponse,
    EditorialResponse,
    NewEditorialResponse,
    ModelInfo,
    ModelsResponse,
)
from app.routers.auth import verify_token
from app.services import conversation as conv_service
from app.services.llm import AVAILABLE_MODELS
from app.services.rate_limiter import check_rate_limit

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


@router.post(
    "/generate-new-editorial",
    response_model=NewEditorialResponse,
    summary="Generate a new editorial (creates a new conversation)",
)
async def generate_new_editorial(body: GenerateNewEditorialRequest) -> NewEditorialResponse:
    verify_token(body.token)
    check_rate_limit()
    try:
        conversation = await conv_service.create_conversation(body.files, body.parameters)
    except Exception as exc:
        logger.exception("create_conversation failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return NewEditorialResponse(conversation_id=conversation.conversation_id)


@router.post(
    "/regenerate-existing-editorial",
    response_model=NewEditorialResponse,
    summary="Regenerate an editorial for an existing conversation",
)
async def regenerate_existing_editorial(body: RegenerateExistingEditorialRequest) -> NewEditorialResponse:
    verify_token(body.token)
    check_rate_limit()
    try:
        conversation = await conv_service.regenerate_editorial(body.conversation_id, body.parameters)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("regenerate_editorial failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return NewEditorialResponse(conversation_id=conversation.conversation_id)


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
    return EditorialResponse(
        conversation_id=conv.conversation_id,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
        files=conv.files,
        parameters=conv.parameters,
        messages=conv.messages,
        latest_editorial=conv.latest_editorial,
    )


@router.delete(
    "/delete-editorial/{conversation_id}",
    response_model=dict,
    summary="Delete an editorial conversation",
)
async def delete_editorial(conversation_id: str, token: str) -> dict:
    verify_token(token)
    try:
        await conv_service.delete_conversation(conversation_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"status": "Ok"}
