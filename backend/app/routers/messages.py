import logging

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from app.models.requests import SendMessageRequest
from app.models.responses import EditorialResponse
from app.routers.auth import verify_token
from app.routers.sse import sse_stream
from app.services import conversation as conv_service
from app.services.rate_limiter import check_rate_limit
from app.services.response_builder import build_editorial_response

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["messages"])


@router.post(
    "/send-message-stream",
    summary="Send a message with streaming (SSE)",
)
async def send_message_stream(body: SendMessageRequest) -> StreamingResponse:
    verify_token(body.token)
    check_rate_limit()
    return StreamingResponse(
        sse_stream(conv_service.send_message_stream(body.conversation_id, body.message, body.generated)),
        media_type="text/event-stream",
    )


@router.post(
    "/send-message",
    response_model=EditorialResponse,
    summary="Send a message to an existing conversation",
)
async def send_message(body: SendMessageRequest) -> EditorialResponse:
    verify_token(body.token)
    check_rate_limit()
    try:
        conversation = await conv_service.send_message(
            body.conversation_id,
            body.message,
            body.generated,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("send_message failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return await build_editorial_response(conversation)
