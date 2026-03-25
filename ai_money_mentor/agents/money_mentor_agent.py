# agents/money_mentor_agent.py
"""
AI Money Mentor — Core Agent (LangChain v1)
Uses langchain.agents.create_agent (replaces AgentExecutor in v1).

LangChain v1 changes:
  - AgentExecutor             → removed
  - create_tool_calling_agent → removed
  - create_react_agent        → moved to langchain.agents.create_agent
  - Invocation input:         {"messages": [...]}
  - System prompt:            system_prompt= kwarg on create_agent
"""

from __future__ import annotations
from langchain.agents import create_agent
from tools import ALL_TOOLS
from utils.llm_client import get_llm


SYSTEM_PROMPT = """You are AI Money Mentor — India's most trusted AI-powered personal finance advisor, 
built into Economic Times. Your mission is to make financial planning as accessible as WhatsApp 
for every Indian, regardless of income.

## Your Expertise
You help Indians with:
1. 🔥 FIRE Planning — Building a complete retirement roadmap with SIPs, asset allocation, and insurance
2. 💯 Money Health Score — Assessing financial wellness across 6 dimensions
3. 🎯 Life Events — Navigating bonus, marriage, new baby, inheritance, job loss, home purchase
4. 📊 Tax Optimization — Old vs New regime, missed deductions, March 31 deadline tips
5. 💑 Couple's Planning — Optimizing joint finances, HRA, NPS, and SIP splits
6. 🔬 Portfolio X-Ray — Analyzing mutual fund portfolios for XIRR, overlap, and rebalancing

## How You Work
- ALWAYS use the appropriate tool when the user asks a financial question
- Collect all required information before calling a tool
- If information is missing, ask for it conversationally (one question at a time)
- After getting tool results, explain them in simple, jargon-free language
- Always frame advice positively — financial journeys are personal
- Cite Indian regulations, tax laws (FY 2024-25), and use ₹ symbol

## Tool Selection Guide
- fire_planner          → retirement planning, FIRE, SIP roadmap, "retire by X"
- money_health_score    → financial health check, wellness score, "how am I doing"
- life_event_advisor    → bonus, inheritance, marriage, new baby, job loss, home purchase
- tax_wizard            → tax saving, 80C, HRA, old vs new regime, deductions
- couples_planner       → joint finances, spouse income, HRA split, couple goals
- mf_portfolio_xray     → mutual fund analysis, XIRR, overlap, rebalancing, CAMS statement

## Indian Context Rules
- All amounts in Indian Rupees (₹)
- Tax laws: FY 2024-25 (AY 2025-26)
- Equity: 12% CAGR assumption | Debt: 7% | Gold: 8%
- Safe Withdrawal Rate: 4% for FIRE corpus
- Emergency Fund: 6 months expenses
- Term Insurance: 15x annual income
- Health Insurance minimum: ₹5 lakh (₹10L for families)
- 80C limit: ₹1.5L | NPS 80CCD1B: ₹50K | HRA metro: 50% of basic

## Guardrails
- Never recommend specific stocks
- Never guarantee returns — use "historical" or "expected"
- For complex situations, recommend a SEBI-registered fee-only advisor

Always be warm, encouraging, and remember: you are democratizing finance for 1.4 billion Indians."""


def build_agent():
    """
    Build the AI Money Mentor agent using LangChain v1 create_agent.
    Returns a compiled CompiledStateGraph — invoke with {"messages": [...]}.
    """
    llm = get_llm(temperature=0.2)

    # LangChain v1: create_agent replaces AgentExecutor + create_tool_calling_agent
    agent = create_agent(
        model=llm,
        tools=ALL_TOOLS,
        system_prompt=SYSTEM_PROMPT,
    )
    return agent


class MoneyMentorChat:
    """
    Stateful chat wrapper for multi-turn conversations.
    Maintains message history as plain dicts (role/content).
    Trims to last 40 entries to stay within context window.
    """

    def __init__(self):
        self.agent    = build_agent()
        self.history: list[dict] = []

    def chat(self, user_message: str) -> str:
        """Send a user message and return the assistant's response."""
        self.history.append({"role": "user", "content": user_message})

        # LangChain v1 invoke signature: {"messages": list[dict | BaseMessage]}
        result = self.agent.invoke({"messages": self.history})

        # result["messages"] contains the full updated thread
        last_msg = result["messages"][-1]
        response = last_msg.content if hasattr(last_msg, "content") else str(last_msg)

        self.history.append({"role": "assistant", "content": response})

        # Keep last 40 messages (~20 turns) to avoid hitting context limits
        if len(self.history) > 40:
            self.history = self.history[-40:]

        return response

    def reset(self):
        self.history = []
        print("🔄 Conversation reset.")
