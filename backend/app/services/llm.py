import base64
import json
import logging

import httpx
from app.config import settings
from app.models.conversation import File, Message

logger = logging.getLogger(__name__)

_TOGETHER_BASE_URL = "https://api.together.xyz/v1"
DUMMY_MODEL_ID = "dummy"

# Available models exposed to the frontend
AVAILABLE_MODELS = [
    {"id": DUMMY_MODEL_ID,                                          "name": "Dummy (no API call)",              "description": "Returns a fake response — useful for UI testing",                                          "vision": False},
    # DeepSeek
    {"id": "deepseek-ai/DeepSeek-R1",                              "name": "DeepSeek R1-0528",                 "description": "DeepSeek reasoning model — strong at math and competitive programming ($3.00/$7.00)",       "vision": False},
    {"id": "deepseek-ai/DeepSeek-V3.1",                            "name": "DeepSeek V3.1",                    "description": "DeepSeek general-purpose model, fast and high quality ($0.60/$1.70)",                      "vision": False},
    # Qwen
    {"id": "Qwen/Qwen3.5-397B-A17B",                               "name": "Qwen3.5 397B",                     "description": "Qwen3.5 MoE flagship, 262K context ($0.60/$3.60)",                                         "vision": False},
    {"id": "Qwen/Qwen3.5-9B",                                      "name": "Qwen3.5 9B",                       "description": "Qwen3.5 small model, 262K context, very affordable ($0.10/$0.15)",                         "vision": False},
    {"id": "Qwen/Qwen3-Coder-480B-A35B-Instruct-FP8",              "name": "Qwen3-Coder 480B",                 "description": "Qwen flagship coding model, 480B MoE, 256K context ($2.00/$2.00)",                           "vision": False},
    {"id": "Qwen/Qwen3-Coder-Next-FP8",                            "name": "Qwen3-Coder Next",                 "description": "Qwen next-gen coder model, 262K context ($0.50/$1.20)",                                    "vision": False},
    {"id": "Qwen/Qwen3-235B-A22B-Instruct-2507-tput",              "name": "Qwen3 235B",                       "description": "Qwen large MoE, strong reasoning and instruction following ($0.20/$0.60)",                  "vision": False},
    {"id": "Qwen/Qwen2.5-7B-Instruct-Turbo",                       "name": "Qwen2.5 7B Turbo",                 "description": "Fast and cheap Qwen2.5 small model ($0.30/$0.30)",                                         "vision": False},
    # Moonshot
    {"id": "moonshotai/Kimi-K2.5",                                  "name": "Kimi K2.5",                        "description": "Moonshot flagship, 262K context ($0.50/$2.80)",                                            "vision": False},
    # Z.ai
    {"id": "zai-org/GLM-5.1",                                      "name": "GLM-5.1",                          "description": "Z.ai latest GLM model, 202K context, vision ($1.40/$4.40)",                                "vision": True},
    {"id": "zai-org/GLM-5",                                        "name": "GLM-5",                            "description": "Z.ai GLM-5 base, 202K context, vision ($1.00/$3.20)",                                     "vision": True},
    # OpenAI
    {"id": "openai/gpt-oss-120b",                                   "name": "GPT-OSS 120B",                     "description": "OpenAI open-weights 120B, 128K context ($0.15/$0.60)",                                    "vision": False},
    {"id": "openai/gpt-oss-20b",                                    "name": "GPT-OSS 20B",                      "description": "OpenAI open-weights 20B, 128K context ($0.05/$0.20)",                                     "vision": False},
    # Meta
    {"id": "meta-llama/Llama-3.3-70B-Instruct-Turbo",              "name": "Llama 3.3 70B Turbo",              "description": "Meta open model, fast and affordable ($0.88/$0.88)",                                       "vision": False},
    {"id": "meta-llama/Meta-Llama-3-8B-Instruct-Lite",             "name": "Llama 3 8B Lite",                  "description": "Meta lightweight model, very fast and cheap ($0.10/$0.10)",                                "vision": False},
    # Google
    {"id": "google/gemma-4-31B-it",                                "name": "Gemma 4 31B",                      "description": "Google Gemma 4 instruction-tuned, 262K context, vision ($0.20/$0.50)",                    "vision": True},
    {"id": "google/gemma-3n-E4B-it",                               "name": "Gemma 3N E4B",                     "description": "Google Gemma 3N efficient model, 32K context ($0.06/$0.12)",                              "vision": False},
    # Minimax
    {"id": "MiniMaxAI/MiniMax-M2.7",                               "name": "MiniMax M2.7",                     "description": "Minimax M2.7 MoE, 202K context, vision ($0.06/$1.20)",                                   "vision": True},
    {"id": "MiniMaxAI/MiniMax-M2.5",                               "name": "MiniMax M2.5",                     "description": "Minimax M2.5 MoE, 228K context, vision ($0.06/$1.20)",                                   "vision": True},
    # Other
    {"id": "deepcogito/cogito-v2-1-671b",                          "name": "Cogito v2.1 671B",                 "description": "Deep Cogito large model, 32K context ($1.25/$1.25)",                                      "vision": False},
    {"id": "essentialai/rnj-1-instruct",                           "name": "Rnj-1 Instruct",                   "description": "Essential AI instruction model, 32K context ($0.15/$0.15)",                              "vision": False},
    {"id": "LiquidAI/LFM2-24B-A2B",                               "name": "LFM2-24B",                         "description": "LiquidAI LFM2 24B MoE, 32K context ($0.03/$0.12)",                                       "vision": False},
]

_MODEL_VISION: dict[str, bool] = {str(m["id"]): bool(m["vision"]) for m in AVAILABLE_MODELS}



def _pdf_base64_to_image_base64_list(pdf_b64: str, dpi: int = 150) -> list[str]:
    """Render each page of a base64-encoded PDF to a base64 PNG."""
    import fitz  # type: ignore  # pymupdf — installed in project venv
    pdf_bytes = base64.b64decode(pdf_b64)
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    images: list[str] = []
    for page in doc:
        pix = page.get_pixmap(dpi=dpi)
        images.append(base64.b64encode(pix.tobytes("png")).decode())
    return images


def _build_message_dicts(messages: list[Message], pdf_files: list[File] | None = None) -> list[dict]:
    """
    Build the API message list.  If pdf_files are provided, the first user
    message gets its content turned into a multimodal array with the PDF pages
    appended as images after the text.
    """
    result: list[dict] = []
    for i, m in enumerate(messages):
        if i == 0 and pdf_files:
            image_parts: list[dict] = []
            for f in pdf_files:
                try:
                    for img_b64 in _pdf_base64_to_image_base64_list(f.content):
                        image_parts.append({
                            "type": "image_url",
                            "image_url": {"url": f"data:image/png;base64,{img_b64}"},
                        })
                except Exception as exc:
                    logger.warning("Failed to render PDF '%s' to images: %s", f.description, exc)
            content: str | list = [{"type": "text", "text": m.content}] + image_parts if image_parts else m.content
            result.append({"role": m.role.value, "content": content})
        else:
            result.append({"role": m.role.value, "content": m.content})
    return result


def _dummy_response(payload: dict) -> str:
    payload_json = json.dumps(payload, indent=2, ensure_ascii=False)
    return f"\\section{{Dummy Editorial}}\n\nThis is a dummy response — no real API call was made.\n\nPayload that would have been sent:\n\\begin{{verbatim}}\n{payload_json}\n\\end{{verbatim}}\n"


async def stream_llm(model: str, messages: list[Message], pdf_files: list[File] | None = None, temperature: float = 0.7, reasoning_effort: str | None = None):
    """Async generator: yields ('reasoning'|'content', chunk) tuples."""
    import asyncio
    vision = _MODEL_VISION.get(model, False)
    effective_pdfs = pdf_files if (vision and pdf_files) else None

    payload: dict = {
        "model": model,
        "messages": _build_message_dicts(messages, effective_pdfs),
        "temperature": temperature,
        "max_tokens": 100000,
        "stream": True,
        **({"reasoning_effort": reasoning_effort} if reasoning_effort else {}),
    }

    if model == DUMMY_MODEL_ID:
        text = _dummy_response(payload)
        for word in text.split(" "):
            yield ("content", word + " ")
            await asyncio.sleep(0.01)
        return

    headers = {
        "Authorization": f"Bearer {settings.together_api_key}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=600.0) as client:
        logger.info("Streaming Together API: model=%s, messages=%d, vision=%s, temperature=%s, reasoning_effort=%s", model, len(messages), vision and bool(effective_pdfs), temperature, reasoning_effort)
        try:
            async with client.stream(
                "POST",
                f"{_TOGETHER_BASE_URL}/chat/completions",
                json=payload,
                headers=headers,
            ) as response:
                if response.status_code != 200:
                    body = await response.aread()
                    raise RuntimeError(f"Together API returned {response.status_code}: {body.decode()[:500]}")
                async for line in response.aiter_lines():
                    if not line.startswith("data: "):
                        continue
                    data_str = line[6:]
                    if data_str == "[DONE]":
                        break
                    try:
                        data = json.loads(data_str)
                        delta = data["choices"][0]["delta"]
                        reasoning_chunk = delta.get("reasoning")
                        if reasoning_chunk:
                            yield ("reasoning", reasoning_chunk)
                        content_chunk = delta.get("content")
                        if content_chunk:
                            yield ("content", content_chunk)
                    except Exception:
                        continue
        except httpx.ReadTimeout:
            raise RuntimeError("Together AI did not respond within 10 minutes — try again.")
        except httpx.ConnectError:
            raise RuntimeError("Could not connect to Together AI — check your network.")
        except httpx.HTTPError as exc:
            raise RuntimeError(f"Network error communicating with Together AI: {type(exc).__name__}") from exc


async def call_llm(model: str, messages: list[Message], pdf_files: list[File] | None = None, temperature: float = 0.7, reasoning_effort: str | None = None) -> tuple[str, str | None]:
    """Call TogetherAI chat completion and return the assistant reply text."""
    vision = _MODEL_VISION.get(model, False)
    effective_pdfs = pdf_files if (vision and pdf_files) else None

    payload: dict = {
        "model": model,
        "messages": _build_message_dicts(messages, effective_pdfs),
        "temperature": temperature,
        "max_tokens": 100000,
        **({"reasoning_effort": reasoning_effort} if reasoning_effort else {}),
    }

    if model == DUMMY_MODEL_ID:
        return _dummy_response(payload), None

    headers = {
        "Authorization": f"Bearer {settings.together_api_key}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=600.0) as client:
        logger.info("Calling Together API: model=%s, messages=%d, vision=%s, temperature=%s, reasoning_effort=%s", model, len(messages), vision and bool(effective_pdfs), temperature, reasoning_effort)
        try:
            response = await client.post(
                f"{_TOGETHER_BASE_URL}/chat/completions",
                json=payload,
                headers=headers,
            )
        except httpx.ReadTimeout:
            raise RuntimeError("Together AI did not respond within 10 minutes — the model may be overloaded, try again.")
        except httpx.ConnectError:
            raise RuntimeError("Could not connect to Together AI — check your network or API endpoint.")
        except httpx.HTTPError as exc:
            raise RuntimeError(f"Network error communicating with Together AI: {type(exc).__name__}") from exc

        if response.status_code != 200:
            body = response.text
            logger.error("Together API error %d: %s", response.status_code, body)
            raise RuntimeError(f"Together API returned {response.status_code}: {body}")

        try:
            data = response.json()
            message = data["choices"][0]["message"]
        except Exception as exc:
            raise RuntimeError(f"Unexpected response format from Together AI: {response.text[:500]}") from exc

        content = message.get("content") or ""
        # Some vision models return content as a list of parts
        if isinstance(content, list):
            content = " ".join(p.get("text", "") for p in content if isinstance(p, dict))
        if not content:
            finish_reason = data["choices"][0].get("finish_reason", "unknown")
            logger.error("Model returned empty content (finish_reason=%s). Full response: %s", finish_reason, data)
            if finish_reason == "length":
                raise RuntimeError("Model hit the token limit during reasoning and produced no output — try a shorter prompt or a non-reasoning model.")
            raise RuntimeError("Model returned an empty response — it may not support vision input or the request was malformed.")
        reasoning: str | None = message.get("reasoning") or None
        return content, reasoning
