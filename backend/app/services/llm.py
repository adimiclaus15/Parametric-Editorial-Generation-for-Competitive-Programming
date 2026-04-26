import base64
import json
import logging

from openai import AsyncOpenAI
from app.config import settings
from app.models.conversation import File, Message

logger = logging.getLogger(__name__)

_TOGETHER_BASE_URL = "https://api.together.xyz/v1"
_GOOGLE_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai"
DUMMY_MODEL_ID = "dummy"

# Available models exposed to the frontend
AVAILABLE_MODELS = [
    {"id": DUMMY_MODEL_ID,                                          "name": "Dummy (no API call)",              "description": "Returns a fake response — useful for UI testing",                                          "vision": False},
    # Google Gemini (via AI Studio)
    {"id": "gemini-3.1-pro-preview",          "name": "Gemini 3.1 Pro",            "description": "Google flagship, 1M context, Jan 2025 cutoff ($2/$12 <200k, $4/$18 >200k)",          "vision": True},
    {"id": "gemini-3-flash-preview",          "name": "Gemini 3 Flash",            "description": "Google fast model, 1M context, Jan 2025 cutoff ($0.50/$3)",                          "vision": True},
    {"id": "gemini-3.1-flash-lite-preview",   "name": "Gemini 3.1 Flash Lite",     "description": "Google lightweight model, 1M context, Jan 2025 cutoff ($0.25/$1.50)",                "vision": True},
    {"id": "gemini-3.1-flash-image-preview",  "name": "Gemini 3.1 Flash Image",    "description": "Google flash with image output, 128k context, Jan 2025 cutoff ($0.25 in / $0.067 image out)", "vision": True},
    {"id": "gemini-3-pro-image-preview",      "name": "Gemini 3 Pro Image",        "description": "Google pro with image output, 65k context, Jan 2025 cutoff ($2 in / $0.134 image out)", "vision": True},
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
    # Google via Together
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

_EFFORT_TO_THINKING_BUDGET: dict[str, int] = {"low": 1024, "medium": 4096, "high": 16384}


def _is_google(model: str) -> bool:
    return model.startswith("gemini-")


def _make_client(model: str) -> AsyncOpenAI:
    if _is_google(model):
        return AsyncOpenAI(api_key=settings.google_api_key, base_url=_GOOGLE_BASE_URL)
    return AsyncOpenAI(api_key=settings.together_api_key, base_url=_TOGETHER_BASE_URL)


def _extra_body(model: str, reasoning_effort: str | None) -> dict | None:
    if _is_google(model) and reasoning_effort:
        budget = _EFFORT_TO_THINKING_BUDGET.get(reasoning_effort, 4096)
        # Google's OAI-compatible endpoint uses a nested extra_body field for provider params
        return {"extra_body": {"google": {"thinking_config": {"thinking_budget": budget, "include_thoughts": True}}}}
    if not _is_google(model) and reasoning_effort:
        return {"reasoning_effort": reasoning_effort}
    return None


def _pdf_base64_to_image_base64_list(pdf_b64: str, dpi: int = 150) -> list[str]:
    import fitz  # type: ignore  # pymupdf
    pdf_bytes = base64.b64decode(pdf_b64)
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    images: list[str] = []
    for page in doc:
        pix = page.get_pixmap(dpi=dpi)
        images.append(base64.b64encode(pix.tobytes("png")).decode())
    return images


def _build_message_dicts(messages: list[Message], pdf_files: list[File] | None = None) -> list[dict]:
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


def _dummy_response(messages: list[dict], extra: dict | None) -> str:
    payload_json = json.dumps({"messages": messages, "extra_body": extra}, indent=2, ensure_ascii=False)
    return f"\\section{{Dummy Editorial}}\n\nThis is a dummy response — no real API call was made.\n\nPayload that would have been sent:\n\\begin{{verbatim}}\n{payload_json}\n\\end{{verbatim}}\n"


def _extract_reasoning(chunk_or_message) -> str | None:
    """Pull reasoning/thinking text out of an SDK chunk delta or message object."""
    for attr in ("reasoning", "thinking", "thought", "reasoning_content"):
        val = getattr(chunk_or_message, attr, None)
        if val:
            return val
    return None


def _split_google_thoughts(text: str) -> tuple[str, str]:
    """Extract <thought>...</thought> from a complete Google response string.
    Returns (reasoning, content)."""
    import re
    match = re.search(r"<thought>(.*?)</thought>\s*", text, re.DOTALL)
    if match:
        return match.group(1).strip(), text[match.end():].strip()
    return "", text


async def _iter_google_stream(stream):
    """Re-routes <thought>…</thought> chunks from a Google stream to 'reasoning'."""
    OPEN = "<thought>"
    CLOSE = "</thought>"
    buf = ""
    in_thought = False

    async for chunk in stream:
        delta = chunk.choices[0].delta if chunk.choices else None
        if not delta or not delta.content:
            continue
        buf += delta.content

        while True:
            if in_thought:
                idx = buf.find(CLOSE)
                if idx == -1:
                    safe = max(0, len(buf) - len(CLOSE) + 1)
                    if safe:
                        yield "reasoning", buf[:safe]
                        buf = buf[safe:]
                    break
                yield "reasoning", buf[:idx]
                buf = buf[idx + len(CLOSE):]
                in_thought = False
            else:
                idx = buf.find(OPEN)
                if idx == -1:
                    safe = max(0, len(buf) - len(OPEN) + 1)
                    if safe:
                        yield "content", buf[:safe]
                        buf = buf[safe:]
                    break
                if idx:
                    yield "content", buf[:idx]
                buf = buf[idx + len(OPEN):]
                in_thought = True

    if buf:
        yield ("reasoning" if in_thought else "content"), buf


async def stream_llm(model: str, messages: list[Message], pdf_files: list[File] | None = None, temperature: float | None = None, seed: int | None = None, reasoning_effort: str | None = None):
    """Async generator: yields ('reasoning'|'content', chunk) tuples."""
    import asyncio

    vision = _MODEL_VISION.get(model, False)
    effective_pdfs = pdf_files if (vision and pdf_files) else None
    message_dicts = _build_message_dicts(messages, effective_pdfs)
    extra = _extra_body(model, reasoning_effort)

    if model == DUMMY_MODEL_ID:
        text = _dummy_response(message_dicts, extra)
        for word in text.split(" "):
            yield ("content", word + " ")
            await asyncio.sleep(0.01)
        return

    client = _make_client(model)
    logger.info(
        "Streaming — model=%s  messages=%d  vision=%s  temperature=%s  seed=%s  reasoning_effort=%s  max_tokens=%d  extra_body=%s",
        model, len(messages), vision and bool(effective_pdfs), temperature, seed, reasoning_effort, 100000, extra,
    )
    try:
        stream = await client.chat.completions.create(
            model=model,
            messages=message_dicts,
            **({"temperature": temperature} if temperature is not None else {}),
            **({"seed": seed} if seed is not None else {}),
            max_tokens=100000,
            stream=True,
            extra_body=extra,
        )
        if _is_google(model):
            async for kind, text in _iter_google_stream(stream):
                yield kind, text
        else:
            async for chunk in stream:
                delta = chunk.choices[0].delta if chunk.choices else None
                if delta is None:
                    continue
                reasoning_chunk = _extract_reasoning(delta)
                if reasoning_chunk:
                    yield ("reasoning", reasoning_chunk)
                content_chunk = delta.content
                if content_chunk:
                    yield ("content", content_chunk)
    except Exception as exc:
        raise RuntimeError(f"LLM request failed: {exc}") from exc


async def call_llm(model: str, messages: list[Message], pdf_files: list[File] | None = None, temperature: float | None = None, seed: int | None = None, reasoning_effort: str | None = None) -> tuple[str, str | None]:
    """Call LLM and return (content, reasoning) tuple."""
    vision = _MODEL_VISION.get(model, False)
    effective_pdfs = pdf_files if (vision and pdf_files) else None
    message_dicts = _build_message_dicts(messages, effective_pdfs)
    extra = _extra_body(model, reasoning_effort)

    if model == DUMMY_MODEL_ID:
        return _dummy_response(message_dicts, extra), None

    client = _make_client(model)
    logger.info(
        "Calling  — model=%s  messages=%d  vision=%s  temperature=%s  seed=%s  reasoning_effort=%s  max_tokens=%d  extra_body=%s",
        model, len(messages), vision and bool(effective_pdfs), temperature, seed, reasoning_effort, 100000, extra,
    )
    try:
        response = await client.chat.completions.create(
            model=model,
            messages=message_dicts,
            **({"temperature": temperature} if temperature is not None else {}),
            **({"seed": seed} if seed is not None else {}),
            max_tokens=100000,
            extra_body=extra,
        )
    except Exception as exc:
        raise RuntimeError(f"LLM request failed: {exc}") from exc

    message = response.choices[0].message
    content = message.content or ""
    if isinstance(content, list):
        content = " ".join(p.get("text", "") for p in content if isinstance(p, dict))
    if not content:
        finish_reason = response.choices[0].finish_reason or "unknown"
        logger.error("Model returned empty content (finish_reason=%s). Full response: %s", finish_reason, response)
        if finish_reason == "length":
            raise RuntimeError("Model hit the token limit during reasoning and produced no output — try a shorter prompt or a non-reasoning model.")
        raise RuntimeError("Model returned an empty response — it may not support vision input or the request was malformed.")

    if _is_google(model):
        raw_reasoning, content = _split_google_thoughts(content)
        reasoning: str | None = raw_reasoning or None
    else:
        reasoning = _extract_reasoning(message)
    return content, reasoning
