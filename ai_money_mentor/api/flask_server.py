"""
Flask REST API for AI Money Mentor.
Run with: python api/flask_server.py
"""

from __future__ import annotations

import json
import os
import sys
import traceback
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from agents.money_mentor_agent import MoneyMentorChat
from schemas.inputs import (
    CouplesInput,
    FIREPlannerInput,
    LifeEventInput,
    MFPortfolioInput,
    MoneyHealthInput,
    TaxWizardInput,
)
from tools import (
    ALL_TOOLS,
    couples_planner,
    fire_planner,
    life_event_advisor,
    mf_portfolio_xray,
    money_health_score,
    tax_wizard,
)

load_dotenv()

app = Flask(__name__)
CORS(app)

_sessions: dict[str, MoneyMentorChat] = {}


def _risk_to_backend(value: str | None, default: str = "moderate") -> str:
    if not value:
        return default
    return value.strip().lower()


def _ok(data: Any, status: int = 200):
    return jsonify(data), status


def _error(message: str, status: int = 400, field_errors: dict[str, list[str]] | None = None):
    body: dict[str, Any] = {"message": message}
    if field_errors:
        body["field_errors"] = field_errors
    return jsonify(body), status


def _run_tool(tool_obj: Any, payload: dict[str, Any]) -> dict[str, Any]:
    result = tool_obj.invoke(payload)
    if isinstance(result, str):
        return json.loads(result)
    return result


def _to_goal_list(goals: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    if not goals:
        return []
    normalized: list[dict[str, Any]] = []
    for goal in goals:
        normalized.append(
            {
                "name": goal.get("name") or goal.get("goal_name") or "Goal",
                "amount": float(goal.get("amount") or goal.get("target_amount") or 0),
                "years": int(goal.get("years") or goal.get("years_from_now") or 1),
            }
        )
    return normalized


def _for_frontend_fire(raw: dict[str, Any]) -> dict[str, Any]:
    goals = raw.get("goal_sips", [])
    goals_progress: list[dict[str, Any]] = []
    for item in goals:
        feasibility = "High" if item.get("years_to_goal", 0) >= 10 else "Medium" if item.get("years_to_goal", 0) >= 5 else "Low"
        goals_progress.append(
            {
                "goal_name": item.get("goal_name", "Goal"),
                "target_amount": item.get("target_amount", 0),
                "sip_needed": item.get("monthly_sip_needed", 0),
                "feasibility": feasibility,
            }
        )

    return {
        "years_to_fire": raw.get("years_to_fire", 0),
        "retirement_age": raw.get("target_retirement_age", 0),
        "corpus_needed": raw.get("fire_corpus_needed", 0),
        "monthly_sip_required": raw.get("monthly_sip_needed", 0),
        "savings_rate": raw.get("current_savings_rate_pct", 0),
        "emergency_fund_gap": raw.get("emergency_fund_gap", 0),
        "goals_progress": goals_progress,
        "ai_commentary": raw.get("ai_commentary", ""),
    }


def _for_frontend_health(raw: dict[str, Any]) -> dict[str, Any]:
    dimensions = raw.get("dimensions", [])
    mapped = []
    for row in dimensions:
        label = row.get("label", "Needs Work")
        normalized_label = (
            "Excellent"
            if label.lower().startswith("excellent")
            else "Good"
            if label.lower().startswith("good")
            else "Critical"
            if label.lower().startswith("poor")
            else "Needs Work"
        )
        mapped.append(
            {
                "name": row.get("name", "Dimension"),
                "score": int(row.get("score", 0)),
                "label": normalized_label,
            }
        )

    top_actions: list[dict[str, Any]] = []
    for index, action in enumerate(raw.get("top_3_actions", [])[:3], start=1):
        title = action.split("]", 1)[0].replace("[", "").strip() if "]" in action else f"Priority Action {index}"
        explanation = action.split("]", 1)[1].strip() if "]" in action else action
        top_actions.append({"priority": index, "title": title, "explanation": explanation})

    return {
        "overall_score": raw.get("overall_score", 0),
        "grade": raw.get("grade", "F"),
        "dimensions": mapped,
        "top_actions": top_actions,
        "score_history": [],
        "ai_commentary": raw.get("ai_commentary", ""),
    }


def _tax_slab_breakdown(taxable_income: float, regime: str) -> list[dict[str, Any]]:
    slabs_old = [
        (250000, 0.0, "0 - 2.5L (0%)"),
        (250000, 0.05, "2.5L - 5L (5%)"),
        (500000, 0.2, "5L - 10L (20%)"),
        (float("inf"), 0.3, "10L+ (30%)"),
    ]
    slabs_new = [
        (300000, 0.0, "0 - 3L (0%)"),
        (300000, 0.05, "3L - 6L (5%)"),
        (300000, 0.1, "6L - 9L (10%)"),
        (300000, 0.15, "9L - 12L (15%)"),
        (300000, 0.2, "12L - 15L (20%)"),
        (float("inf"), 0.3, "15L+ (30%)"),
    ]
    slabs = slabs_old if regime == "old" else slabs_new
    remaining = max(0, taxable_income)
    output = []

    for cap, rate, label in slabs:
        if remaining <= 0:
            break
        amount = min(remaining, cap)
        output.append({"slab": label, "taxable_amount": round(amount, 2), "tax": round(amount * rate, 2)})
        remaining -= amount

    return output


def _for_frontend_tax(raw: dict[str, Any], payload: dict[str, Any]) -> dict[str, Any]:
    gross = float(payload.get("gross_salary", 0))
    deductions_old = float(sum(raw.get("deductions_claimed", {}).values()))
    taxable_old = max(0.0, gross - deductions_old)
    taxable_new = max(0.0, gross - 75000)
    old_tax = float(raw.get("old_regime_tax", 0))
    new_tax = float(raw.get("new_regime_tax", 0))
    old_cess = round(old_tax * 0.04, 2)
    new_cess = round(new_tax * 0.04, 2)

    old_net = old_tax
    new_net = new_tax

    missed = []
    for item in raw.get("missed_deductions", []):
        missed.append(
            {
                "section": item.get("section", "N/A"),
                "description": item.get("description", ""),
                "used": 0,
                "max_limit": 0,
                "potential_tax_saving": item.get("potential_saving", 0),
            }
        )

    recommended = raw.get("recommended_regime", "new")
    best_tax = min(old_net, new_net)

    return {
        "old_regime": {
            "gross_income": gross,
            "total_deductions": deductions_old,
            "taxable_income": taxable_old,
            "tax": round(old_tax - old_cess, 2),
            "cess": old_cess,
            "net_tax_payable": old_net,
            "slab_breakdown": _tax_slab_breakdown(taxable_old, "old"),
        },
        "new_regime": {
            "gross_income": gross,
            "total_deductions": 75000,
            "taxable_income": taxable_new,
            "tax": round(new_tax - new_cess, 2),
            "cess": new_cess,
            "net_tax_payable": new_net,
            "slab_breakdown": _tax_slab_breakdown(taxable_new, "new"),
        },
        "recommended_regime": recommended,
        "savings_amount": abs(old_net - new_net),
        "effective_tax_rate": round((best_tax / gross * 100), 2) if gross else 0,
        "bracket_avg_rate": 12.0,
        "missed_deductions": missed,
        "ai_commentary": raw.get("ai_commentary", ""),
    }


def _for_frontend_mf(raw: dict[str, Any]) -> dict[str, Any]:
    fund_analysis = []
    for row in raw.get("fund_analyses", []):
        recommendation_text = str(row.get("recommendation", "HOLD")).upper()
        if recommendation_text.startswith("REDEEM"):
            recommendation = "REDEEM"
        elif recommendation_text.startswith("ADD"):
            recommendation = "ADD MORE"
        elif recommendation_text.startswith("HOLD"):
            recommendation = "HOLD"
        else:
            recommendation = "REVIEW"

        benchmark = row.get("vs_benchmark")
        benchmark_1yr = 0 if benchmark is None else row.get("xirr", 0) - benchmark

        fund_analysis.append(
            {
                "fund_name": row.get("fund_name", "Fund"),
                "invested": 0,
                "current_value": 0,
                "gain_percent": row.get("absolute_return_pct", 0),
                "xirr": row.get("xirr", 0),
                "expense_ratio": row.get("expense_ratio", 0),
                "benchmark_1yr_return": benchmark_1yr,
                "alpha": benchmark if benchmark is not None else 0,
                "recommendation": recommendation,
            }
        )

    rebalance = []
    for item in raw.get("rebalancing_plan", []):
        action_raw = str(item.get("action", "")).upper()
        action = "SELL" if action_raw.startswith("REDUCE") else "BUY"
        rebalance.append(
            {
                "asset_class": item.get("asset_class", "equity").title(),
                "current_percent": item.get("current_pct", 0),
                "target_percent": item.get("target_pct", 0),
                "action": action,
                "amount": item.get("amount", 0),
            }
        )

    return {
        "total_invested": raw.get("total_invested", 0),
        "current_value": raw.get("current_value", 0),
        "absolute_gain": raw.get("current_value", 0) - raw.get("total_invested", 0),
        "absolute_gain_percent": raw.get("overall_absolute_return_pct", 0),
        "portfolio_xirr": raw.get("overall_xirr", 0),
        "expense_drag_per_year": raw.get("expense_ratio_drag_annual", 0),
        "allocation": raw.get("asset_allocation_actual", {}),
        "fund_analysis": fund_analysis,
        "overlap_warning": raw.get("overlap_warning", []),
        "rebalancing_plan": rebalance,
        "ai_commentary": raw.get("ai_commentary", ""),
    }


def _for_frontend_life_event(raw: dict[str, Any], payload: dict[str, Any]) -> dict[str, Any]:
    corpus_needed = float(payload.get("target_amount", 0))
    timeline = max(1, int(payload.get("timeline_years", 1)))
    current_savings = float(payload.get("current_savings", 0))
    annual_return = 0.10
    months = timeline * 12

    gap = max(0.0, corpus_needed - current_savings)
    monthly_rate = annual_return / 12
    if monthly_rate <= 0:
        monthly_sip = gap / months if months else gap
    else:
        monthly_sip = gap * monthly_rate / (((1 + monthly_rate) ** months) - 1) if months else gap

    return {
        "corpus_needed": corpus_needed,
        "monthly_sip": round(monthly_sip, 2),
        "recommended_instruments": list(raw.get("recommended_allocation", {}).keys()),
        "feasibility_score": 75,
        "ai_commentary": raw.get("ai_commentary", ""),
    }


def _for_frontend_couples(raw: dict[str, Any], payload: dict[str, Any]) -> dict[str, Any]:
    partner_a_income = float(payload.get("partner_a", {}).get("monthly_income", 0))
    partner_b_income = float(payload.get("partner_b", {}).get("monthly_income", 0))
    partner_a_expenses = float(payload.get("partner_a", {}).get("monthly_expenses", 0))
    partner_b_expenses = float(payload.get("partner_b", {}).get("monthly_expenses", 0))
    combined_income = partner_a_income + partner_b_income
    combined_expenses = partner_a_expenses + partner_b_expenses
    savings_rate = round(((combined_income - combined_expenses) / combined_income * 100), 2) if combined_income else 0

    goals_feasibility = []
    for item in raw.get("goal_plan", []):
        goals_feasibility.append(
            {
                "goal_name": item.get("goal_name", "Goal"),
                "target_amount": item.get("target_amount", 0),
                "sip_needed": item.get("monthly_sip_needed", 0),
                "feasibility": "High" if item.get("years_to_goal", 0) >= 10 else "Medium",
            }
        )

    return {
        "combined_income": combined_income,
        "combined_expenses": combined_expenses,
        "savings_rate": savings_rate,
        "partner_a_fire_years": 18,
        "partner_b_fire_years": 18,
        "combined_fire_years": 15,
        "goals_feasibility": goals_feasibility,
        "sip_split": {
            "partner_a": raw.get("sip_split", {}).get("partner1", 0),
            "partner_b": raw.get("sip_split", {}).get("partner2", 0),
        },
        "ai_commentary": raw.get("ai_commentary", ""),
    }


@app.get("/health")
def health():
    return _ok({"status": "ok", "service": "AI Money Mentor Flask API"})


@app.get("/api/tools")
def list_tools():
    return _ok(
        {
            "tools": [
                {"name": t.name, "description": (t.description or "").strip()}
                for t in ALL_TOOLS
            ]
        }
    )


@app.post("/api/chat")
def chat():
    payload = request.get_json(silent=True) or {}
    session_id = str(payload.get("session_id") or "").strip() or str(uuid.uuid4())
    message = str(payload.get("message") or "").strip()

    if not message:
        return _error("message is required", 400, {"message": ["Message cannot be empty"]})

    if session_id not in _sessions:
        _sessions[session_id] = MoneyMentorChat()

    try:
        text = _sessions[session_id].chat(message)
        return _ok(
            {
                "session_id": session_id,
                "message": {
                    "id": str(uuid.uuid4()),
                    "role": "assistant",
                    "content": text,
                    "timestamp": datetime.utcnow().isoformat() + "Z",
                },
            }
        )
    except Exception as exc:
        return _error(f"Chat failed: {exc}", 500)


@app.post("/api/reset/<session_id>")
def reset_session(session_id: str):
    if session_id in _sessions:
        _sessions[session_id].reset()
    return _ok({"message": f"Session {session_id} reset."})


@app.post("/api/fire-planner")
def api_fire_planner():
    payload = request.get_json(silent=True) or {}
    normalized = {
        "age": payload.get("age"),
        "monthly_income": payload.get("monthly_income"),
        "monthly_expenses": payload.get("monthly_expenses"),
        "existing_investments": payload.get("existing_investments", 0),
        "risk_profile": _risk_to_backend(payload.get("risk_profile")),
        "target_retirement_age": payload.get("target_retirement_age", 45),
        "goals": _to_goal_list(payload.get("goals")),
        "city": payload.get("city", "mumbai"),
    }

    try:
        FIREPlannerInput(**normalized)
        raw = _run_tool(fire_planner, normalized)
        return _ok(_for_frontend_fire(raw))
    except Exception as exc:
        return _error(f"fire-planner failed: {exc}", 400)


@app.post("/api/money-health-score")
def api_money_health_score():
    payload = request.get_json(silent=True) or {}
    normalized = {
        "monthly_income": payload.get("monthly_income"),
        "monthly_expenses": payload.get("monthly_expenses"),
        "annual_income": payload.get("annual_income"),
        "emergency_fund": payload.get("emergency_fund", payload.get("monthly_expenses", 0) * 2),
        "term_insurance_cover": payload.get("term_insurance_cover", 0),
        "health_insurance_cover": payload.get("health_insurance_cover", 0),
        "total_investments": payload.get("total_investments", 0),
        "equity_pct": payload.get("equity_percent", payload.get("equity_pct", 0)),
        "debt_pct": payload.get("debt_percent", payload.get("debt_pct", 0)),
        "gold_pct": payload.get("gold_percent", payload.get("gold_pct", 0)),
        "total_debt_emi": payload.get("total_debt_emi", 0),
        "age": payload.get("age", 30),
        "epf_balance": payload.get("epf_balance", 0),
        "nps_balance": payload.get("nps_balance", 0),
        "has_will": payload.get("has_will", False),
    }

    try:
        MoneyHealthInput(**normalized)
        raw = _run_tool(money_health_score, normalized)
        return _ok(_for_frontend_health(raw))
    except Exception as exc:
        return _error(f"money-health-score failed: {exc}", 400)


@app.post("/api/tax-wizard")
def api_tax_wizard():
    payload = request.get_json(silent=True) or {}
    normalized = {
        "gross_salary": payload.get("gross_salary"),
        "basic_salary": payload.get("basic_salary"),
        "city": payload.get("city", "mumbai"),
        "hra_received": payload.get("hra_received", 0),
        "rent_paid": payload.get("rent_paid", 0),
        "epf_employee": payload.get("epf_employee_contribution", payload.get("epf_employee", 0)),
        "section_80c_investments": payload.get("elss_ppf_other_80c", payload.get("section_80c_investments", 0)),
        "nps_80ccd1b": payload.get("nps_80ccd_1b", payload.get("nps_80ccd1b", 0)),
        "health_insurance_premium_self": payload.get("health_insurance_self", payload.get("health_insurance_premium_self", 0)),
        "health_insurance_premium_parents": payload.get("health_insurance_parents", payload.get("health_insurance_premium_parents", 0)),
        "parents_senior_citizen": payload.get("parents_senior_citizen", False),
        "home_loan_interest": payload.get("home_loan_interest_24b", payload.get("home_loan_interest", 0)),
        "home_loan_principal": payload.get("home_loan_principal", 0),
        "other_deductions": payload.get("other_deductions", 0),
        "risk_profile": _risk_to_backend(payload.get("risk_profile")),
    }

    try:
        TaxWizardInput(**normalized)
        raw = _run_tool(tax_wizard, normalized)
        return _ok(_for_frontend_tax(raw, normalized))
    except Exception as exc:
        return _error(f"tax-wizard failed: {exc}", 400)


@app.post("/api/mf-portfolio-xray")
def api_mf_xray():
    payload = request.get_json(silent=True) or {}

    funds = payload.get("funds") or payload.get("holdings") or []
    normalized_holdings = []
    for fund in funds:
        category = str(fund.get("category", "large_cap")).lower().replace(" ", "_")
        normalized_holdings.append(
            {
                "fund_name": fund.get("fund_name"),
                "amount_invested": fund.get("amount_invested"),
                "current_value": fund.get("current_value"),
                "investment_date": fund.get("investment_date"),
                "category": category,
                "expense_ratio": fund.get("expense_ratio", 0),
                "benchmark_return_1yr": fund.get("benchmark_1yr_return", fund.get("benchmark_return_1yr")),
            }
        )

    normalized = {
        "holdings": normalized_holdings,
        "risk_profile": _risk_to_backend(payload.get("risk_profile")),
        "investment_horizon_years": payload.get("investment_horizon_years", 10),
    }

    try:
        MFPortfolioInput(**normalized)
        raw = _run_tool(
            mf_portfolio_xray,
            {
                "holdings_json": json.dumps(normalized_holdings),
                "risk_profile": normalized["risk_profile"],
                "investment_horizon_years": normalized["investment_horizon_years"],
            },
        )
        return _ok(_for_frontend_mf(raw))
    except Exception as exc:
        return _error(f"mf-portfolio-xray failed: {exc}", 400)


@app.post("/api/life-event-advisor")
def api_life_event_advisor():
    payload = request.get_json(silent=True) or {}
    event_map = {
        "higher education": "inheritance",
        "wedding": "marriage",
        "buying a home": "home_purchase",
        "having a child": "new_baby",
        "international trip": "bonus",
        "medical emergency fund": "job_loss",
        "parent's retirement": "inheritance",
        "starting a business": "bonus",
        "sabbatical / career break": "job_loss",
        "child's education": "new_baby",
    }
    event_raw = str(payload.get("event_type") or payload.get("event") or "bonus").strip().lower()
    event = event_map.get(event_raw, event_raw.replace(" ", "_"))

    normalized = {
        "event": event,
        "event_amount": payload.get("target_amount", payload.get("event_amount", 0)),
        "monthly_income": payload.get("monthly_income", payload.get("monthly_contribution", 0) * 3 or 100000),
        "monthly_expenses": payload.get("monthly_expenses", payload.get("monthly_contribution", 0) * 1.5 or 50000),
        "age": payload.get("age", 30),
        "existing_investments": payload.get("current_savings", payload.get("existing_investments", 0)),
        "existing_loans": payload.get("existing_loans", 0),
        "tax_bracket_pct": payload.get("tax_bracket_pct", 30.0),
        "risk_profile": _risk_to_backend(payload.get("risk_profile")),
        "goals": payload.get("goals", []),
    }

    try:
        LifeEventInput(**normalized)
        raw = _run_tool(life_event_advisor, normalized)
        return _ok(_for_frontend_life_event(raw, payload))
    except Exception as exc:
        return _error(f"life-event-advisor failed: {exc}", 400)


@app.post("/api/couples-planner")
def api_couples_planner():
    payload = request.get_json(silent=True) or {}
    partner_a = payload.get("partner_a") or {}
    partner_b = payload.get("partner_b") or {}

    normalized = {
        "partner1_income": partner_a.get("monthly_income"),
        "partner2_income": partner_b.get("monthly_income"),
        "partner1_age": partner_a.get("age"),
        "partner2_age": partner_b.get("age"),
        "combined_expenses": (partner_a.get("monthly_expenses", 0) + partner_b.get("monthly_expenses", 0)),
        "city": payload.get("city", "mumbai"),
        "partner1_epf": payload.get("partner1_epf", 0),
        "partner2_epf": payload.get("partner2_epf", 0),
        "partner1_nps": payload.get("partner1_nps", 0),
        "partner2_nps": payload.get("partner2_nps", 0),
        "partner1_investments": partner_a.get("existing_investments", 0),
        "partner2_investments": partner_b.get("existing_investments", 0),
        "combined_loans": payload.get("combined_loans", 0),
        "goals": _to_goal_list(payload.get("goals")),
        "risk_profile": _risk_to_backend(partner_a.get("risk_profile") or payload.get("risk_profile")),
    }

    try:
        CouplesInput(**normalized)
        raw = _run_tool(couples_planner, normalized)
        return _ok(_for_frontend_couples(raw, payload))
    except Exception as exc:
        return _error(f"couples-planner failed: {exc}", 400)


@app.errorhandler(Exception)
def handle_unexpected_error(exc: Exception):
    traceback.print_exc()
    return _error(f"Internal error: {exc}", 500)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "8000")), debug=True)
