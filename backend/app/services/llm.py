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
    {"id": DUMMY_MODEL_ID,                                          "name": "Dummy (no API call)",              "description": "Returns a fake response — useful for UI testing"},
    # DeepSeek
    {"id": "deepseek-ai/DeepSeek-R1",                              "name": "DeepSeek R1-0528",                 "description": "DeepSeek reasoning model — strong at math and competitive programming ($3.00/$7.00)"},
    {"id": "deepseek-ai/DeepSeek-V3.1",                            "name": "DeepSeek V3.1",                    "description": "DeepSeek general-purpose model, fast and high quality ($0.60/$1.70)"},
    # Qwen
    {"id": "Qwen/Qwen3.5-397B-A17B",                               "name": "Qwen3.5 397B",                     "description": "Qwen3.5 MoE flagship, 262K context ($0.60/$3.60)"},
    {"id": "Qwen/Qwen3.5-9B",                                      "name": "Qwen3.5 9B",                       "description": "Qwen3.5 small model, 262K context, very affordable ($0.10/$0.15)"},
    {"id": "Qwen/Qwen3-Coder-480B-A35B-Instruct-FP8",              "name": "Qwen3-Coder 480B",                 "description": "Qwen flagship coding model, 480B MoE, 256K context ($2.00/$2.00)"},
    {"id": "Qwen/Qwen3-Coder-Next-FP8",                            "name": "Qwen3-Coder Next",                 "description": "Qwen next-gen coder model, 262K context ($0.50/$1.20)"},
    {"id": "Qwen/Qwen3-235B-A22B-Instruct-2507-tput",              "name": "Qwen3 235B",                       "description": "Qwen large MoE, strong reasoning and instruction following ($0.20/$0.60)"},
    {"id": "Qwen/Qwen2.5-7B-Instruct-Turbo",                       "name": "Qwen2.5 7B Turbo",                 "description": "Fast and cheap Qwen2.5 small model ($0.30/$0.30)"},
    # Moonshot
    {"id": "moonshotai/Kimi-K2.5",                                  "name": "Kimi K2.5",                        "description": "Moonshot flagship, 262K context ($0.50/$2.80)"},
    # Z.ai
    {"id": "zai-org/GLM-5.1",                                      "name": "GLM-5.1",                          "description": "Z.ai latest GLM model, 202K context ($1.40/$4.40)"},
    {"id": "zai-org/GLM-5",                                        "name": "GLM-5",                            "description": "Z.ai GLM-5 base, 202K context ($1.00/$3.20)"},
    # OpenAI
    {"id": "openai/gpt-oss-120b",                                   "name": "GPT-OSS 120B",                     "description": "OpenAI open-weights 120B, 128K context ($0.15/$0.60)"},
    {"id": "openai/gpt-oss-20b",                                    "name": "GPT-OSS 20B",                      "description": "OpenAI open-weights 20B, 128K context ($0.05/$0.20)"},
    # Meta
    {"id": "meta-llama/Llama-3.3-70B-Instruct-Turbo",              "name": "Llama 3.3 70B Turbo",              "description": "Meta open model, fast and affordable ($0.88/$0.88)"},
    {"id": "meta-llama/Meta-Llama-3-8B-Instruct-Lite",             "name": "Llama 3 8B Lite",                  "description": "Meta lightweight model, very fast and cheap ($0.10/$0.10)"},
    # Google
    {"id": "google/gemma-4-31B-it",                                "name": "Gemma 4 31B",                      "description": "Google Gemma 4 instruction-tuned, 262K context ($0.20/$0.50)"},
    {"id": "google/gemma-3n-E4B-it",                               "name": "Gemma 3N E4B",                     "description": "Google Gemma 3N efficient model, 32K context ($0.06/$0.12)"},
    # Minimax
    {"id": "MiniMaxAI/MiniMax-M2.7",                               "name": "MiniMax M2.7",                     "description": "Minimax M2.7 MoE, 202K context ($0.06/$1.20)"},
    {"id": "MiniMaxAI/MiniMax-M2.5",                               "name": "MiniMax M2.5",                     "description": "Minimax M2.5 MoE, 228K context ($0.06/$1.20)"},
    # Other
    {"id": "deepcogito/cogito-v2-1-671b",                          "name": "Cogito v2.1 671B",                 "description": "Deep Cogito large model, 32K context ($1.25/$1.25)"},
    {"id": "essentialai/rnj-1-instruct",                           "name": "Rnj-1 Instruct",                   "description": "Essential AI instruction model, 32K context ($0.15/$0.15)"},
    {"id": "LiquidAI/LFM2-24B-A2B",                               "name": "LFM2-24B",                         "description": "LiquidAI LFM2 24B MoE, 32K context ($0.03/$0.12)"},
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
