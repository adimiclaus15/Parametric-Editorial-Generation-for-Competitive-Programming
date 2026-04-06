"""Simple in-memory sliding-window rate limiter."""
import time
from collections import deque

from fastapi import HTTPException

from app.config import settings

# Timestamps (float seconds) of recent LLM requests
_request_times: deque[float] = deque()


def check_rate_limit() -> None:
    """Raise HTTP 429 if more than rate_limit_per_hour requests were made in the last hour."""
    now = time.monotonic()
    window = 3600.0  # 1 hour in seconds

    # Drop timestamps older than the window
    while _request_times and now - _request_times[0] > window:
        _request_times.popleft()

    if len(_request_times) >= settings.rate_limit_per_hour:
        oldest = _request_times[0]
        retry_in = int(window - (now - oldest)) + 1
        raise HTTPException(
            status_code=429,
            detail=(
                f"Rate limit exceeded: no more than {settings.rate_limit_per_hour} requests per hour. "
                f"Try again in {retry_in // 60}m {retry_in % 60}s."
            ),
        )

    _request_times.append(now)
