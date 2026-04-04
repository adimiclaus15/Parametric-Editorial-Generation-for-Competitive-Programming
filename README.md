# EditoriaLLM

LLM-powered competitive programming editorial generator. Test multiple models side-by-side on producing accurate, concise editorials.

## Stack

- **Backend**: Python + FastAPI + Motor (async MongoDB) + UV
- **Frontend**: React + TypeScript + Vite + Blueprint.js
- **LLM Provider**: TogetherAI (multiple models selectable from the UI)
- **Database**: MongoDB

## Quick Start

### 1. Backend

```bash
cd backend

# Copy and fill in your credentials
cp .env.example .env
# Set TOGETHER_API_KEY and SECRET_TOKEN in .env

# Install dependencies and start
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

Swagger UI: http://localhost:8000/docs

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and enter the `SECRET_TOKEN` from your `.env`.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/verify-token` | Verify the secret token |
| GET | `/api/models` | List available LLM models |
| POST | `/api/generate-new-editorial` | Generate editorial (new conversation) |
| POST | `/api/regenerate-existing-editorial` | Regenerate in existing conversation |
| POST | `/api/send-message` | Send follow-up message |
| GET | `/api/get-all-editorials` | List all conversations |
| GET | `/api/get-editorial/{id}` | Get full conversation |
| DELETE | `/api/delete-editorial/{id}` | Delete conversation |

## Sample API Request

```json
POST /api/generate-new-editorial
{
    "token": "your-secret",
    "files": [
        { "type": "C++", "content": "#include <bits/stdc++.h>..." },
        { "type": "statement", "content": "Given an array..." }
    ],
    "parameters": {
        "length": "medium",
        "language": "English",
        "model": "meta-llama/Llama-3.3-70B-Instruct-Turbo",
        "message": "Focus on the key observations"
    }
}
```

## Available Models

Selectable from the frontend or via the `model` parameter:

- `meta-llama/Llama-3.3-70B-Instruct-Turbo`
- `meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo`
- `Qwen/Qwen2.5-72B-Instruct-Turbo`
- `Qwen/QwQ-32B`
- `deepseek-ai/DeepSeek-R1`
- `deepseek-ai/DeepSeek-V3`
- `google/gemma-2-27b-it`
- `mistralai/Mixtral-8x22B-Instruct-v0.1`
