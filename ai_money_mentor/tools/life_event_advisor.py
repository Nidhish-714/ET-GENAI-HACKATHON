# tools/life_event_advisor.py
"""
Tool 3 — Life Event Financial Advisor
Handles bonus, inheritance, marriage, new baby, job loss, home purchase events.
"""

from __future__ import annotations
import json
from langchain.tools import tool
from schemas.inputs import LifeEventInput
from schemas.outputs import LifeEventOutput
from utils.indian_finance import (
    emergency_fund_target, sip_for_goal,
    ASSET_ALLOCATION, SECTION_80C_LIMIT,
)
from utils.llm_client import get_llm


_EVENT_PLAYBOOKS: dict[str, dict] = {
    "bonus": {
        "split": {"emergency_fund": 0.20, "loan_prepayment": 0.30, "equity_lump_sum": 0.30, "nps_80ccd1b": 0.20},
        "tip": "Stagger equity investment using 3-month STP to avoid timing risk.",
    },
    "inheritance": {
        "split": {"emergency_fund": 0.10, "equity_sip": 0.40, "debt_fund": 0.30, "gold_sgb": 0.10, "liquid_reserve": 0.10},
        "tip": "Don't rush. Park in liquid fund for 3 months while planning.",
    },
    "marriage": {
        "split": {"joint_emergency_fund": 0.25, "term_insurance": 0.05, "health_insurance": 0.05, "home_down_payment": 0.40, "joint_sip": 0.25},
        "tip": "Combine finances gradually. Start a joint SIP immediately.",
    },
    "new_baby": {
        "split": {"child_education_fund": 0.30, "health_insurance_upgrade": 0.10, "term_cover_increase": 0.10, "emergency_fund_top_up": 0.20, "ppf_for_child": 0.30},
        "tip": "Start Sukanya Samriddhi (girl child) or PPF for child immediately. Time is your biggest asset.",
    },
    "job_loss": {
        "split": {"emergency_fund_protect": 0.60, "essential_expenses": 0.30, "minimum_sip_continue": 0.10},
        "tip": "Do NOT stop SIPs if emergency fund > 3 months. Market dips = opportunity.",
    },
    "home_purchase": {
        "split": {"down_payment": 0.70, "registration_costs": 0.10, "emergency_fund": 0.10, "remaining_investments": 0.10},
        "tip": "Keep 20% down payment to avoid PMI. Don't liquidate equity during a down market.",
    },
}


@tool("life_event_advisor", return_direct=False)
def life_event_advisor(
    event: str,
    monthly_income: float,
    monthly_expenses: float,
    age: int,
    event_amount: float = None,
    existing_investments: float = 0,
    existing_loans: float = 0,
    tax_bracket_pct: float = 30.0,
    risk_profile: str = "moderate",
    goals: list[str] = None
) -> str:
    """
    Life Event Financial Advisor — AI-powered advice for major financial life events.

    Supported events: bonus, inheritance, marriage, new_baby, job_loss, home_purchase

    Provides:
    - Recommended allocation of funds/income across categories
    - Tax implications specific to India
    - Insurance review checklist
    - Priority action list
    - Things to AVOID

    Parameters:
    - event (str): One of the supported events (bonus, inheritance, marriage, new_baby, job_loss, home_purchase)
    - monthly_income (float): Monthly take-home income in ₹
    - monthly_expenses (float): Monthly expenses in ₹
    - age (int): Current age
    - event_amount (float): Amount received/involved in ₹ (optional, default: None)
    - existing_investments (float): Current investment corpus in ₹ (default: 0)
    - existing_loans (float): Total outstanding loan amount in ₹ (default: 0)
    - tax_bracket_pct (float): Marginal tax rate % (default: 30.0)
    - risk_profile (str): Risk profile - conservative/moderate/aggressive (default: "moderate")
    - goals (list[str]): List of goal strings (default: [])

    Returns structured JSON with recommendations.
    """
    if goals is None:
        goals = []
    data = {
        "event": event,
        "event_amount": event_amount,
        "monthly_income": monthly_income,
        "monthly_expenses": monthly_expenses,
        "existing_investments": existing_investments,
        "existing_loans": existing_loans,
        "tax_bracket_pct": tax_bracket_pct,
        "risk_profile": risk_profile,
        "age": age,
        "goals": goals
    }
    inp  = LifeEventInput(**data)

    playbook    = _EVENT_PLAYBOOKS.get(inp.event, _EVENT_PLAYBOOKS["bonus"])
    split       = playbook["split"]
    tip         = playbook["tip"]
    amount      = inp.event_amount or 0

    # Compute allocation amounts
    allocation: dict[str, float] = {
        k: round(amount * v, 0) for k, v in split.items()
    } if amount > 0 else split  # type: ignore

    # Tax implications per event
    tax_map = {
        "bonus":        "Bonus is fully taxable as salary income. TDS already deducted. Consider 80C investments to reduce liability.",
        "inheritance":  "Inheritance is NOT taxable in India (no estate duty). But rental income from inherited property IS taxable.",
        "marriage":     "Gifts from relatives at marriage are tax-exempt. Gifts from non-relatives > ₹50,000 are taxable.",
        "new_baby":     "Child's income until age 18 clubbed with parent (higher income). Use Sukanya Samriddhi for deduction.",
        "job_loss":     "Gratuity up to ₹20L and leave encashment up to ₹25L are exempt. PF withdrawal after 5 yrs is tax-free.",
        "home_purchase": "Principal repayment deductible under 80C (₹1.5L). Interest deductible under 24B (₹2L). Stamp duty also 80C.",
    }

    # Insurance review per event
    ins_map = {
        "bonus":        "Review if term cover = 15x annual income. Increase if needed.",
        "inheritance":  "Consider property insurance for inherited assets.",
        "marriage":     "Buy joint health floater (₹10L+). Increase term cover to include spouse income.",
        "new_baby":     "Upgrade health cover to family floater ₹20L+. Add critical illness rider.",
        "job_loss":     "COBRA/port employer health policy IMMEDIATELY. Do not let it lapse.",
        "home_purchase": "Mandatory home loan insurance (not necessary if term cover sufficient). Fire insurance for property.",
    }

    # Priority actions
    actions_map = {
        "bonus": [
            f"1. Prepay highest-interest loan first (saves {inp.existing_loans*0.12/12:,.0f}/month in interest)",
            "2. Max out 80C via ELSS before March 31",
            "3. Invest in NPS 80CCD1B for extra ₹50K deduction",
            "4. Park rest in Nifty 50 index fund via lump sum + STP",
        ],
        "inheritance": [
            "1. Park entire amount in liquid fund (do NOT rush)",
            "2. Consult a fee-only advisor (not commission-based)",
            "3. Create a 3-month plan before deploying capital",
            "4. Diversify across asset classes gradually",
        ],
        "marriage": [
            "1. Open joint savings account within 30 days",
            "2. Update nominees on ALL policies and investments",
            "3. Start a joint emergency fund (6 months combined expenses)",
            "4. Discuss money goals openly — align on FIRE target",
        ],
        "new_baby": [
            "1. Open Sukanya Samriddhi (girl) or SSY / PPF for child today",
            "2. Start ₹5,000/month SIP for child education fund (17-year horizon)",
            "3. Upgrade health insurance to family floater immediately",
            "4. Update Will and nominees",
        ],
        "job_loss": [
            "1. File for PF withdrawal if eligible (5+ years)",
            "2. Cut non-essential expenses by 30% immediately",
            "3. Do NOT withdraw equity investments (market will recover)",
            "4. Port employer health insurance within 30 days",
        ],
        "home_purchase": [
            "1. Keep 20% as down payment minimum",
            "2. Compare home loan rates — every 0.25% = ₹2L+ over 20 years",
            "3. Check 80C (principal) + 24B (interest) deductions",
            "4. Negotiate for CLSS subsidy if eligible (PMAY)",
        ],
    }

    do_not_map = {
        "bonus": ["Don't put all in FD (post-tax return < inflation)", "Don't buy luxury gadgets on impulse"],
        "inheritance": ["Don't invest in real estate immediately", "Don't share windfall publicly"],
        "marriage": ["Don't merge all finances immediately", "Don't cancel individual health policies before joint floater is active"],
        "new_baby": ["Don't buy child ULIP plans (high charges)", "Don't take education loan now — SIP is better"],
        "job_loss": ["Don't panic sell investments", "Don't withdraw EPF unless absolutely necessary"],
        "home_purchase": ["Don't over-leverage (EMI > 30% income is dangerous)", "Don't liquidate entire equity portfolio for down payment"],
    }

    # AI commentary
    llm    = get_llm(temperature=0.4)
    prompt = (
        f"You are a trusted Indian financial advisor. User experienced: {inp.event}. "
        f"Age: {inp.age}, income: ₹{inp.monthly_income:,.0f}/month, risk profile: {inp.risk_profile}. "
        f"Amount involved: ₹{amount:,.0f}. "
        f"Provide a 2-sentence warm, personalized financial reaction to this life event. "
        f"Then one India-specific tip most people miss. Be brief and actionable."
    )
    ai_commentary = llm.invoke(prompt).content

    result = LifeEventOutput(
        event                  = inp.event,
        recommended_allocation = allocation,
        tax_implications       = tax_map.get(inp.event, "Consult a CA for specific tax advice."),
        insurance_review       = ins_map.get(inp.event, "Review all insurance policies."),
        priority_actions       = actions_map.get(inp.event, ["Review all finances"]),
        do_not_do              = do_not_map.get(inp.event, []),
        ai_commentary          = ai_commentary,
    )
    return result.model_dump_json(indent=2)
