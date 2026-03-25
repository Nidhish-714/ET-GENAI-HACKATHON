# api/server.py
"""
FastAPI REST API for AI Money Mentor.
Run with: uvicorn api.server:app --reload --port 8000
"""

from __future__ import annotations
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from agents.money_mentor_agent import MoneyMentorChat

app = FastAPI(
    title       = "AI Money Mentor",
    description = "Democratizing financial planning for 1.4 billion Indians 🇮🇳",
    version     = "1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins  = ["*"],
    allow_methods  = ["*"],
    allow_headers  = ["*"],
)

# In-memory session store (use Redis in production)
_sessions: dict[str, MoneyMentorChat] = {}


class ChatRequest(BaseModel):
    session_id: str
    message: str


class ChatResponse(BaseModel):
    session_id: str
    response: str


@app.get("/health")
def health():
    return {"status": "ok", "service": "AI Money Mentor"}


@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    if req.session_id not in _sessions:
        _sessions[req.session_id] = MoneyMentorChat()

    mentor = _sessions[req.session_id]
    try:
        response = mentor.chat(req.message)
        return ChatResponse(session_id=req.session_id, response=response)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/reset/{session_id}")
def reset_session(session_id: str):
    if session_id in _sessions:
        _sessions[session_id].reset()
    return {"message": f"Session {session_id} reset."}


@app.get("/tools")
def list_tools():
    from tools import ALL_TOOLS
    return {
        "tools": [
            {"name": t.name, "description": t.description[:120] + "..."}
            for t in ALL_TOOLS
        ]
    }
