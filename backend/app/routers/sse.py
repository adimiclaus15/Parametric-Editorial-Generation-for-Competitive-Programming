import json


async def sse_stream(gen):
    """Wrap an async generator of (type, data) tuples as SSE text/event-stream."""
    try:
        async for event_type, data in gen:
            if event_type == "done":
                payload = json.dumps({"type": "done", "editorial": data.model_dump(mode="json")})
            else:
                payload = json.dumps({"type": event_type, "chunk": data})
            yield f"data: {payload}\n\n"
    except Exception as exc:
        yield f"data: {json.dumps({'type': 'error', 'message': str(exc)})}\n\n"
