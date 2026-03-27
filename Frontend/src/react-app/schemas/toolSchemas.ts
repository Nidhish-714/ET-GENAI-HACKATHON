import { z } from "zod";

const rupeeField = (label: string) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`);

export const goalSchema = z.object({
  name: z.string().min(1, "Goal name is required").max(80, "Goal name is too long"),
  target_amount: rupeeField("Target amount").gt(0, "Target amount must be positive"),
  years_from_now: z.coerce.number().int().min(1, "Years from now must be at least 1").max(60, "Years from now must be 60 or less"),
});

export const firePlannerSchema = z
  .object({
    full_name: z.string().max(80).optional().or(z.literal("")),
    age: z.coerce.number().int().min(18, "Age must be at least 18").max(70, "Age must be 70 or less"),
    city: z.string().min(1, "City is required"),
    monthly_income: rupeeField("Monthly income").gt(0, "Monthly income must be positive"),
    monthly_expenses: rupeeField("Monthly expenses").gt(0, "Monthly expenses must be positive"),
    risk_profile: z.enum(["Conservative", "Moderate", "Aggressive"]),
    existing_investments: rupeeField("Existing investments"),
    target_retirement_age: z.coerce.number().int().min(35).max(65),
    emergency_fund: rupeeField("Emergency fund"),
    goals: z.array(goalSchema).min(0).max(6, "Maximum 6 goals allowed"),
  })
  .superRefine((data, ctx) => {
    if (data.monthly_expenses >= data.monthly_income) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["monthly_expenses"],
        message: "Monthly expenses must be less than monthly income",
      });
    }
    if (data.target_retirement_age <= data.age) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["target_retirement_age"],
        message: "Target retirement age must be greater than current age",
      });
    }
  });

export const moneyHealthScoreSchema = z
  .object({
    annual_income: rupeeField("Annual income").gt(0, "Annual income must be positive"),
    monthly_income: rupeeField("Monthly income").gt(0, "Monthly income must be positive"),
    monthly_expenses: rupeeField("Monthly expenses").gt(0, "Monthly expenses must be positive"),
    total_debt_emi: rupeeField("Total debt EMI"),
    term_insurance_cover: rupeeField("Term insurance cover"),
    health_insurance_cover: rupeeField("Health insurance cover"),
    has_will: z.boolean(),
    total_investments: rupeeField("Total investments"),
    equity_percent: z.coerce.number().min(0).max(100),
    debt_percent: z.coerce.number().min(0).max(100),
    gold_percent: z.coerce.number().min(0).max(100),
    epf_balance: rupeeField("EPF balance"),
    nps_balance: rupeeField("NPS balance"),
    age: z.coerce.number().int().min(18).max(70),
  })
  .superRefine((data, ctx) => {
    const total = data.equity_percent + data.debt_percent + data.gold_percent;
    if (Math.round(total) !== 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["gold_percent"],
        message: "Equity, debt and gold allocation must total 100%",
      });
    }
  });

export const taxWizardSchema = z
  .object({
    gross_salary: rupeeField("Gross salary").gt(0, "Gross salary must be positive"),
    basic_salary: rupeeField("Basic salary").gt(0, "Basic salary must be positive"),
    hra_received: rupeeField("HRA received"),
    rent_paid: rupeeField("Rent paid"),
    city_type: z.enum(["metro", "non-metro"]),
    epf_employee_contribution: rupeeField("EPF contribution"),
    elss_ppf_other_80c: rupeeField("80C investments"),
    life_insurance_premium: rupeeField("Life insurance premium"),
    nps_80ccd_1b: rupeeField("NPS 80CCD(1B)").max(50000, "NPS 80CCD(1B) cannot exceed ₹50,000"),
    health_insurance_self: rupeeField("Health insurance self"),
    health_insurance_parents: rupeeField("Health insurance parents"),
    parents_senior_citizen: z.boolean(),
    home_loan_interest_24b: rupeeField("Home loan interest").max(200000, "Section 24(b) cannot exceed ₹2,00,000"),
    other_deductions: rupeeField("Other deductions"),
  })
  .superRefine((data, ctx) => {
    if (data.basic_salary > data.gross_salary) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["basic_salary"],
        message: "Basic salary cannot exceed gross salary",
      });
    }
    if (data.hra_received > data.gross_salary) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hra_received"],
        message: "HRA cannot exceed gross salary",
      });
    }
    const total80c = data.epf_employee_contribution + data.elss_ppf_other_80c + data.life_insurance_premium;
    if (total80c > 150000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["elss_ppf_other_80c"],
        message: "Total Section 80C cannot exceed ₹1,50,000",
      });
    }
  });

export const mfFundSchema = z.object({
  fund_name: z.string().min(1, "Fund name is required"),
  amount_invested: rupeeField("Amount invested").gt(0, "Amount invested must be positive"),
  current_value: rupeeField("Current value").gt(0, "Current value must be positive"),
  investment_date: z.string().min(1, "Investment date is required"),
  category: z.enum([
    "Large Cap",
    "Mid Cap",
    "Small Cap",
    "Flexi Cap",
    "Index",
    "ELSS",
    "Debt",
    "Liquid",
    "International",
    "Gold",
  ]),
  expense_ratio: z.coerce.number().min(0).max(3),
  benchmark_1yr_return: z.coerce.number().min(-50).max(100),
});

export const mfXraySchema = z.object({
  funds: z.array(mfFundSchema).min(1, "At least one fund is required").max(15, "Maximum 15 funds allowed"),
  risk_profile: z.enum(["Conservative", "Moderate", "Aggressive"]),
  investment_horizon_years: z.coerce.number().int().min(1).max(30),
});

export const lifeEventAdvisorSchema = z.object({
  event_type: z.string().min(1, "Please select an event"),
  timeline_years: z.coerce.number().int().min(1).max(40),
  target_amount: rupeeField("Target amount").gt(0, "Target amount must be positive"),
  current_savings: rupeeField("Current savings"),
  monthly_contribution: rupeeField("Monthly contribution"),
  risk_profile: z.enum(["Conservative", "Moderate", "Aggressive"]),
  age: z.coerce.number().int().min(18).max(70),
});

export const partnerProfileSchema = z.object({
  name: z.string().min(1, "Name is required"),
  age: z.coerce.number().int().min(18).max(70),
  monthly_income: rupeeField("Monthly income").gt(0),
  monthly_expenses: rupeeField("Monthly expenses").gt(0),
  existing_investments: rupeeField("Existing investments"),
  risk_profile: z.enum(["Conservative", "Moderate", "Aggressive"]),
});

export const couplesPlannerSchema = z.object({
  partner_a: partnerProfileSchema,
  partner_b: partnerProfileSchema,
  goals: z.array(goalSchema).min(0).max(6),
  finance_manager: z.enum(["joint", "partner_a", "partner_b"]),
  investment_style: z.enum(["combined", "separate"]),
});

export const chatSchema = z.object({
  session_id: z.string().min(1),
  message: z.string().min(1, "Message cannot be empty").max(2000),
});

export type FirePlannerFormValues = z.infer<typeof firePlannerSchema>;
export type MoneyHealthScoreFormValues = z.infer<typeof moneyHealthScoreSchema>;
export type TaxWizardFormValues = z.infer<typeof taxWizardSchema>;
export type MFXrayFormValues = z.infer<typeof mfXraySchema>;
export type LifeEventAdvisorFormValues = z.infer<typeof lifeEventAdvisorSchema>;
export type CouplesPlannerFormValues = z.infer<typeof couplesPlannerSchema>;

export function getTaxSchemaWarnings(values: TaxWizardFormValues): string[] {
  const expectedEpf = Math.round(values.basic_salary * 0.12);
  const warnings: string[] = [];
  if (Math.abs(values.epf_employee_contribution - expectedEpf) > 1) {
    warnings.push(`EPF is typically 12% of basic salary (₹${expectedEpf.toLocaleString("en-IN")}).`);
  }
  return warnings;
}
