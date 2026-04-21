import logging
import shutil
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings as _settings
from app.database import close_client, get_conversations_collection
from app.routers import auth, editorials, messages


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)

_REQUIRED_BINARIES = ["pdflatex"]

for _bin in _REQUIRED_BINARIES:
    if not shutil.which(_bin):
        raise RuntimeError(
            f"Required binary '{_bin}' not found in PATH. "
            f"Install it (e.g. `apt install texlive-full`) before starting the server."
        )
_DIST = Path(__file__).parent.parent.parent / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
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
    docs_url="/docs" if _settings.enable_swagger else None,
    redoc_url="/redoc" if _settings.enable_swagger else None,
    openapi_url="/openapi.json" if _settings.enable_swagger else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type"],
)

app.include_router(auth.router)
app.include_router(editorials.router)
app.include_router(messages.router)

# Serve the built frontend if the dist directory exists.
# All non-API routes fall through to index.html (SPA routing).
if _DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa_fallback(full_path: str) -> FileResponse:
        try:
            candidate = (_DIST / full_path).resolve()
            _DIST.resolve()
            # Reject anything that escapes the dist directory
            candidate.relative_to(_DIST.resolve())
        except ValueError:
            return FileResponse(_DIST / "index.html")
        if candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(_DIST / "index.html")

else:

    @app.get("/", include_in_schema=False)
    async def root() -> dict:
        return {"message": "EditoriaLLM API — see /docs for Swagger UI"}
