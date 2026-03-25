# utils/llm_client.py
"""
Groq LLM client — drop-in ChatOpenAI-compatible wrapper for LangChain.
Model: llama-3.3-70b-versatile (best free-tier reasoning model on Groq).
"""

import os
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI

load_dotenv()

def get_llm(temperature: float = 0.2) -> ChatOpenAI:
    """
    Returns a LangChain-compatible ChatOpenAI client pointing at Groq.
    Uses llama-3.3-70b-versatile — strong enough for financial reasoning.
    """
    api_key = os.environ.get("GROQ_API_KEY", "")
    model   = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")

    return ChatOpenAI(
        api_key=api_key,
        base_url="https://api.groq.com/openai/v1",
        model=model,
        temperature=temperature,
        max_tokens=4096,
    )
