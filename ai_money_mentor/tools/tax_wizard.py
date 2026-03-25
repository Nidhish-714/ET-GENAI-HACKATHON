# tools/tax_wizard.py
"""
Tool 4 — Tax Wizard
Old vs New tax regime optimizer + missed deduction finder for India FY 2024-25.
"""

from __future__ import annotations
import json
from langchain.tools import tool
from schemas.inputs import TaxWizardInput
from schemas.outputs import TaxComparisonOutput
from utils.indian_finance import (
    calculate_tax, hra_exemption,
    STANDARD_DEDUCTION_OLD, STANDARD_DEDUCTION_NEW,
    SECTION_80C_LIMIT, SECTION_80D_SELF, SECTION_80D_PARENTS,
    SECTION_80D_SR_PARENTS, NPS_80CCD1B_LIMIT,
)
from utils.llm_client import get_llm


@tool("tax_wizard", return_direct=False)
def tax_wizard(
    gross_salary: float,
    basic_salary: float,
    city: str = "mumbai",
    hra_received: float = 0,
    rent_paid: float = 0,
    epf_employee: float = 0,
    section_80c_investments: float = 0,
    nps_80ccd1b: float = 0,
    health_insurance_premium_self: float = 0,
    health_insurance_premium_parents: float = 0,
    parents_senior_citizen: bool = False,
    home_loan_interest: float = 0,
    home_loan_principal: float = 0,
    other_deductions: float = 0,
    risk_profile: str = "moderate"
) -> str:
    """
    Tax Wizard — identifies every deduction you're missing and finds the optimal tax regime.

    Computes:
    - Taxable income under Old and New regime
    - Tax liability under both regimes
    - Recommends the better regime with exact savings
    - Lists missed deductions with potential savings
    - Suggests tax-saving investments ranked by risk + liquidity

    Parameters:
    - gross_salary (float): Annual gross CTC in ₹
    - basic_salary (float): Annual basic salary in ₹
    - city (str): City for HRA classification (default: "mumbai")
    - hra_received (float): Annual HRA received in ₹ (default: 0)
    - rent_paid (float): Annual rent paid in ₹ (default: 0)
    - epf_employee (float): Annual EPF employee contribution in ₹ (default: 0)
    - section_80c_investments (float): PPF/ELSS/LIC/etc. in ₹ (default: 0)
    - nps_80ccd1b (float): Additional NPS contribution (80CCD1B) in ₹ (default: 0)
    - health_insurance_premium_self (float): Health insurance premium for self in ₹ (default: 0)
    - health_insurance_premium_parents (float): Health insurance premium for parents in ₹ (default: 0)
    - parents_senior_citizen (bool): Whether parents are senior citizens (default: False)
    - home_loan_interest (float): Annual home loan interest paid in ₹ (default: 0)
    - home_loan_principal (float): Annual home loan principal paid in ₹ (default: 0)
    - other_deductions (float): Other deductions in ₹ (default: 0)
    - risk_profile (str): Risk profile - conservative/moderate/aggressive (default: "moderate")

    Returns JSON with tax comparison and recommendations.
    """
    data = {
        "gross_salary": gross_salary,
        "basic_salary": basic_salary,
        "hra_received": hra_received,
        "rent_paid": rent_paid,
        "city": city,
        "epf_employee": epf_employee,
        "section_80c_investments": section_80c_investments,
        "nps_80ccd1b": nps_80ccd1b,
        "health_insurance_premium_self": health_insurance_premium_self,
        "health_insurance_premium_parents": health_insurance_premium_parents,
        "parents_senior_citizen": parents_senior_citizen,
        "home_loan_interest": home_loan_interest,
        "home_loan_principal": home_loan_principal,
        "other_deductions": other_deductions,
        "risk_profile": risk_profile
    }
    inp  = TaxWizardInput(**data)

    # ── OLD REGIME COMPUTATION ────────────────────────────────────────────────

    hra_exempt = hra_exemption(inp.basic_salary, inp.hra_received, inp.rent_paid, inp.city)

    gross_old = inp.gross_salary - hra_exempt

    # Standard deduction
    gross_old -= STANDARD_DEDUCTION_OLD

    # 80C (EPF + investments, capped at 1.5L)
    total_80c = min(SECTION_80C_LIMIT, inp.epf_employee + inp.section_80c_investments + inp.home_loan_principal)
    gross_old -= total_80c

    # NPS 80CCD1B
    nps_deduction = min(NPS_80CCD1B_LIMIT, inp.nps_80ccd1b)
    gross_old -= nps_deduction

    # 80D
    health_self    = min(SECTION_80D_SELF, inp.health_insurance_premium_self)
    health_parents = min(
        SECTION_80D_SR_PARENTS if inp.parents_senior_citizen else SECTION_80D_PARENTS,
        inp.health_insurance_premium_parents,
    )
    gross_old -= (health_self + health_parents)

    # 24B: Home loan interest (capped at 2L for self-occupied)
    home_interest_deduction = min(200_000, inp.home_loan_interest)
    gross_old -= home_interest_deduction

    gross_old -= inp.other_deductions
    taxable_old = max(0, gross_old)
    tax_old     = calculate_tax(taxable_old, "old")

    # ── NEW REGIME COMPUTATION ────────────────────────────────────────────────

    taxable_new = max(0, inp.gross_salary - STANDARD_DEDUCTION_NEW)
    tax_new     = calculate_tax(taxable_new, "new")

    # ── COMPARISON ────────────────────────────────────────────────────────────

    recommended = "old" if tax_old < tax_new else "new"
    savings     = abs(tax_old - tax_new)
    effective_rate = round(
        (min(tax_old, tax_new) / inp.gross_salary * 100) if inp.gross_salary else 0, 2
    )

    deductions_claimed = {
        "HRA Exemption":       round(hra_exempt, 0),
        "Standard Deduction":  STANDARD_DEDUCTION_OLD,
        "Section 80C":         total_80c,
        "Section 80CCD(1B)":   nps_deduction,
        "Section 80D":         round(health_self + health_parents, 0),
        "Section 24B":         home_interest_deduction,
        "Other":               inp.other_deductions,
    }

    # ── MISSED DEDUCTIONS ─────────────────────────────────────────────────────

    missed = []

    unused_80c = max(0, SECTION_80C_LIMIT - total_80c)
    if unused_80c > 0:
        saving_80c = round(unused_80c * 0.30 * 1.04, 0)
        missed.append({
            "section": "80C",
            "description": f"₹{unused_80c:,.0f} unused. Max out via ELSS or PPF.",
            "potential_saving": saving_80c,
        })

    if inp.nps_80ccd1b < NPS_80CCD1B_LIMIT:
        gap = NPS_80CCD1B_LIMIT - inp.nps_80ccd1b
        missed.append({
            "section": "80CCD(1B) — NPS",
            "description": f"₹{gap:,.0f} unused NPS deduction. Open NPS Tier 1.",
            "potential_saving": round(gap * 0.30 * 1.04, 0),
        })

    if inp.health_insurance_premium_self < SECTION_80D_SELF:
        gap = SECTION_80D_SELF - inp.health_insurance_premium_self
        missed.append({
            "section": "80D (Self)",
            "description": f"₹{gap:,.0f} unused health insurance deduction.",
            "potential_saving": round(gap * 0.30 * 1.04, 0),
        })

    if inp.rent_paid == 0 and inp.hra_received > 0:
        missed.append({
            "section": "HRA",
            "description": "You receive HRA but didn't enter rent paid. If you pay rent, claim HRA exemption.",
            "potential_saving": round(inp.hra_received * 0.30, 0),
        })

    # ── INVESTMENT SUGGESTIONS ────────────────────────────────────────────────

    risk_suggestions = {
        "conservative": [
            {"instrument": "PPF", "section": "80C", "annual_return": "7.1%", "liquidity": "Low", "risk": "Zero"},
            {"instrument": "NSC", "section": "80C", "annual_return": "7.7%", "liquidity": "Low", "risk": "Zero"},
            {"instrument": "NPS Tier 1 (LC25)", "section": "80CCD1B", "annual_return": "9-11%", "liquidity": "Very Low", "risk": "Low"},
        ],
        "moderate": [
            {"instrument": "ELSS Mutual Fund", "section": "80C", "annual_return": "12-14%", "liquidity": "After 3 yr lock-in", "risk": "Medium"},
            {"instrument": "NPS Tier 1 (LC50)", "section": "80CCD1B", "annual_return": "10-12%", "liquidity": "Very Low", "risk": "Medium"},
            {"instrument": "Term Insurance Premium", "section": "80C", "annual_return": "Protection", "liquidity": "N/A", "risk": "Zero"},
        ],
        "aggressive": [
            {"instrument": "ELSS Mutual Fund (multi-cap)", "section": "80C", "annual_return": "14-16%", "liquidity": "After 3 yr lock-in", "risk": "High"},
            {"instrument": "NPS Tier 1 (LC75)", "section": "80CCD1B", "annual_return": "12-14%", "liquidity": "Very Low", "risk": "High"},
        ],
    }

    # AI commentary
    llm    = get_llm(temperature=0.2)
    prompt = (
        f"You are an expert Indian tax advisor. "
        f"Old regime tax: ₹{tax_old:,.0f}, New regime tax: ₹{tax_new:,.0f}. "
        f"Recommended: {recommended.upper()} regime saving ₹{savings:,.0f}. "
        f"Missed deductions: {len(missed)}. "
        f"Write 2 sentences explaining the recommendation and 1 urgent action before March 31. "
        f"Be specific with numbers."
    )
    ai_commentary = llm.invoke(prompt).content

    result = TaxComparisonOutput(
        old_regime_tax        = tax_old,
        new_regime_tax        = tax_new,
        recommended_regime    = recommended,
        savings_with_recommended = savings,
        deductions_claimed    = deductions_claimed,
        missed_deductions     = missed,
        suggested_investments = risk_suggestions.get(inp.risk_profile, risk_suggestions["moderate"]),
        effective_tax_rate_pct = effective_rate,
        ai_commentary         = ai_commentary,
    )
    return result.model_dump_json(indent=2)
