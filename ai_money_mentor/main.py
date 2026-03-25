# main.py
"""
AI Money Mentor — CLI Entry Point
Run: python main.py
"""

from __future__ import annotations
import os
import sys
import json
from dotenv import load_dotenv

load_dotenv()

# ── Validate env ──────────────────────────────────────────────────────────────
if not os.environ.get("GROQ_API_KEY"):
    print("❌  GROQ_API_KEY not set. Copy .env.example → .env and add your key.")
    sys.exit(1)

from agents.money_mentor_agent import MoneyMentorChat


# ── Demo scenarios (bypass LLM agent, call tools directly) ───────────────────

def demo_fire_planner():
    """Demo: FIRE Planner for a 28-year-old software engineer in Pune."""
    from tools.fire_planner import fire_planner
    payload = {
        "age": 28,
        "monthly_income": 120000,
        "monthly_expenses": 60000,
        "existing_investments": 500000,
        "risk_profile": "aggressive",
        "target_retirement_age": 45,
        "goals": [
            {"name": "Child Education", "amount": 3000000, "years": 15},
            {"name": "Home Down Payment", "amount": 2000000, "years": 5},
        ],
        "city": "pune",
    }
    print("\n" + "═"*60)
    print("🔥  FIRE PLANNER DEMO")
    print("═"*60)
    result = fire_planner.invoke({"input_json": json.dumps(payload)})
    data = json.loads(result)
    print(f"  Corpus Needed     : ₹{data['fire_corpus_needed']/1e7:.2f} Cr")
    print(f"  Monthly SIP (FIRE): ₹{data['monthly_sip_needed']:,.0f}")
    print(f"  Years to FIRE     : {data['years_to_fire']} years")
    print(f"  Savings Rate      : {data['current_savings_rate_pct']}%")
    print(f"  Emergency Fund Gap: ₹{data['emergency_fund_gap']:,.0f}")
    print(f"\n  🤖 AI Commentary:\n  {data['ai_commentary']}")


def demo_money_health_score():
    """Demo: Money Health Score for a 35-year-old in Mumbai."""
    from tools.money_health_score import money_health_score
    payload = {
        "monthly_income": 150000,
        "monthly_expenses": 80000,
        "annual_income": 1800000,
        "emergency_fund": 200000,          # only ~2.5 months
        "term_insurance_cover": 5000000,   # ₹50L (too low)
        "health_insurance_cover": 500000,
        "total_investments": 1200000,
        "equity_pct": 80,
        "debt_pct": 15,
        "gold_pct": 5,
        "total_debt_emi": 25000,
        "epf_balance": 300000,
        "nps_balance": 0,
        "age": 35,
        "has_will": False,
    }
    print("\n" + "═"*60)
    print("💯  MONEY HEALTH SCORE DEMO")
    print("═"*60)
    result = money_health_score.invoke({"input_json": json.dumps(payload)})
    data   = json.loads(result)
    print(f"  Overall Score : {data['overall_score']}/100  (Grade: {data['grade']})")
    print("\n  Dimension Scores:")
    for d in data["dimensions"]:
        bar = "█" * (d["score"] // 10) + "░" * (10 - d["score"] // 10)
        print(f"    {d['name']:<28} [{bar}] {d['score']:>3}/100  {d['label']}")
    print("\n  🚨 Top 3 Priority Actions:")
    for a in data["top_3_actions"]:
        print(f"    → {a}")
    print(f"\n  🤖 AI Commentary:\n  {data['ai_commentary']}")


def demo_tax_wizard():
    """Demo: Tax Wizard for a ₹24 LPA employee in Bengaluru."""
    from tools.tax_wizard import tax_wizard
    payload = {
        "gross_salary": 2400000,
        "basic_salary": 960000,
        "hra_received": 480000,
        "rent_paid": 360000,
        "city": "bengaluru",
        "epf_employee": 115200,
        "section_80c_investments": 50000,   # Only ₹50K invested (gap!)
        "nps_80ccd1b": 0,                   # Not using NPS at all
        "health_insurance_premium_self": 15000,
        "health_insurance_premium_parents": 0,
        "parents_senior_citizen": False,
        "home_loan_interest": 0,
        "home_loan_principal": 0,
        "other_deductions": 0,
        "risk_profile": "moderate",
    }
    print("\n" + "═"*60)
    print("📊  TAX WIZARD DEMO")
    print("═"*60)
    result = tax_wizard.invoke({"input_json": json.dumps(payload)})
    data   = json.loads(result)
    print(f"  Old Regime Tax   : ₹{data['old_regime_tax']:,.0f}")
    print(f"  New Regime Tax   : ₹{data['new_regime_tax']:,.0f}")
    print(f"  Recommended      : {data['recommended_regime'].upper()} REGIME")
    print(f"  Savings          : ₹{data['savings_with_recommended']:,.0f}")
    print(f"  Effective Rate   : {data['effective_tax_rate_pct']}%")
    if data["missed_deductions"]:
        print("\n  💸 Missed Deductions (money left on table):")
        for m in data["missed_deductions"]:
            print(f"    [{m['section']}] {m['description']}  → Save ₹{m['potential_saving']:,.0f}")
    print(f"\n  🤖 AI Commentary:\n  {data['ai_commentary']}")


def demo_mf_xray():
    """Demo: Portfolio X-Ray for a 3-fund portfolio."""
    from tools.mf_portfolio_xray import mf_portfolio_xray
    payload = {
        "holdings": [
            {
                "fund_name": "Mirae Asset Large Cap Fund - Direct",
                "amount_invested": 300000,
                "current_value": 412000,
                "investment_date": "2021-04-01",
                "category": "large_cap",
                "expense_ratio": 0.54,
                "benchmark_return_1yr": 14.2,
            },
            {
                "fund_name": "Axis Nifty 50 Index Fund",
                "amount_invested": 200000,
                "current_value": 268000,
                "investment_date": "2022-01-01",
                "category": "index",
                "expense_ratio": 0.20,
                "benchmark_return_1yr": 14.0,
            },
            {
                "fund_name": "Parag Parikh Flexi Cap Fund - Direct",
                "amount_invested": 500000,
                "current_value": 730000,
                "investment_date": "2020-06-15",
                "category": "flexi_cap",
                "expense_ratio": 0.63,
                "benchmark_return_1yr": 16.5,
            },
            {
                "fund_name": "ICICI Prudential Short Term Fund",
                "amount_invested": 200000,
                "current_value": 238000,
                "investment_date": "2021-09-01",
                "category": "debt",
                "expense_ratio": 0.42,
                "benchmark_return_1yr": 7.1,
            },
        ],
        "risk_profile": "aggressive",
        "investment_horizon_years": 10,
    }
    print("\n" + "═"*60)
    print("🔬  MF PORTFOLIO X-RAY DEMO")
    print("═"*60)
    result = mf_portfolio_xray.invoke({"input_json": json.dumps(payload)})
    data   = json.loads(result)
    gain   = data["current_value"] - data["total_invested"]
    print(f"  Invested         : ₹{data['total_invested']/1e5:.2f}L")
    print(f"  Current Value    : ₹{data['current_value']/1e5:.2f}L")
    print(f"  Gain             : ₹{gain/1e5:.2f}L  ({data['overall_absolute_return_pct']}%)")
    print(f"  Portfolio XIRR   : {data['overall_xirr']}% p.a.")
    print(f"  Expense Drag/yr  : ₹{data['expense_ratio_drag_annual']:,.0f}")
    if data["overlap_warning"]:
        print("\n  ⚠️  Overlap Warnings:")
        for w in data["overlap_warning"]:
            print(f"    → {w}")
    print("\n  Per-Fund Verdict:")
    for f in data["fund_analyses"]:
        print(f"    {f['fund_name'][:42]:<42} XIRR:{f['xirr']:>6}%  → {f['recommendation'][:30]}")
    if data["rebalancing_plan"]:
        print("\n  ⚖️  Rebalancing Actions:")
        for r in data["rebalancing_plan"]:
            print(f"    [{r['asset_class'].upper()}] {r['action']} by ₹{r['amount']:,.0f}  (currently {r['current_pct']}%, target {r['target_pct']}%)")
    print(f"\n  🤖 AI Commentary:\n  {data['ai_commentary']}")


def interactive_chat():
    """Full interactive chat with the agent."""
    print("\n" + "═"*60)
    print("💬  AI MONEY MENTOR — INTERACTIVE CHAT")
    print("═"*60)
    print("  Type 'quit' to exit, 'reset' to start over.")
    print("  Try: 'I'm 30, earning ₹1.5L/month. Help me retire by 45.'")
    print("═"*60 + "\n")

    mentor = MoneyMentorChat()

    while True:
        try:
            user_input = input("You: ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\n👋  Goodbye! Stay financially fit!")
            break

        if not user_input:
            continue
        if user_input.lower() == "quit":
            print("👋  Goodbye! Stay financially fit!")
            break
        if user_input.lower() == "reset":
            mentor.reset()
            continue

        print("\n🤖 Mentor: ", end="", flush=True)
        response = mentor.chat(user_input)
        print(response)
        print()


# ── Main ──────────────────────────────────────────────────────────────────────

DEMO_MENU = """
╔══════════════════════════════════════╗
║     🇮🇳  AI MONEY MENTOR v1.0        ║
║   Democratizing Finance for India    ║
╚══════════════════════════════════════╝

Select a demo:
  1  → 🔥 FIRE Planner
  2  → 💯 Money Health Score
  3  → 📊 Tax Wizard
  4  → 🔬 MF Portfolio X-Ray
  5  → 💬 Interactive Chat (full agent)
  0  → Run ALL demos
  q  → Quit
"""

if __name__ == "__main__":
    print(DEMO_MENU)
    choice = input("Enter choice: ").strip().lower()

    if choice == "1":
        demo_fire_planner()
    elif choice == "2":
        demo_money_health_score()
    elif choice == "3":
        demo_tax_wizard()
    elif choice == "4":
        demo_mf_xray()
    elif choice == "5":
        interactive_chat()
    elif choice == "0":
        demo_fire_planner()
        demo_money_health_score()
        demo_tax_wizard()
        demo_mf_xray()
    elif choice in ("q", "quit"):
        print("👋  Goodbye!")
    else:
        print("❓  Invalid choice. Run python main.py again.")
