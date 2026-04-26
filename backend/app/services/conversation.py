import uuid
from datetime import datetime

from bson import ObjectId
from pymongo import DESCENDING

from app.database import get_conversations_collection
from app.models.conversation import Conversation, File, Message, MessageRole, Parameters
from app.models.responses import EditorialSummary
from app.prompts.editorial import build_system_prompt, build_user_prompt
from app.services.llm import call_llm, stream_llm


def _new_id() -> str:
    return str(uuid.uuid4())


def _to_doc(conversation: Conversation) -> dict:
    return conversation.model_dump(mode="json")


def _from_doc(doc: dict) -> Conversation:
    doc.pop("_id", None)
    return Conversation.model_validate(doc)


async def create_conversation(files: list[File], parameters: Parameters) -> Conversation:
    system_prompt = build_system_prompt(parameters, files)
    user_prompt = build_user_prompt(parameters)

    # Store the full combined message so the raw viewer accurately reflects what was sent
    first_msg = Message(
        role=MessageRole.user,
        content=f"[SYSTEM]\n{system_prompt}\n\n[USER]\n{user_prompt}",
        generated=True,
    )

    pdf_files = [f for f in files if f.encoding == "base64" and f.mime_type == "application/pdf"]
    reply, reasoning = await call_llm(parameters.model, [first_msg], pdf_files=pdf_files or None, temperature=parameters.temperature, seed=parameters.seed, reasoning_effort=parameters.reasoning_effort)
    assistant_msg = Message(role=MessageRole.assistant, content=reply, generated=True, model=parameters.model, reasoning=reasoning)

    conversation = Conversation(
        conversation_id=_new_id(),
        files=files,
        parameters=parameters,
        messages=[first_msg, assistant_msg],
        latest_editorial=reply,
    )

    col = get_conversations_collection()
    await col.insert_one(_to_doc(conversation))
    return conversation


async def regenerate_editorial(conversation_id: str, parameters: Parameters) -> Conversation:
    col = get_conversations_collection()
    doc = await col.find_one({"conversation_id": conversation_id})
    if doc is None:
        raise ValueError(f"Conversation {conversation_id} not found")

    conversation = _from_doc(doc)
    conversation.parameters = parameters

    system_prompt = build_system_prompt(parameters, conversation.files)
    user_prompt = build_user_prompt(parameters)

    # Rebuild full LLM context from stored messages
    llm_messages = list(conversation.messages)
    new_user_msg = Message(
        role=MessageRole.user,
        content=f"Please regenerate the editorial with the following updated instructions:\n{user_prompt}",
        generated=True,
    )
    llm_messages.append(new_user_msg)

    reply, reasoning = await call_llm(parameters.model, llm_messages, temperature=parameters.temperature, seed=parameters.seed, reasoning_effort=parameters.reasoning_effort)
    assistant_msg = Message(role=MessageRole.assistant, content=reply, generated=True, model=parameters.model, reasoning=reasoning)

    conversation.messages.append(new_user_msg)
    conversation.messages.append(assistant_msg)
    conversation.latest_editorial = reply
    conversation.updated_at = datetime.utcnow()

    await col.replace_one(
        {"conversation_id": conversation_id},
        _to_doc(conversation),
    )
    return conversation


async def send_message(conversation_id: str, content: str, generated: bool = False) -> Conversation:
    col = get_conversations_collection()
    doc = await col.find_one({"conversation_id": conversation_id})
    if doc is None:
        raise ValueError(f"Conversation {conversation_id} not found")

    conversation = _from_doc(doc)

    reminder = (
        "\n\nRemember: respond with the COMPLETE updated LaTeX editorial body — "
        "include all sections, even unchanged ones. Do not omit any part."
    )
    user_msg = Message(role=MessageRole.user, content=content + reminder, generated=generated)
    conversation.messages.append(user_msg)

    reply, reasoning = await call_llm(conversation.parameters.model, conversation.messages, temperature=conversation.parameters.temperature, seed=conversation.parameters.seed, reasoning_effort=conversation.parameters.reasoning_effort)
    assistant_msg = Message(role=MessageRole.assistant, content=reply, generated=False, model=conversation.parameters.model, reasoning=reasoning)

    conversation.messages.append(assistant_msg)
    conversation.latest_editorial = reply
    conversation.updated_at = datetime.utcnow()

    await col.replace_one(
        {"conversation_id": conversation_id},
        _to_doc(conversation),
    )
    return conversation


async def create_conversation_stream(files: list[File], parameters: Parameters):
    """Async generator: yields ('reasoning'|'content', chunk) while streaming, then ('done', EditorialResponse)."""
    from app.services.response_builder import build_editorial_response

    system_prompt = build_system_prompt(parameters, files)
    user_prompt = build_user_prompt(parameters)
    first_msg = Message(
        role=MessageRole.user,
        content=f"[SYSTEM]\n{system_prompt}\n\n[USER]\n{user_prompt}",
        generated=True,
    )
    pdf_files = [f for f in files if f.encoding == "base64" and f.mime_type == "application/pdf"]

    yield ("prompt", first_msg.content)

    reasoning_parts: list[str] = []
    content_parts: list[str] = []
    async for chunk_type, chunk in stream_llm(parameters.model, [first_msg], pdf_files=pdf_files or None, temperature=parameters.temperature, seed=parameters.seed, reasoning_effort=parameters.reasoning_effort):
        if chunk_type == "reasoning":
            reasoning_parts.append(chunk)
        else:
            content_parts.append(chunk)
        yield (chunk_type, chunk)

    reply = "".join(content_parts)
    reasoning = "".join(reasoning_parts) or None
    assistant_msg = Message(role=MessageRole.assistant, content=reply, generated=True, model=parameters.model, reasoning=reasoning)
    conversation = Conversation(
        conversation_id=_new_id(),
        files=files,
        parameters=parameters,
        messages=[first_msg, assistant_msg],
        latest_editorial=reply,
    )
    col = get_conversations_collection()
    await col.insert_one(_to_doc(conversation))
    yield ("done", await build_editorial_response(conversation))


async def send_message_stream(conversation_id: str, content: str, generated: bool = False):
    """Async generator: yields ('reasoning'|'content', chunk) while streaming, then ('done', EditorialResponse)."""
    from app.services.response_builder import build_editorial_response

    col = get_conversations_collection()
    doc = await col.find_one({"conversation_id": conversation_id})
    if doc is None:
        raise ValueError(f"Conversation {conversation_id} not found")

    conversation = _from_doc(doc)
    reminder = (
        "\n\nRemember: respond with the COMPLETE updated LaTeX editorial body — "
        "include all sections, even unchanged ones. Do not omit any part."
    )
    user_msg = Message(role=MessageRole.user, content=content + reminder, generated=generated)
    conversation.messages.append(user_msg)

    reasoning_parts: list[str] = []
    content_parts: list[str] = []
    async for chunk_type, chunk in stream_llm(conversation.parameters.model, conversation.messages, temperature=conversation.parameters.temperature, seed=conversation.parameters.seed, reasoning_effort=conversation.parameters.reasoning_effort):
        if chunk_type == "reasoning":
            reasoning_parts.append(chunk)
        else:
            content_parts.append(chunk)
        yield (chunk_type, chunk)

    reply = "".join(content_parts)
    reasoning = "".join(reasoning_parts) or None
    assistant_msg = Message(role=MessageRole.assistant, content=reply, generated=False, model=conversation.parameters.model, reasoning=reasoning)
    conversation.messages.append(assistant_msg)
    conversation.latest_editorial = reply
    conversation.updated_at = datetime.utcnow()
    await col.replace_one({"conversation_id": conversation_id}, _to_doc(conversation))
    yield ("done", await build_editorial_response(conversation))


async def get_conversation(conversation_id: str) -> Conversation:
    col = get_conversations_collection()
    doc = await col.find_one({"conversation_id": conversation_id})
    if doc is None:
        raise ValueError(f"Conversation {conversation_id} not found")
    return _from_doc(doc)


async def get_all_conversations() -> list[EditorialSummary]:
    col = get_conversations_collection()
    cursor = col.find({}, sort=[("created_at", DESCENDING)])
    summaries: list[EditorialSummary] = []
    async for doc in cursor:
        doc.pop("_id", None)
        conv = Conversation.model_validate(doc)
        summaries.append(
            EditorialSummary(
                conversation_id=conv.conversation_id,
                created_at=conv.created_at,
                updated_at=conv.updated_at,
                model=conv.parameters.model,
                language=conv.parameters.language,
                latest_editorial_preview=conv.latest_editorial[:200],
            )
        )
    return summaries


async def delete_conversation(conversation_id: str) -> None:
    col = get_conversations_collection()
    result = await col.delete_one({"conversation_id": conversation_id})
    if result.deleted_count == 0:
        raise ValueError(f"Conversation {conversation_id} not found")
