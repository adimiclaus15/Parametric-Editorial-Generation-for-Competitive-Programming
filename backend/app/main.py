from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import close_client, get_conversations_collection
from app.routers import auth, editorials, messages


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure MongoDB index on startup
    col = get_conversations_collection()
    await col.create_index("conversation_id", unique=True)
    await col.create_index([("created_at", -1)])
    yield
    await close_client()


app = FastAPI(
    title="EditoriaLLM API",
    description=(
        "API for generating competitive programming editorials using LLMs. "
        "All write endpoints require a `token` field in the request body."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(editorials.router)
app.include_router(messages.router)


@app.get("/", include_in_schema=False)
async def root() -> dict:
    return {"message": "EditoriaLLM API — see /docs for Swagger UI"}
