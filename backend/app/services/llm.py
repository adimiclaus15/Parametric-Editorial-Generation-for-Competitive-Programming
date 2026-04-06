import json
import logging

import httpx
from app.config import settings
from app.models.conversation import Message, MessageRole

logger = logging.getLogger(__name__)

_TOGETHER_BASE_URL = "https://api.together.xyz/v1"
DUMMY_MODEL_ID = "dummy"

# Available models exposed to the frontend
AVAILABLE_MODELS = [
    {"id": DUMMY_MODEL_ID, "name": "Dummy (no API call)", "description": "Returns a fake response with the payload that would have been sent — useful for UI testing"},
    {"id": "deepseek-ai/DeepSeek-R1", "name": "DeepSeek R1-0528", "description": "DeepSeek's latest reasoning model — strong at math and competitive programming ($3/$7 per 1M tokens)"},
    {"id": "deepseek-ai/DeepSeek-V3.1", "name": "DeepSeek V3.1", "description": "DeepSeek's latest general-purpose model, fast and high quality ($0.60/$1.70 per 1M tokens)"},
    {"id": "Qwen/Qwen3-Coder-480B-A35B-Instruct-FP8", "name": "Qwen3-Coder 480B", "description": "Qwen's flagship coding model, 480B MoE — excellent for code-heavy editorials ($2/$2 per 1M tokens)"},
    {"id": "Qwen/Qwen3-Coder-Next-FP8", "name": "Qwen3-Coder Next", "description": "Qwen's next-gen coder model ($0.50/$1.20 per 1M tokens)"},
    {"id": "Qwen/Qwen3-235B-A22B-Instruct-2507-tput", "name": "Qwen3 235B", "description": "Qwen's large MoE model, strong reasoning and instruction following ($0.20/$0.60 per 1M tokens)"},
    {"id": "moonshotai/Kimi-K2.5", "name": "Kimi K2.5", "description": "Moonshot's flagship model, 262K context ($0.50/$2.80 per 1M tokens)"},
    {"id": "meta-llama/Llama-3.3-70B-Instruct-Turbo", "name": "Llama 3.3 70B Turbo", "description": "Meta's open model, fast and affordable ($0.88/$0.88 per 1M tokens)"},
    {"id": "openai/gpt-oss-120b", "name": "GPT-OSS 120B", "description": "OpenAI's open-weights 120B model ($0.15/$0.60 per 1M tokens)"},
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
        logger.info("Calling Together API: model=%s, messages=%d", model, len(messages))
        response = await client.post(
            f"{_TOGETHER_BASE_URL}/chat/completions",
            json=payload,
            headers=headers,
        )
        if response.status_code != 200:
            body = response.text
            logger.error("Together API error %d: %s", response.status_code, body)
            raise RuntimeError(f"Together API returned {response.status_code}: {body}")
        data = response.json()
        return data["choices"][0]["message"]["content"]
