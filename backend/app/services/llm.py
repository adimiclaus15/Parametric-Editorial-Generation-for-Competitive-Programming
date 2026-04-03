import json

import httpx
from app.config import settings
from app.models.conversation import Message, MessageRole

_TOGETHER_BASE_URL = "https://api.together.xyz/v1"
DUMMY_MODEL_ID = "dummy"

# Available models exposed to the frontend
AVAILABLE_MODELS = [
    {"id": DUMMY_MODEL_ID, "name": "Dummy (no API call)", "description": "Returns a fake response with the payload that would have been sent — useful for UI testing"},
    {"id": "meta-llama/Llama-3.3-70B-Instruct-Turbo", "name": "Llama 3.3 70B Instruct Turbo", "description": "Meta's flagship open model, fast and capable"},
    {"id": "meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo", "name": "Llama 3.1 405B Instruct Turbo", "description": "Meta's largest open model, highest quality"},
    {"id": "Qwen/Qwen2.5-72B-Instruct-Turbo", "name": "Qwen 2.5 72B Instruct Turbo", "description": "Alibaba's top open model, strong at math/coding"},
    {"id": "Qwen/QwQ-32B", "name": "QwQ 32B", "description": "Qwen reasoning model, excellent for competitive programming"},
    {"id": "deepseek-ai/DeepSeek-R1", "name": "DeepSeek R1", "description": "DeepSeek's reasoning model, competitive with o1"},
    {"id": "deepseek-ai/DeepSeek-V3", "name": "DeepSeek V3", "description": "DeepSeek's general-purpose model"},
    {"id": "google/gemma-2-27b-it", "name": "Gemma 2 27B Instruct", "description": "Google's open model"},
    {"id": "mistralai/Mixtral-8x22B-Instruct-v0.1", "name": "Mixtral 8x22B Instruct", "description": "Mistral's large MoE model"},
]


def _build_message_dicts(messages: list[Message]) -> list[dict]:
    return [{"role": m.role.value, "content": m.content} for m in messages]


def _dummy_response(payload: dict) -> str:
    payload_json = json.dumps(payload, indent=2, ensure_ascii=False)
    return f"""\
# Dummy Editorial

This is a **dummy response** — no real API call was made.

## Payload that would have been sent

```json
{payload_json}
```
"""


async def call_llm(model: str, messages: list[Message]) -> str:
    """Call TogetherAI chat completion and return the assistant reply text."""
    payload = {
        "model": model,
        "messages": _build_message_dicts(messages),
        "temperature": 0.7,
        "max_tokens": 4096,
    }

    if model == DUMMY_MODEL_ID:
        return _dummy_response(payload)

    headers = {
        "Authorization": f"Bearer {settings.together_api_key}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(
            f"{_TOGETHER_BASE_URL}/chat/completions",
            json=payload,
            headers=headers,
        )
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"]
