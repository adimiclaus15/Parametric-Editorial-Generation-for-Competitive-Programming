from fastapi import APIRouter, HTTPException

from app.config import settings
from app.models.requests import VerifyTokenRequest
from app.models.responses import VerifyTokenResponse

router = APIRouter(prefix="/api", tags=["auth"])


def verify_token(token: str) -> None:
    """Raise 401 if the token does not match the configured secret."""
    if token != settings.secret_token:
        raise HTTPException(status_code=401, detail="Invalid token")


@router.post(
    "/verify-token",
    response_model=VerifyTokenResponse,
    summary="Verify the secret token",
)
async def verify_token_endpoint(body: VerifyTokenRequest) -> VerifyTokenResponse:
    verify_token(body.token)
    return VerifyTokenResponse()
