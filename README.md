# 🇮🇳 AI Money Mentor — LangChain Agent

> Democratizing financial planning for 1.4 billion Indians.

## Folder Structure

```
ai_money_mentor/
├── README.md
├── requirements.txt
├── .env.example
├── main.py                         # Entry point / CLI demo
├── api/
│   └── server.py                   # FastAPI server (optional)
├── agents/
│   └── money_mentor_agent.py       # Core LangChain agent
├── tools/
│   ├── __init__.py
│   ├── fire_planner.py             # FIRE path planner
│   ├── money_health_score.py       # 6-dimension wellness score
│   ├── life_event_advisor.py       # Life event financial decisions
│   ├── tax_wizard.py               # Tax regime optimizer
│   ├── couples_planner.py          # Joint financial planning
│   └── mf_portfolio_xray.py        # Mutual fund portfolio analyzer
├── schemas/
│   ├── __init__.py
│   ├── inputs.py                   # Pydantic input schemas
│   └── outputs.py                  # Pydantic output schemas
└── utils/
    ├── __init__.py
    ├── llm_client.py               # Groq LLM client wrapper
    └── indian_finance.py           # India-specific constants & calculators
```

## Setup

```bash
pip install -r requirements.txt
cp .env.example .env
# Add your GROQ_API_KEY to .env
python main.py
```

## Features

| Tool | Description |
|------|-------------|
| 🔥 FIRE Planner | Month-by-month retirement roadmap |
| 💯 Money Health Score | 6-dimension financial wellness (0–100) |
| 🎯 Life Event Advisor | Bonus, marriage, baby, inheritance planning |
| 📊 Tax Wizard | Old vs New regime optimizer + deduction finder |
| 💑 Couple's Planner | Joint income optimization |
| 🔬 MF Portfolio X-Ray | XIRR, overlap, rebalancing recommendations |
