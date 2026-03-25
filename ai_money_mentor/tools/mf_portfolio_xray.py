# tools/mf_portfolio_xray.py
"""
Tool 6 — Mutual Fund Portfolio X-Ray
XIRR, overlap analysis, expense ratio drag, and AI rebalancing plan.
"""

from __future__ import annotations
import json
from datetime import date
from langchain.tools import tool
from schemas.inputs import MFPortfolioInput
from schemas.outputs import MFXRayOutput, FundAnalysis
from utils.indian_finance import xirr_approx, ASSET_ALLOCATION
from utils.llm_client import get_llm


# Known fund category overlaps (simplified)
_HIGH_OVERLAP_PAIRS = [
    ("large_cap", "index"),
    ("large_cap", "flexi_cap"),
    ("mid_cap",   "small_cap"),
]

_CATEGORY_TO_ASSET = {
    "large_cap":    "equity",
    "mid_cap":      "equity",
    "small_cap":    "equity",
    "flexi_cap":    "equity",
    "elss":         "equity",
    "index":        "equity",
    "sectoral":     "equity",
    "international":"equity",
    "hybrid":       "debt",   # simplified
    "debt":         "debt",
}


@tool("mf_portfolio_xray", return_direct=False)
def mf_portfolio_xray(
    holdings_json: str,
    risk_profile: str = "moderate",
    investment_horizon_years: int = 10
) -> str:
    """
    Mutual Fund Portfolio X-Ray — complete analysis of your MF holdings.

    Computes:
    - True XIRR for each fund and overall portfolio
    - Asset allocation vs recommended
    - Overlap analysis (warns if holding similar funds)
    - Expense ratio drag (annual cost in ₹)
    - Per-fund recommendation: Hold / Add / Redeem
    - AI-generated rebalancing plan

    Parameters:
    - holdings_json (str): JSON string of holdings list. Each holding has:
      - fund_name (str)
      - amount_invested (float): Total invested ₹
      - current_value (float): Current NAV value ₹
      - investment_date (str): YYYY-MM-DD
      - category (str): large_cap / mid_cap / small_cap / flexi_cap / hybrid / debt / elss / index / international / sectoral
      - expense_ratio (float): TER %
      - benchmark_return_1yr (float, optional): Benchmark 1-year return %
    - risk_profile (str): Risk profile - conservative/moderate/aggressive (default: "moderate")
    - investment_horizon_years (int): Investment horizon in years (default: 10)

    Returns detailed portfolio analysis JSON.
    """
    holdings = json.loads(holdings_json)
    data = {
        "holdings": holdings,
        "risk_profile": risk_profile,
        "investment_horizon_years": investment_horizon_years
    }
    inp  = MFPortfolioInput(**data)

    today       = date.today()
    fund_analyses: list[FundAnalysis] = []
    total_invested = 0.0
    total_value    = 0.0

    # ── Per-fund analysis ─────────────────────────────────────────────────────
    asset_bucket: dict[str, float] = {"equity": 0.0, "debt": 0.0, "gold": 0.0}

    for h in inp.holdings:
        total_invested += h.amount_invested
        total_value    += h.current_value

        # XIRR: simplified (lump sum approximation)
        inv_date  = date.fromisoformat(h.investment_date)
        days_held = (today - inv_date).days or 1
        cash_flows = [
            (-h.amount_invested, 0),
            (h.current_value, days_held),
        ]
        fund_xirr = xirr_approx(cash_flows)

        abs_return = round((h.current_value - h.amount_invested) / h.amount_invested * 100, 2)

        # Expense drag
        exp_drag = round(h.current_value * h.expense_ratio / 100, 0)

        # vs benchmark
        vs_bench = None
        if h.benchmark_return_1yr:
            vs_bench = round(fund_xirr - h.benchmark_return_1yr, 2)

        # Recommendation
        if fund_xirr < 5:
            rec = "Redeem — underperforming badly. Switch to index fund."
        elif h.expense_ratio > 1.5 and h.category in ("index", "large_cap"):
            rec = "Redeem — high expense ratio. Switch to direct plan or Nifty 50 index."
        elif fund_xirr >= 12 and h.expense_ratio <= 1.0:
            rec = "Add — strong performer at low cost."
        else:
            rec = "Hold — performing acceptably."

        # Asset bucket
        asset = _CATEGORY_TO_ASSET.get(h.category, "equity")
        asset_bucket[asset] = asset_bucket.get(asset, 0) + h.current_value

        fund_analyses.append(FundAnalysis(
            fund_name          = h.fund_name,
            xirr               = fund_xirr,
            absolute_return_pct = abs_return,
            expense_ratio      = h.expense_ratio,
            expense_drag_annual = exp_drag,
            vs_benchmark       = vs_bench,
            recommendation     = rec,
        ))

    # ── Overall Portfolio XIRR ────────────────────────────────────────────────
    days_avg = 365 * 3  # simplified average 3-year holding
    overall_cf = [(-total_invested, 0), (total_value, days_avg)]
    overall_xirr = xirr_approx(overall_cf)
    overall_abs  = round((total_value - total_invested) / total_invested * 100, 2) if total_invested else 0

    # ── Actual vs Recommended Allocation ─────────────────────────────────────
    actual_alloc = {
        k: round(v / total_value * 100, 1) if total_value else 0
        for k, v in asset_bucket.items()
    }
    rec_alloc_raw = ASSET_ALLOCATION[inp.risk_profile]
    recommended_alloc = {k: round(v * 100, 1) for k, v in rec_alloc_raw.items()}

    # ── Overlap Warnings ──────────────────────────────────────────────────────
    categories = [h.category for h in inp.holdings]
    overlap_warnings = []
    for cat_a, cat_b in _HIGH_OVERLAP_PAIRS:
        if cat_a in categories and cat_b in categories:
            overlap_warnings.append(
                f"High overlap: {cat_a.replace('_', ' ').title()} funds and "
                f"{cat_b.replace('_', ' ').title()} funds hold similar stocks. Consider consolidating."
            )

    # ── Total Expense Drag ────────────────────────────────────────────────────
    total_exp_drag = round(sum(fa.expense_drag_annual for fa in fund_analyses), 0)

    # ── Rebalancing Plan ──────────────────────────────────────────────────────
    rebalancing = []
    for asset, actual_pct in actual_alloc.items():
        target_pct = recommended_alloc.get(asset, 0)
        diff = round(actual_pct - target_pct, 1)
        if abs(diff) >= 5:
            action = "Reduce" if diff > 0 else "Increase"
            amount = round(abs(diff) / 100 * total_value, 0)
            rebalancing.append({
                "asset_class": asset,
                "current_pct": actual_pct,
                "target_pct":  target_pct,
                "action":      action,
                "amount":      amount,
                "how":         (
                    f"{action} {asset} exposure by ₹{amount:,.0f}. "
                    f"{'Pause SIP and redeem from' if action == 'Reduce' else 'Increase SIP in'} "
                    f"{'an ' + asset + ' fund.' if action == 'Increase' else 'this category.'}"
                ),
            })

    # AI commentary
    llm    = get_llm(temperature=0.3)
    prompt = (
        f"You are an expert Indian mutual fund analyst. "
        f"Portfolio: ₹{total_invested/1e5:.1f}L invested, ₹{total_value/1e5:.1f}L current value. "
        f"XIRR: {overall_xirr}%. Expense drag: ₹{total_exp_drag:,.0f}/year. "
        f"Overlap issues: {len(overlap_warnings)}. Rebalancing needed: {len(rebalancing)} asset classes. "
        f"Write 3 bullet points: (1) portfolio health, (2) biggest cost leak, (3) one action this month. "
        f"Be data-driven and India-specific."
    )
    ai_commentary = llm.invoke(prompt).content

    result = MFXRayOutput(
        total_invested              = total_invested,
        current_value               = total_value,
        overall_xirr                = overall_xirr,
        overall_absolute_return_pct = overall_abs,
        asset_allocation_actual     = actual_alloc,
        asset_allocation_recommended= recommended_alloc,
        overlap_warning             = overlap_warnings,
        expense_ratio_drag_annual   = total_exp_drag,
        fund_analyses               = fund_analyses,
        rebalancing_plan            = rebalancing,
        ai_commentary               = ai_commentary,
    )
    return result.model_dump_json(indent=2)
