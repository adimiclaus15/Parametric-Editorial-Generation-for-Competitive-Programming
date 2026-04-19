from app.models.conversation import Conversation
from app.models.responses import EditorialResponse
from app.services.pdf import render_pdf


async def build_editorial_response(conv: Conversation) -> EditorialResponse:
    pdf, pdf_error = await render_pdf(conv.latest_editorial, conv.parameters.template) if conv.latest_editorial else (None, None)
    return EditorialResponse(
        conversation_id=conv.conversation_id,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
        files=conv.files,
        parameters=conv.parameters,
        messages=conv.messages,
        latest_editorial=conv.latest_editorial,
        pdf=pdf,
        pdf_error=pdf_error,
    )
