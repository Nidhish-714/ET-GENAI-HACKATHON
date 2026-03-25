# tools/money_health_score.py
"""
Tool 2 — Money Health Score
5-minute onboarding → comprehensive financial wellness score across 6 dimensions.
"""

from __future__ import annotations
import json
from langchain.tools import tool
from schemas.inputs import MoneyHealthInput
from schemas.outputs import MoneyHealthOutput, DimensionScore
from utils.indian_finance import emergency_fund_target, term_cover_needed
from utils.llm_client import get_llm


def _grade(score: int) -> str:
    if score >= 90: return "A+"
    if score >= 80: return "A"
    if score >= 70: return "B"
    if score >= 55: return "C"
    if score >= 40: return "D"
    return "F"

def _label(score: int) -> str:
    if score >= 80: return "Excellent"
    if score >= 60: return "Good"
    if score >= 40: return "Fair"
    return "Poor"


@tool("money_health_score", return_direct=False)
def money_health_score(
    monthly_income: float,
    monthly_expenses: float,
    annual_income: float,
    emergency_fund: float = 0,
    term_insurance_cover: float = 0,
    health_insurance_cover: float = 0,
    total_investments: float = 0,
    equity_pct: float = 0,
    debt_pct: float = 0,
    gold_pct: float = 0,
    total_debt_emi: float = 0,
    age: int = 30,
    epf_balance: float = 0,
    nps_balance: float = 0,
    has_will: bool = False
) -> str:
    """
    Money Health Score — scores a user's financial wellness across 6 dimensions:
    1. Emergency Preparedness
    2. Insurance Coverage
    3. Investment Diversification
    4. Debt Health
    5. Tax Efficiency
    6. Retirement Readiness

    Each dimension scored 0-100. Overall score and grade (A+ to F) provided.
    Includes top 3 priority actions and AI commentary.

    Parameters:
    - monthly_income (float): Monthly take-home income in ₹
    - monthly_expenses (float): Monthly expenses in ₹
    - annual_income (float): Annual gross income in ₹
    - emergency_fund (float): Current liquid emergency fund in ₹ (default: 0)
    - term_insurance_cover (float): Term life insurance cover in ₹ (default: 0)
    - health_insurance_cover (float): Health insurance cover in ₹ (default: 0)
    - total_investments (float): Total investment corpus in ₹ (default: 0)
    - equity_pct (float): Percentage in equity (0-100, default: 0)
    - debt_pct (float): Percentage in debt (0-100, default: 0)
    - gold_pct (float): Percentage in gold (0-100, default: 0)
    - total_debt_emi (float): Monthly debt EMI in ₹ (default: 0)
    - age (int): Current age (default: 30)
    - epf_balance (float): EPF balance in ₹ (default: 0)
    - nps_balance (float): NPS balance in ₹ (default: 0)
    - has_will (bool): Whether user has a will (default: False)

    Returns JSON with overall score, dimension breakdown, and recommendations.
    """
    data = {
        "monthly_income": monthly_income,
        "monthly_expenses": monthly_expenses,
        "annual_income": annual_income,
        "emergency_fund": emergency_fund,
        "term_insurance_cover": term_insurance_cover,
        "health_insurance_cover": health_insurance_cover,
        "total_investments": total_investments,
        "equity_pct": equity_pct,
        "debt_pct": debt_pct,
        "gold_pct": gold_pct,
        "total_debt_emi": total_debt_emi,
        "age": age,
        "epf_balance": epf_balance,
        "nps_balance": nps_balance,
        "has_will": has_will
    }
    inp   = MoneyHealthInput(**data)

    # ── Dimension 1: Emergency Preparedness ──────────────────────────────────
    ef_target  = emergency_fund_target(inp.monthly_expenses, 6)
    ef_months  = inp.emergency_fund / inp.monthly_expenses if inp.monthly_expenses else 0
    ep_score   = min(100, int(ef_months / 6 * 100))
    ep_issue   = f"You have {ef_months:.1f} months of emergency fund. Target is 6 months."
    ep_fix     = f"Add ₹{max(0, ef_target - inp.emergency_fund):,.0f} to liquid FD/savings."

    # ── Dimension 2: Insurance Coverage ──────────────────────────────────────
    term_needed   = term_cover_needed(inp.annual_income)
    term_score    = min(100, int(inp.term_insurance_cover / term_needed * 100))
    health_score  = min(100, int(inp.health_insurance_cover / 500_000 * 100))
    ins_score     = int((term_score + health_score) / 2)
    ins_issue     = f"Term cover: ₹{inp.term_insurance_cover/1e7:.1f}Cr vs needed ₹{term_needed/1e7:.1f}Cr."
    ins_fix       = "Buy term plan online (iCover/PolicyBazaar). ₹1Cr cover at ~₹700/month for age 30."

    # ── Dimension 3: Investment Diversification ───────────────────────────────
    total_pct = inp.equity_pct + inp.debt_pct + inp.gold_pct
    if total_pct > 0:
        eq  = inp.equity_pct / total_pct
        dbt = inp.debt_pct   / total_pct
        gld = inp.gold_pct   / total_pct
        # Ideal for moderate: 60/30/10
        div_score = max(0, 100 - int(
            abs(eq - 0.60) * 100 + abs(dbt - 0.30) * 100 + abs(gld - 0.10) * 100
        ))
    else:
        div_score = 0
    div_issue = f"Portfolio split: Equity {inp.equity_pct}% / Debt {inp.debt_pct}% / Gold {inp.gold_pct}%"
    div_fix   = "Target 60:30:10 (equity:debt:gold) for moderate risk. Start a Nifty 50 index SIP."

    # ── Dimension 4: Debt Health ──────────────────────────────────────────────
    emi_to_income = inp.total_debt_emi / inp.monthly_income if inp.monthly_income else 1
    if emi_to_income <= 0.10:   debt_score = 100
    elif emi_to_income <= 0.20: debt_score = 80
    elif emi_to_income <= 0.30: debt_score = 60
    elif emi_to_income <= 0.40: debt_score = 40
    else:                       debt_score = max(0, int((1 - emi_to_income) * 100))
    debt_issue = f"EMI/Income ratio: {emi_to_income*100:.0f}% (healthy < 30%)"
    debt_fix   = "Pay off high-interest credit card debt first. Use avalanche method."

    # ── Dimension 5: Tax Efficiency ───────────────────────────────────────────
    # Proxy: savings rate implies 80C utilisation
    savings_rate = (inp.monthly_income - inp.monthly_expenses) / inp.monthly_income
    if savings_rate >= 0.30:   tax_score = 90
    elif savings_rate >= 0.20: tax_score = 70
    elif savings_rate >= 0.10: tax_score = 50
    else:                      tax_score = 30
    tax_issue = f"Savings rate: {savings_rate*100:.0f}%. Utilise 80C (₹1.5L), 80D, NPS (₹50K) for deductions."
    tax_fix   = "Max out ELSS (80C ₹1.5L) + NPS (80CCD1B ₹50K) = save up to ₹62,400/yr in tax."

    # ── Dimension 6: Retirement Readiness ────────────────────────────────────
    years_to_60     = max(1, 60 - inp.age)
    corpus_target   = (inp.monthly_expenses * 12) * (1.06 ** years_to_60) / 0.04
    current_corpus  = inp.total_investments + inp.epf_balance + inp.nps_balance
    ret_score       = min(100, int(current_corpus / corpus_target * 100))
    ret_issue       = f"Retirement corpus progress: ₹{current_corpus/1e5:.1f}L / ₹{corpus_target/1e7:.1f}Cr needed."
    ret_fix         = "Start NPS Tier 1 + increase EPF VPF contribution. Compound works best early."

    # ── Overall Score ─────────────────────────────────────────────────────────
    weights = [0.20, 0.20, 0.15, 0.15, 0.15, 0.15]
    scores  = [ep_score, ins_score, div_score, debt_score, tax_score, ret_score]
    overall = int(sum(w * s for w, s in zip(weights, scores)))

    dimensions = [
        DimensionScore(name="Emergency Preparedness", score=ep_score,   label=_label(ep_score),   key_issue=ep_issue,   quick_fix=ep_fix),
        DimensionScore(name="Insurance Coverage",     score=ins_score,  label=_label(ins_score),  key_issue=ins_issue,  quick_fix=ins_fix),
        DimensionScore(name="Investment Diversity",   score=div_score,  label=_label(div_score),  key_issue=div_issue,  quick_fix=div_fix),
        DimensionScore(name="Debt Health",            score=debt_score, label=_label(debt_score), key_issue=debt_issue, quick_fix=debt_fix),
        DimensionScore(name="Tax Efficiency",         score=tax_score,  label=_label(tax_score),  key_issue=tax_issue,  quick_fix=tax_fix),
        DimensionScore(name="Retirement Readiness",   score=ret_score,  label=_label(ret_score),  key_issue=ret_issue,  quick_fix=ret_fix),
    ]

    # Top 3 priorities = 3 lowest-scoring dimensions
    sorted_dims = sorted(dimensions, key=lambda d: d.score)
    top3 = [f"[{d.name}] {d.quick_fix}" for d in sorted_dims[:3]]

    # AI commentary
    llm    = get_llm(temperature=0.3)
    prompt = (
        f"You are a warm, encouraging Indian financial advisor. "
        f"User's Money Health Score: {overall}/100 (grade {_grade(overall)}). "
        f"Weakest areas: {', '.join(d.name for d in sorted_dims[:2])}. "
        f"Write 2 short, personalized sentences of encouragement + 1 action they can take TODAY. "
        f"Be specific to India. Use ₹ symbol."
    )
    ai_commentary = llm.invoke(prompt).content

    result = MoneyHealthOutput(
        overall_score  = overall,
        grade          = _grade(overall),
        dimensions     = dimensions,
        top_3_actions  = top3,
        ai_commentary  = ai_commentary,
    )
    return result.model_dump_json(indent=2)
