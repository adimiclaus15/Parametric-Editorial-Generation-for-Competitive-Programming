import logging

from fastapi import APIRouter, HTTPException

from app.models.requests import SendMessageRequest

logger = logging.getLogger(__name__)
from app.models.responses import SendMessageResponse
from app.routers.auth import verify_token
from app.services import conversation as conv_service
from app.services.rate_limiter import check_rate_limit

router = APIRouter(prefix="/api", tags=["messages"])


@router.post(
    "/send-message",
    response_model=SendMessageResponse,
    summary="Send a message to an existing conversation",
)
async def send_message(body: SendMessageRequest) -> SendMessageResponse:
    verify_token(body.token)
    check_rate_limit()
    try:
        _, reply = await conv_service.send_message(
            body.conversation_id,
            body.message,
            body.generated,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("send_message failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return SendMessageResponse(reply=reply)
