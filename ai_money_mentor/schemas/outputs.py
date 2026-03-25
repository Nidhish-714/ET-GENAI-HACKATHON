# schemas/outputs.py
"""
Structured output schemas returned by each tool.
All monetary values are in Indian Rupees (₹).
"""

from __future__ import annotations
from typing import Any, Optional
from pydantic import BaseModel


class SIPGoal(BaseModel):
    goal_name: str
    target_amount: float
    years_to_goal: int
    monthly_sip_needed: float
    recommended_fund_category: str


class FIREPlanOutput(BaseModel):
    fire_corpus_needed: float
    years_to_fire: int
    target_retirement_age: int
    monthly_sip_needed: float
    current_savings_rate_pct: float
    asset_allocation: dict[str, float]
    goal_sips: list[SIPGoal]
    insurance_gap_term: float
    insurance_gap_health: float
    emergency_fund_target: float
    emergency_fund_gap: float
    tax_saving_opportunity: float
    monthly_roadmap: list[dict[str, Any]]  # First 12 months
    ai_commentary: str


class DimensionScore(BaseModel):
    name: str
    score: int  # 0-100
    label: str  # Poor / Fair / Good / Excellent
    key_issue: str
    quick_fix: str


class MoneyHealthOutput(BaseModel):
    overall_score: int
    grade: str  # A+ / A / B / C / D / F
    dimensions: list[DimensionScore]
    top_3_actions: list[str]
    ai_commentary: str


class LifeEventOutput(BaseModel):
    event: str
    recommended_allocation: dict[str, float]  # {"emergency_fund": 50000, "equity_sip": 20000, ...}
    tax_implications: str
    insurance_review: str
    priority_actions: list[str]
    do_not_do: list[str]
    ai_commentary: str


class TaxComparisonOutput(BaseModel):
    old_regime_tax: float
    new_regime_tax: float
    recommended_regime: str
    savings_with_recommended: float
    deductions_claimed: dict[str, float]
    missed_deductions: list[dict[str, Any]]  # [{"section": "80D", "potential_saving": 7800}]
    suggested_investments: list[dict[str, Any]]
    effective_tax_rate_pct: float
    ai_commentary: str


class CouplesOutput(BaseModel):
    combined_monthly_surplus: float
    combined_net_worth: float
    hra_optimization: dict[str, Any]
    nps_optimization: dict[str, Any]
    sip_split: dict[str, float]  # {"partner1": 15000, "partner2": 10000}
    joint_vs_individual_insurance: str
    goal_plan: list[SIPGoal]
    tax_combined_saving: float
    ai_commentary: str


class FundAnalysis(BaseModel):
    fund_name: str
    xirr: float
    absolute_return_pct: float
    expense_ratio: float
    expense_drag_annual: float
    vs_benchmark: Optional[float]
    recommendation: str  # Hold / Redeem / Add


class MFXRayOutput(BaseModel):
    total_invested: float
    current_value: float
    overall_xirr: float
    overall_absolute_return_pct: float
    asset_allocation_actual: dict[str, float]
    asset_allocation_recommended: dict[str, float]
    overlap_warning: list[str]
    expense_ratio_drag_annual: float
    fund_analyses: list[FundAnalysis]
    rebalancing_plan: list[dict[str, Any]]
    ai_commentary: str
