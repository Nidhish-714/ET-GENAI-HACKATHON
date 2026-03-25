# schemas/inputs.py
"""
Pydantic v2 input schemas for every AI Money Mentor tool.
The agent parses user natural language → these schemas → tool functions.
"""

from __future__ import annotations
from typing import Literal, Optional
from pydantic import BaseModel, Field


# ── FIRE Planner ──────────────────────────────────────────────────────────────

class FIREPlannerInput(BaseModel):
    age: int = Field(..., ge=18, le=65, description="Current age of the user")
    monthly_income: float = Field(..., gt=0, description="Monthly take-home income in ₹")
    monthly_expenses: float = Field(..., gt=0, description="Monthly expenses in ₹")
    existing_investments: float = Field(0, ge=0, description="Current investment corpus in ₹")
    risk_profile: Literal["conservative", "moderate", "aggressive"] = "moderate"
    target_retirement_age: int = Field(45, ge=30, le=70)
    goals: list[dict] = Field(
        default_factory=list,
        description='List of goals e.g. [{"name": "child education", "amount": 2000000, "years": 10}]',
    )
    city: str = Field("mumbai", description="City for HRA and cost-of-living adjustments")


# ── Money Health Score ────────────────────────────────────────────────────────

class MoneyHealthInput(BaseModel):
    monthly_income: float = Field(..., gt=0)
    monthly_expenses: float = Field(..., gt=0)
    emergency_fund: float = Field(0, ge=0, description="Current liquid emergency fund in ₹")
    term_insurance_cover: float = Field(0, ge=0, description="Term life cover in ₹")
    health_insurance_cover: float = Field(0, ge=0, description="Health cover in ₹")
    total_investments: float = Field(0, ge=0)
    equity_pct: float = Field(0, ge=0, le=100, description="% of investments in equity")
    debt_pct: float = Field(0, ge=0, le=100, description="% of investments in debt")
    gold_pct: float = Field(0, ge=0, le=100, description="% of investments in gold")
    total_debt_emi: float = Field(0, ge=0, description="Monthly EMI obligations in ₹")
    annual_income: float = Field(..., gt=0)
    has_will: bool = False
    epf_balance: float = Field(0, ge=0)
    nps_balance: float = Field(0, ge=0)
    age: int = Field(..., ge=18, le=80)


# ── Life Event Advisor ────────────────────────────────────────────────────────

class LifeEventInput(BaseModel):
    event: Literal["bonus", "inheritance", "marriage", "new_baby", "job_loss", "home_purchase"]
    event_amount: Optional[float] = Field(None, description="Amount received/involved in ₹")
    monthly_income: float = Field(..., gt=0)
    monthly_expenses: float = Field(..., gt=0)
    existing_investments: float = Field(0, ge=0)
    existing_loans: float = Field(0, ge=0, description="Total outstanding loan amount in ₹")
    tax_bracket_pct: float = Field(30.0, description="Marginal tax rate %")
    risk_profile: Literal["conservative", "moderate", "aggressive"] = "moderate"
    age: int = Field(..., ge=18, le=65)
    goals: list[str] = Field(default_factory=list, description='e.g. ["buy house in 5 years", "kids education"]')


# ── Tax Wizard ────────────────────────────────────────────────────────────────

class TaxWizardInput(BaseModel):
    gross_salary: float = Field(..., gt=0, description="Annual gross CTC in ₹")
    basic_salary: float = Field(..., gt=0, description="Annual basic salary in ₹")
    hra_received: float = Field(0, ge=0, description="Annual HRA received in ₹")
    rent_paid: float = Field(0, ge=0, description="Annual rent paid in ₹")
    city: str = Field("mumbai")
    epf_employee: float = Field(0, ge=0, description="Annual EPF employee contribution in ₹")
    section_80c_investments: float = Field(0, ge=0, description="PPF/ELSS/LIC/etc. in ₹")
    nps_80ccd1b: float = Field(0, ge=0, description="Additional NPS contribution (80CCD1B) in ₹")
    health_insurance_premium_self: float = Field(0, ge=0)
    health_insurance_premium_parents: float = Field(0, ge=0)
    parents_senior_citizen: bool = False
    home_loan_interest: float = Field(0, ge=0, description="Annual home loan interest paid in ₹")
    home_loan_principal: float = Field(0, ge=0, description="Annual home loan principal paid in ₹")
    other_deductions: float = Field(0, ge=0)
    risk_profile: Literal["conservative", "moderate", "aggressive"] = "moderate"


# ── Couple's Planner ──────────────────────────────────────────────────────────

class CouplesInput(BaseModel):
    partner1_income: float = Field(..., gt=0, description="Partner 1 monthly take-home in ₹")
    partner2_income: float = Field(..., gt=0, description="Partner 2 monthly take-home in ₹")
    partner1_age: int = Field(..., ge=18, le=65)
    partner2_age: int = Field(..., ge=18, le=65)
    combined_expenses: float = Field(..., gt=0)
    partner1_epf: float = Field(0, ge=0)
    partner2_epf: float = Field(0, ge=0)
    partner1_nps: float = Field(0, ge=0)
    partner2_nps: float = Field(0, ge=0)
    partner1_investments: float = Field(0, ge=0)
    partner2_investments: float = Field(0, ge=0)
    combined_loans: float = Field(0, ge=0)
    city: str = Field("mumbai")
    goals: list[dict] = Field(
        default_factory=list,
        description='[{"name": "home", "amount": 10000000, "years": 5}]',
    )
    risk_profile: Literal["conservative", "moderate", "aggressive"] = "moderate"


# ── MF Portfolio X-Ray ────────────────────────────────────────────────────────

class MFHolding(BaseModel):
    fund_name: str
    amount_invested: float = Field(..., gt=0, description="Total amount invested in ₹")
    current_value: float = Field(..., gt=0, description="Current NAV-based value in ₹")
    investment_date: str = Field(..., description="First investment date YYYY-MM-DD")
    category: Literal[
        "large_cap", "mid_cap", "small_cap", "flexi_cap",
        "hybrid", "debt", "elss", "index", "international", "sectoral"
    ]
    expense_ratio: float = Field(..., ge=0, le=5, description="TER %")
    benchmark_return_1yr: Optional[float] = None


class MFPortfolioInput(BaseModel):
    holdings: list[MFHolding] = Field(..., min_length=1)
    risk_profile: Literal["conservative", "moderate", "aggressive"] = "moderate"
    investment_horizon_years: int = Field(10, ge=1, le=40)
