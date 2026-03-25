# utils/indian_finance.py
"""
India-specific financial constants, tax slabs, and helper calculators.
"""

from __future__ import annotations
from typing import Literal

# ── Tax Slabs FY 2024-25 ──────────────────────────────────────────────────────

OLD_REGIME_SLABS = [
    (250_000,  0.00),
    (500_000,  0.05),
    (1_000_000, 0.20),
    (float("inf"), 0.30),
]

NEW_REGIME_SLABS = [
    (300_000,  0.00),
    (600_000,  0.05),
    (900_000,  0.10),
    (1_200_000, 0.15),
    (1_500_000, 0.20),
    (float("inf"), 0.30),
]

STANDARD_DEDUCTION_OLD = 50_000
STANDARD_DEDUCTION_NEW = 75_000  # Budget 2024

# Section deduction limits
SECTION_80C_LIMIT     = 150_000
SECTION_80D_SELF      = 25_000
SECTION_80D_PARENTS   = 25_000
SECTION_80D_SR_PARENTS= 50_000
NPS_80CCD1B_LIMIT     = 50_000
HRA_EXEMPTION_METRO   = 0.50   # 50% of basic for metro cities
HRA_EXEMPTION_NON_METRO = 0.40

METRO_CITIES = {"mumbai", "delhi", "kolkata", "chennai", "bengaluru", "hyderabad", "pune", "ahmedabad"}

# ── Inflation / Return Assumptions ────────────────────────────────────────────

EQUITY_RETURN_ANNUAL     = 0.12   # 12% CAGR (Nifty 50 long-term)
DEBT_RETURN_ANNUAL       = 0.07   # 7% (FD / debt MF)
GOLD_RETURN_ANNUAL       = 0.08   # 8%
INFLATION_ANNUAL         = 0.06   # 6% CPI
REAL_ESTATE_RETURN       = 0.09   # 9%
EPF_RETURN_ANNUAL        = 0.0815 # 8.15% FY24

# ── Asset allocation by risk profile ─────────────────────────────────────────

ASSET_ALLOCATION = {
    "conservative": {"equity": 0.30, "debt": 0.60, "gold": 0.10},
    "moderate":     {"equity": 0.60, "debt": 0.30, "gold": 0.10},
    "aggressive":   {"equity": 0.80, "debt": 0.15, "gold": 0.05},
}

# ── Insurance thumb-rules ─────────────────────────────────────────────────────

TERM_COVER_MULTIPLE   = 15   # 15x annual income
HEALTH_COVER_MINIMUM  = 500_000   # ₹5 lakh minimum


# ── Helper functions ──────────────────────────────────────────────────────────

def calculate_tax(
    taxable_income: float,
    regime: Literal["old", "new"] = "new",
) -> float:
    """Compute income tax (excluding cess) for a given taxable income."""
    slabs = OLD_REGIME_SLABS if regime == "old" else NEW_REGIME_SLABS
    tax = 0.0
    prev = 0.0
    for limit, rate in slabs:
        slab_income = min(taxable_income, limit) - prev
        if slab_income <= 0:
            break
        tax += slab_income * rate
        prev = limit
    # 4% Health & Education cess
    tax *= 1.04
    # Section 87A rebate (up to ₹12,500 if income ≤ 5L old / ₹25,000 if ≤ 7L new)
    if regime == "old" and taxable_income <= 500_000:
        tax = max(0, tax - 12_500)
    if regime == "new" and taxable_income <= 700_000:
        tax = max(0, tax - 25_000)
    return round(tax, 2)


def hra_exemption(basic: float, hra_received: float, rent_paid: float, city: str) -> float:
    """Calculate HRA exemption — minimum of 3 conditions."""
    metro = city.lower() in METRO_CITIES
    pct   = HRA_EXEMPTION_METRO if metro else HRA_EXEMPTION_NON_METRO
    return min(hra_received, basic * pct, max(0, rent_paid - 0.10 * basic))


def sip_for_goal(
    goal_amount: float,
    years: int,
    annual_return: float = EQUITY_RETURN_ANNUAL,
) -> float:
    """Monthly SIP needed to reach goal_amount in `years` years."""
    r  = annual_return / 12
    n  = years * 12
    if r == 0:
        return goal_amount / n
    sip = goal_amount * r / ((1 + r) ** n - 1)
    return round(sip, 2)


def future_value(
    present_value: float,
    annual_return: float,
    years: int,
) -> float:
    """Lump-sum future value."""
    return round(present_value * (1 + annual_return) ** years, 2)


def inflation_adjusted(amount: float, years: int) -> float:
    """Purchasing power of `amount` after `years` at 6% inflation."""
    return round(amount * (1 + INFLATION_ANNUAL) ** years, 2)


def emergency_fund_target(monthly_expenses: float, months: int = 6) -> float:
    return monthly_expenses * months


def term_cover_needed(annual_income: float) -> float:
    return annual_income * TERM_COVER_MULTIPLE


def fire_corpus_needed(annual_expenses: float, withdrawal_rate: float = 0.04) -> float:
    """FIRE corpus using the 4% safe-withdrawal rule."""
    return round(annual_expenses / withdrawal_rate, 2)


def xirr_approx(cash_flows: list[tuple[float, float]]) -> float:
    """
    Approximate XIRR using Newton-Raphson.
    cash_flows: list of (amount, days_from_start)  negative = invested, positive = current value
    """
    rate = 0.10
    for _ in range(100):
        npv   = sum(cf / (1 + rate) ** (d / 365) for cf, d in cash_flows)
        d_npv = sum(-d / 365 * cf / (1 + rate) ** (d / 365 + 1) for cf, d in cash_flows)
        if abs(d_npv) < 1e-9:
            break
        rate -= npv / d_npv
    return round(rate * 100, 2)
