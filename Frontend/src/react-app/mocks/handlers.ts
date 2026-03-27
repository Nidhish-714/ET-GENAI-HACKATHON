import { http, HttpResponse } from "msw";

const base = "*/api";

export const handlers = [
  http.post(`${base}/fire-planner`, async () =>
    HttpResponse.json({
      years_to_fire: 17,
      retirement_age: 45,
      corpus_needed: 62000000,
      monthly_sip_required: 72000,
      savings_rate: 38,
      emergency_fund_gap: 120000,
      goals_progress: [
        { goal_name: "Child's Education", target_amount: 2500000, sip_needed: 14500, feasibility: "High" },
        { goal_name: "Home Down Payment", target_amount: 3000000, sip_needed: 18500, feasibility: "Medium" },
      ],
      ai_commentary:
        "You're on a strong path to FIRE. Increase monthly savings by ₹12,000 and close your emergency fund gap in 5 months for improved resilience.",
    })
  ),

  http.post(`${base}/money-health-score`, async () =>
    HttpResponse.json({
      overall_score: 78,
      grade: "B",
      dimensions: [
        { name: "Savings Rate", score: 75, label: "Good" },
        { name: "Emergency Fund", score: 52, label: "Needs Work" },
        { name: "Insurance", score: 84, label: "Excellent" },
        { name: "Investments", score: 73, label: "Good" },
        { name: "Retirement", score: 69, label: "Good" },
        { name: "Estate Planning", score: 41, label: "Critical" },
      ],
      top_actions: [
        { priority: 1, title: "Build 6-month emergency fund", explanation: "Current buffer is 3.8 months. Direct ₹20,000/month into a liquid fund." },
        { priority: 2, title: "Draft a basic will", explanation: "Estate planning score is low. A simple registered will closes a key gap." },
        { priority: 3, title: "Increase retirement allocation", explanation: "Raise NPS + EPF contribution by 5% of income to improve retirement adequacy." },
      ],
      score_history: [
        { date: "2025-10", score: 64 },
        { date: "2025-12", score: 70 },
        { date: "2026-02", score: 75 },
        { date: "2026-03", score: 78 },
      ],
      ai_commentary:
        "Your score moved up steadily over the last 6 months. Priority should be emergency reserves and estate planning while keeping insurance cover adequate.",
    })
  ),

  http.post(`${base}/tax-wizard`, async () =>
    HttpResponse.json({
      old_regime: {
        gross_income: 1800000,
        total_deductions: 402000,
        taxable_income: 1398000,
        tax: 196850,
        cess: 7874,
        net_tax_payable: 204724,
        slab_breakdown: [
          { slab: "0 - 2.5L (0%)", taxable_amount: 250000, tax: 0 },
          { slab: "2.5L - 5L (5%)", taxable_amount: 250000, tax: 12500 },
          { slab: "5L - 10L (20%)", taxable_amount: 500000, tax: 100000 },
          { slab: "10L+ (30%)", taxable_amount: 398000, tax: 119400 },
        ],
      },
      new_regime: {
        gross_income: 1800000,
        total_deductions: 75000,
        taxable_income: 1725000,
        tax: 173500,
        cess: 6940,
        net_tax_payable: 180440,
        slab_breakdown: [
          { slab: "0 - 3L (0%)", taxable_amount: 300000, tax: 0 },
          { slab: "3L - 6L (5%)", taxable_amount: 300000, tax: 15000 },
          { slab: "6L - 9L (10%)", taxable_amount: 300000, tax: 30000 },
          { slab: "9L - 12L (15%)", taxable_amount: 300000, tax: 45000 },
          { slab: "12L - 15L (20%)", taxable_amount: 300000, tax: 60000 },
          { slab: "15L+ (30%)", taxable_amount: 225000, tax: 67500 },
        ],
      },
      recommended_regime: "new",
      savings_amount: 24284,
      effective_tax_rate: 10.0,
      bracket_avg_rate: 12.6,
      missed_deductions: [
        {
          section: "80C",
          description: "Additional ELSS/PPF capacity available",
          used: 138400,
          max_limit: 150000,
          potential_tax_saving: 3480,
        },
      ],
      ai_commentary:
        "New regime is currently better by ₹24,284. If you can fully utilise 80C and 80D, the gap narrows significantly; review annually before filing.",
    })
  ),

  http.post(`${base}/mf-portfolio-xray`, async () =>
    HttpResponse.json({
      total_invested: 650000,
      current_value: 858000,
      absolute_gain: 208000,
      absolute_gain_percent: 32,
      portfolio_xirr: 14.2,
      expense_drag_per_year: 8740,
      allocation: { "Large Cap": 44, "Flexi Cap": 36, Debt: 20 },
      fund_analysis: [
        {
          fund_name: "HDFC Top 100 Fund",
          invested: 400000,
          current_value: 520000,
          gain_percent: 30,
          xirr: 13.6,
          expense_ratio: 1.1,
          benchmark_1yr_return: 12.1,
          alpha: 1.5,
          recommendation: "HOLD",
        },
        {
          fund_name: "Parag Parikh Flexi Cap",
          invested: 250000,
          current_value: 338000,
          gain_percent: 35.2,
          xirr: 15.1,
          expense_ratio: 0.8,
          benchmark_1yr_return: 12.5,
          alpha: 2.6,
          recommendation: "ADD MORE",
        },
      ],
      overlap_warning: ["Large cap overlap > 35% across top holdings. Consider adding diversified index/debt exposure."],
      rebalancing_plan: [
        { asset_class: "Debt", current_percent: 20, target_percent: 25, action: "BUY", amount: 42000 },
        { asset_class: "Large Cap", current_percent: 44, target_percent: 38, action: "SELL", amount: 51000 },
      ],
      ai_commentary:
        "Portfolio quality is strong with positive alpha. Reduce concentration in large caps and increase debt allocation to match your moderate risk profile.",
    })
  ),

  http.post(`${base}/life-event-advisor`, async () =>
    HttpResponse.json({
      corpus_needed: 11000000,
      monthly_sip: 52000,
      recommended_instruments: ["Index Funds", "PPF", "Short-term Debt Fund"],
      feasibility_score: 74,
      ai_commentary:
        "Your home goal is achievable in 7 years with a balanced strategy. Increase SIP by 10% each year to offset inflation risk.",
    })
  ),

  http.post(`${base}/couples-planner`, async () =>
    HttpResponse.json({
      combined_income: 223000,
      combined_expenses: 101000,
      savings_rate: 54.7,
      partner_a_fire_years: 16,
      partner_b_fire_years: 18,
      combined_fire_years: 14,
      goals_feasibility: [
        { goal_name: "Child's Education", target_amount: 3500000, sip_needed: 19200, feasibility: "High" },
        { goal_name: "Vacation Home", target_amount: 5000000, sip_needed: 28700, feasibility: "Medium" },
      ],
      sip_split: { partner_a: 28000, partner_b: 20000 },
      ai_commentary:
        "Combined planning improves your timeline by 2-4 years. Keep a joint goal account while retaining personal emergency reserves.",
    })
  ),

  http.post(`${base}/chat`, async ({ request }) => {
    const body = (await request.json()) as { session_id: string; message: string };
    const content = body.message.toLowerCase().includes("fire")
      ? "Based on your profile, target a 40% savings rate and increase SIP annually by 10%."
      : "I can help with taxes, portfolio analysis, insurance, and retirement planning.";

    return HttpResponse.json({
      session_id: body.session_id,
      message: {
        id: crypto.randomUUID(),
        role: "assistant",
        content,
        timestamp: new Date().toISOString(),
      },
    });
  }),
];
