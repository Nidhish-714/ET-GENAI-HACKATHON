# tools/fire_planner.py
"""
Tool 1 — FIRE Path Planner
Builds a complete month-by-month financial roadmap towards Financial Independence.
"""

from __future__ import annotations
import json
from langchain.tools import tool
from schemas.inputs import FIREPlannerInput
from schemas.outputs import FIREPlanOutput, SIPGoal
from utils.indian_finance import (
    sip_for_goal, future_value, fire_corpus_needed,
    emergency_fund_target, term_cover_needed,
    ASSET_ALLOCATION, EQUITY_RETURN_ANNUAL,
    SECTION_80C_LIMIT, calculate_tax,
)
from utils.llm_client import get_llm


@tool("fire_planner", return_direct=False)
def fire_planner(
    age: int,
    monthly_income: float,
    monthly_expenses: float,
    existing_investments: float = 0,
    risk_profile: str = "moderate",
    target_retirement_age: int = 45,
    goals: list[dict] = None,
    city: str = "mumbai"
) -> str:
    """
    FIRE (Financial Independence, Retire Early) Path Planner.

    Builds a complete financial roadmap including:
    - Monthly SIP amounts needed per goal
    - Asset allocation by risk profile
    - Insurance gap analysis
    - Emergency fund targets
    - Tax-saving opportunities
    - Month-by-month action plan for the first 12 months

    Parameters:
    - age (int): Current age of the user
    - monthly_income (float): Monthly take-home income in ₹
    - monthly_expenses (float): Monthly expenses in ₹
    - existing_investments (float): Current investment corpus in ₹ (default: 0)
    - risk_profile (str): Risk profile - "conservative", "moderate", or "aggressive" (default: "moderate")
    - target_retirement_age (int): Target retirement age (default: 45)
    - goals (list[dict]): List of goals, each with "name", "amount", "years" (default: [])
    - city (str): City name for adjustments (default: "mumbai")

    Returns a structured JSON with the complete FIRE roadmap.
    """
    if goals is None:
        goals = []
    data = {
        "age": age,
        "monthly_income": monthly_income,
        "monthly_expenses": monthly_expenses,
        "existing_investments": existing_investments,
        "risk_profile": risk_profile,
        "target_retirement_age": target_retirement_age,
        "goals": goals,
        "city": city
    }
    inp   = FIREPlannerInput(**data)

    years_to_fire    = max(1, inp.target_retirement_age - inp.age)
    monthly_surplus  = inp.monthly_income - inp.monthly_expenses
    savings_rate_pct = round(monthly_surplus / inp.monthly_income * 100, 1)

    # Annual expenses at retirement (inflation-adjusted)
    annual_expenses_now         = inp.monthly_expenses * 12
    annual_expenses_at_retire   = annual_expenses_now * (1.06 ** years_to_fire)
    corpus_needed               = fire_corpus_needed(annual_expenses_at_retire)

    # Existing corpus grows to retirement
    alloc   = ASSET_ALLOCATION[inp.risk_profile]
    blended = alloc["equity"] * EQUITY_RETURN_ANNUAL + alloc["debt"] * 0.07 + alloc["gold"] * 0.08
    existing_corpus_future = future_value(inp.existing_investments, blended, years_to_fire)
    corpus_gap             = max(0, corpus_needed - existing_corpus_future)

    # Monthly SIP for FIRE corpus
    monthly_sip_fire = sip_for_goal(corpus_gap, years_to_fire, blended)

    # Per-goal SIPs
    goal_sips: list[SIPGoal] = []
    total_goal_sip = 0.0
    for g in inp.goals:
        gs = SIPGoal(
            goal_name               = g["name"],
            target_amount           = g["amount"],
            years_to_goal           = g["years"],
            monthly_sip_needed      = sip_for_goal(g["amount"], g["years"], blended),
            recommended_fund_category = (
                "Large-cap / Index Fund" if g["years"] >= 7
                else "Hybrid Fund" if g["years"] >= 3
                else "Liquid Fund / FD"
            ),
        )
        goal_sips.append(gs)
        total_goal_sip += gs.monthly_sip_needed

    # Insurance gap
    annual_income       = inp.monthly_income * 12
    term_needed         = term_cover_needed(annual_income)
    ef_target           = emergency_fund_target(inp.monthly_expenses, 6)
    # (simplified: assume no existing insurance passed in)

    # Tax saving opportunity
    taxable_approx      = max(0, annual_income - 50_000)   # post standard deduction
    tax_paid_approx     = calculate_tax(taxable_approx, "new")
    max_80c_saving      = SECTION_80C_LIMIT * 0.30 * 1.04  # rough saving at 30% slab + cess
    tax_saving_opp      = min(max_80c_saving, 46_800)       # 80C + 80D max common saving

    # First 12 months roadmap
    monthly_roadmap = []
    for month in range(1, 13):
        monthly_roadmap.append({
            "month":           month,
            "action":          _month_action(month, ef_target, inp.monthly_expenses, monthly_surplus),
            "fire_sip":        round(monthly_sip_fire, 0),
            "goal_sips":       round(total_goal_sip, 0),
            "total_invest":    round(monthly_sip_fire + total_goal_sip, 0),
            "corpus_built":    round(
                sip_for_goal(0, 0, 0) if False else
                (monthly_sip_fire + total_goal_sip) * month, 0
            ),
        })

    # AI commentary via LLM
    llm   = get_llm(temperature=0.3)
    prompt = (
        f"You are an expert Indian financial advisor. Summarize this FIRE plan in 3 concise bullet points. "
        f"User age: {inp.age}, retirement age: {inp.target_retirement_age}, "
        f"monthly surplus: ₹{monthly_surplus:,.0f}, corpus needed: ₹{corpus_needed:,.0f}, "
        f"monthly SIP for FIRE: ₹{monthly_sip_fire:,.0f}, savings rate: {savings_rate_pct}%. "
        f"Be encouraging but realistic. Use Indian rupee symbol ₹."
    )
    ai_commentary = llm.invoke(prompt).content

    result = FIREPlanOutput(
        fire_corpus_needed       = corpus_needed,
        years_to_fire            = years_to_fire,
        target_retirement_age    = inp.target_retirement_age,
        monthly_sip_needed       = monthly_sip_fire,
        current_savings_rate_pct = savings_rate_pct,
        asset_allocation         = alloc,
        goal_sips                = goal_sips,
        insurance_gap_term       = term_needed,
        insurance_gap_health     = 500_000,
        emergency_fund_target    = ef_target,
        emergency_fund_gap       = ef_target,   # simplified
        tax_saving_opportunity   = tax_saving_opp,
        monthly_roadmap          = monthly_roadmap,
        ai_commentary            = ai_commentary,
    )
    return result.model_dump_json(indent=2)


def _month_action(month: int, ef_target: float, monthly_expenses: float, surplus: float) -> str:
    if month == 1:
        return "Open a dedicated savings account for emergency fund. Start ₹0 SIP (setup month)."
    if month <= 3:
        return f"Build emergency fund. Target ₹{ef_target/6*month:,.0f} of ₹{ef_target:,.0f}."
    if month == 4:
        return "Emergency fund 50% done. Start ELSS SIP for 80C benefit."
    if month == 6:
        return "Emergency fund complete! Increase equity SIP allocation."
    if month == 9:
        return "Review insurance cover. Add term plan if not done."
    if month == 12:
        return "Year-end review: rebalance portfolio, file ITR, increase SIP by 10%."
    return "Continue SIPs. Review expenses. Stay disciplined."
