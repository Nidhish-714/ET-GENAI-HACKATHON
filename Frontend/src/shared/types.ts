export type RiskProfile = "Conservative" | "Moderate" | "Aggressive";

export type ToolStatus = "Ready" | "Needs Attention" | "Updated";

export interface ToolUsageMeta {
	toolKey: string;
	lastUsedAt?: string;
	status: ToolStatus;
}

export interface GoalInput {
	name: string;
	target_amount: number;
	years_from_now: number;
}

export interface FirePlannerInput {
	full_name?: string;
	age: number;
	city: string;
	monthly_income: number;
	monthly_expenses: number;
	risk_profile: RiskProfile;
	existing_investments: number;
	target_retirement_age: number;
	emergency_fund: number;
	goals: GoalInput[];
}

export interface FireGoalResult {
	goal_name: string;
	target_amount: number;
	sip_needed: number;
	feasibility: "High" | "Medium" | "Low";
}

export interface FirePlannerResponse {
	years_to_fire: number;
	retirement_age: number;
	corpus_needed: number;
	monthly_sip_required: number;
	savings_rate: number;
	emergency_fund_gap: number;
	goals_progress: FireGoalResult[];
	ai_commentary: string;
}

export interface MoneyHealthScoreInput {
	annual_income: number;
	monthly_income: number;
	monthly_expenses: number;
	total_debt_emi: number;
	term_insurance_cover: number;
	health_insurance_cover: number;
	has_will: boolean;
	total_investments: number;
	equity_percent: number;
	debt_percent: number;
	gold_percent: number;
	epf_balance: number;
	nps_balance: number;
	age: number;
}

export interface HealthDimensionScore {
	name:
		| "Savings Rate"
		| "Emergency Fund"
		| "Insurance"
		| "Investments"
		| "Retirement"
		| "Estate Planning";
	score: number;
	label: "Excellent" | "Good" | "Needs Work" | "Critical";
}

export interface PriorityAction {
	priority: 1 | 2 | 3;
	title: string;
	explanation: string;
}

export interface ScoreHistoryPoint {
	date: string;
	score: number;
}

export interface MoneyHealthScoreResponse {
	overall_score: number;
	grade: "A+" | "A" | "B" | "C" | "D" | "F";
	dimensions: HealthDimensionScore[];
	top_actions: PriorityAction[];
	score_history: ScoreHistoryPoint[];
	ai_commentary: string;
}

export interface TaxWizardInput {
	gross_salary: number;
	basic_salary: number;
	hra_received: number;
	rent_paid: number;
	city_type: "metro" | "non-metro";
	epf_employee_contribution: number;
	elss_ppf_other_80c: number;
	life_insurance_premium: number;
	nps_80ccd_1b: number;
	health_insurance_self: number;
	health_insurance_parents: number;
	parents_senior_citizen: boolean;
	home_loan_interest_24b: number;
	other_deductions: number;
}

export interface TaxSlabItem {
	slab: string;
	taxable_amount: number;
	tax: number;
}

export interface RegimeBreakdown {
	gross_income: number;
	total_deductions: number;
	taxable_income: number;
	tax: number;
	cess: number;
	net_tax_payable: number;
	slab_breakdown: TaxSlabItem[];
}

export interface MissedDeduction {
	section: string;
	description: string;
	used: number;
	max_limit: number;
	potential_tax_saving: number;
}

export interface TaxWizardResponse {
	old_regime: RegimeBreakdown;
	new_regime: RegimeBreakdown;
	recommended_regime: "old" | "new";
	savings_amount: number;
	effective_tax_rate: number;
	bracket_avg_rate: number;
	missed_deductions: MissedDeduction[];
	ai_commentary: string;
}

export interface MFFundInput {
	fund_name: string;
	amount_invested: number;
	current_value: number;
	investment_date: string;
	category:
		| "Large Cap"
		| "Mid Cap"
		| "Small Cap"
		| "Flexi Cap"
		| "Index"
		| "ELSS"
		| "Debt"
		| "Liquid"
		| "International"
		| "Gold";
	expense_ratio: number;
	benchmark_1yr_return: number;
}

export interface MFXrayInput {
	funds: MFFundInput[];
	risk_profile: RiskProfile;
	investment_horizon_years: number;
}

export interface MFFundResult {
	fund_name: string;
	invested: number;
	current_value: number;
	gain_percent: number;
	xirr: number;
	expense_ratio: number;
	benchmark_1yr_return: number;
	alpha: number;
	recommendation: "HOLD" | "REVIEW" | "REDEEM" | "ADD MORE";
}

export interface RebalancingPlanItem {
	asset_class: string;
	current_percent: number;
	target_percent: number;
	action: "BUY" | "SELL";
	amount: number;
}

export interface MFXrayResponse {
	total_invested: number;
	current_value: number;
	absolute_gain: number;
	absolute_gain_percent: number;
	portfolio_xirr: number;
	expense_drag_per_year: number;
	allocation: Record<string, number>;
	fund_analysis: MFFundResult[];
	overlap_warning: string[];
	rebalancing_plan: RebalancingPlanItem[];
	ai_commentary: string;
}

export interface LifeEventAdvisorInput {
	event_type: string;
	timeline_years: number;
	target_amount: number;
	current_savings: number;
	monthly_contribution: number;
	risk_profile: RiskProfile;
	age: number;
}

export interface LifeEventAdvisorResponse {
	corpus_needed: number;
	monthly_sip: number;
	recommended_instruments: string[];
	feasibility_score: number;
	ai_commentary: string;
}

export interface PartnerProfileInput {
	name: string;
	age: number;
	monthly_income: number;
	monthly_expenses: number;
	existing_investments: number;
	risk_profile: RiskProfile;
}

export interface CouplesPlannerInput {
	partner_a: PartnerProfileInput;
	partner_b: PartnerProfileInput;
	goals: GoalInput[];
	finance_manager: "joint" | "partner_a" | "partner_b";
	investment_style: "combined" | "separate";
}

export interface CouplesPlannerResponse {
	combined_income: number;
	combined_expenses: number;
	savings_rate: number;
	partner_a_fire_years: number;
	partner_b_fire_years: number;
	combined_fire_years: number;
	goals_feasibility: FireGoalResult[];
	sip_split: { partner_a: number; partner_b: number };
	ai_commentary: string;
}

export interface ChatMessage {
	id: string;
	role: "user" | "assistant" | "tool";
	content: string;
	timestamp: string;
	tool_name?: string;
	tool_inputs?: Record<string, unknown>;
	tool_link?: string;
}

export interface ChatRequest {
	session_id: string;
	message: string;
}

export interface ChatResponse {
	session_id: string;
	message: ChatMessage;
}
