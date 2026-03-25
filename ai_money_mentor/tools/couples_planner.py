# tools/couples_planner.py
"""
Tool 5 — Couple's Money Planner
India's first AI-powered joint financial planning optimizer.
"""

from __future__ import annotations
import json
from langchain.tools import tool
from schemas.inputs import CouplesInput
from schemas.outputs import CouplesOutput, SIPGoal
from utils.indian_finance import (
    sip_for_goal, emergency_fund_target, calculate_tax,
    ASSET_ALLOCATION, STANDARD_DEDUCTION_NEW, NPS_80CCD1B_LIMIT,
    SECTION_80C_LIMIT, METRO_CITIES,
)
from utils.llm_client import get_llm


@tool("couples_planner", return_direct=False)
def couples_planner(
    partner1_income: float,
    partner2_income: float,
    partner1_age: int,
    partner2_age: int,
    combined_expenses: float,
    city: str = "mumbai",
    partner1_epf: float = 0,
    partner2_epf: float = 0,
    partner1_nps: float = 0,
    partner2_nps: float = 0,
    partner1_investments: float = 0,
    partner2_investments: float = 0,
    combined_loans: float = 0,
    goals: list[dict] = None,
    risk_profile: str = "moderate"
) -> str:
    """
    Couple's Money Planner — optimizes finances across two incomes.

    Covers:
    - Combined monthly surplus and net worth
    - HRA claim optimization (who should claim)
    - NPS matching for maximum joint deduction
    - SIP split for tax efficiency
    - Joint vs individual insurance recommendation
    - Goal-wise SIP allocation
    - Combined tax savings

    Parameters:
    - partner1_income (float): Partner 1 monthly take-home in ₹
    - partner2_income (float): Partner 2 monthly take-home in ₹
    - partner1_age (int): Partner 1 age
    - partner2_age (int): Partner 2 age
    - combined_expenses (float): Combined monthly expenses in ₹
    - city (str): City for HRA calculations (default: "mumbai")
    - partner1_epf (float): Partner 1 annual EPF contribution in ₹ (default: 0)
    - partner2_epf (float): Partner 2 annual EPF contribution in ₹ (default: 0)
    - partner1_nps (float): Partner 1 annual NPS contribution in ₹ (default: 0)
    - partner2_nps (float): Partner 2 annual NPS contribution in ₹ (default: 0)
    - partner1_investments (float): Partner 1 existing investments in ₹ (default: 0)
    - partner2_investments (float): Partner 2 existing investments in ₹ (default: 0)
    - combined_loans (float): Total outstanding loans in ₹ (default: 0)
    - goals (list[dict]): List of goals with name, amount, years (default: [])
    - risk_profile (str): Risk profile - conservative/moderate/aggressive (default: "moderate")

    Returns JSON with joint optimization plan.
    """
    if goals is None:
        goals = []
    data = {
        "partner1_income": partner1_income,
        "partner2_income": partner2_income,
        "partner1_age": partner1_age,
        "partner2_age": partner2_age,
        "combined_expenses": combined_expenses,
        "partner1_epf": partner1_epf,
        "partner2_epf": partner2_epf,
        "partner1_nps": partner1_nps,
        "partner2_nps": partner2_nps,
        "partner1_investments": partner1_investments,
        "partner2_investments": partner2_investments,
        "combined_loans": combined_loans,
        "city": city,
        "goals": goals,
        "risk_profile": risk_profile
    }
    inp  = CouplesInput(**data)

    # Basic metrics
    combined_income  = (inp.partner1_income + inp.partner2_income) * 12
    combined_monthly = inp.partner1_income + inp.partner2_income
    surplus          = combined_monthly - inp.combined_expenses
    net_worth        = (inp.partner1_investments + inp.partner2_investments
                        + inp.partner1_epf + inp.partner2_epf
                        + inp.partner1_nps + inp.partner2_nps
                        - inp.combined_loans)

    # ── HRA Optimization ──────────────────────────────────────────────────────
    # In India, only one partner can claim HRA for the same rented property
    # Recommend higher earner claims HRA (saves more tax at higher slab)
    higher_earner    = "Partner 1" if inp.partner1_income >= inp.partner2_income else "Partner 2"
    hra_tip          = (
        f"{higher_earner} should claim HRA since they're in the higher tax slab. "
        f"This maximizes the rupee value of the exemption."
    )

    # ── NPS Optimization ─────────────────────────────────────────────────────
    # Both can claim 80CCD1B independently — ₹50K each = ₹1L combined
    p1_nps_gap = max(0, NPS_80CCD1B_LIMIT - inp.partner1_nps)
    p2_nps_gap = max(0, NPS_80CCD1B_LIMIT - inp.partner2_nps)
    nps_opt = {
        "partner1_nps_gap":     p1_nps_gap,
        "partner2_nps_gap":     p2_nps_gap,
        "combined_potential_saving": round((p1_nps_gap + p2_nps_gap) * 0.30 * 1.04, 0),
        "tip": "Both partners can claim ₹50,000 each under 80CCD(1B). Open NPS Tier 1 accounts for both.",
    }

    # ── SIP Split Optimization ────────────────────────────────────────────────
    # Assign ELSS to lower earner if 80C not maxed → same deduction, lower tax slab return
    # But LARGER SIPs should go to higher earner's account (psychological ownership)
    alloc       = ASSET_ALLOCATION[inp.risk_profile]
    total_sip   = surplus * 0.60  # invest 60% of surplus
    sip_p1      = round(total_sip * (inp.partner1_income / combined_monthly), 0)
    sip_p2      = round(total_sip - sip_p1, 0)

    # ── Goal SIPs ─────────────────────────────────────────────────────────────
    goal_sips: list[SIPGoal] = []
    blended = alloc["equity"] * 0.12 + alloc["debt"] * 0.07 + alloc["gold"] * 0.08
    for g in inp.goals:
        goal_sips.append(SIPGoal(
            goal_name               = g["name"],
            target_amount           = g["amount"],
            years_to_goal           = g["years"],
            monthly_sip_needed      = sip_for_goal(g["amount"], g["years"], blended),
            recommended_fund_category = "Equity MF" if g["years"] >= 7 else "Hybrid",
        ))

    # ── Insurance ─────────────────────────────────────────────────────────────
    ins_rec = (
        "Take a joint family floater health plan (₹25L+) — cheaper than two individual plans. "
        "Each partner needs individual term cover of 15x their income."
    )

    # ── Tax saving ────────────────────────────────────────────────────────────
    p1_annual = inp.partner1_income * 12
    p2_annual = inp.partner2_income * 12
    tax_old_p1 = calculate_tax(max(0, p1_annual - STANDARD_DEDUCTION_NEW - SECTION_80C_LIMIT - NPS_80CCD1B_LIMIT), "new")
    tax_old_p2 = calculate_tax(max(0, p2_annual - STANDARD_DEDUCTION_NEW - SECTION_80C_LIMIT - NPS_80CCD1B_LIMIT), "new")
    tax_before = calculate_tax(max(0, p1_annual - STANDARD_DEDUCTION_NEW), "new") + \
                 calculate_tax(max(0, p2_annual - STANDARD_DEDUCTION_NEW), "new")
    tax_combined_saving = round(tax_before - tax_old_p1 - tax_old_p2, 0)

    # AI commentary
    llm    = get_llm(temperature=0.4)
    prompt = (
        f"You are a warm Indian financial advisor for couples. "
        f"Combined monthly income: ₹{combined_monthly:,.0f}, surplus: ₹{surplus:,.0f}. "
        f"Net worth: ₹{net_worth/1e5:.1f}L. Goals: {[g['name'] for g in inp.goals]}. "
        f"Write 2 sentences of encouragement for this couple's financial journey "
        f"and one specific joint action they should take this weekend. Be warm and India-specific."
    )
    ai_commentary = llm.invoke(prompt).content

    result = CouplesOutput(
        combined_monthly_surplus    = surplus,
        combined_net_worth          = net_worth,
        hra_optimization            = {"recommendation": hra_tip, "claimant": higher_earner},
        nps_optimization            = nps_opt,
        sip_split                   = {"partner1": sip_p1, "partner2": sip_p2},
        joint_vs_individual_insurance = ins_rec,
        goal_plan                   = goal_sips,
        tax_combined_saving         = tax_combined_saving,
        ai_commentary               = ai_commentary,
    )
    return result.model_dump_json(indent=2)
