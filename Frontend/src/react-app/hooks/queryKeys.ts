import type {
  CouplesPlannerInput,
  FirePlannerInput,
  LifeEventAdvisorInput,
  MFXrayInput,
  MoneyHealthScoreInput,
  TaxWizardInput,
} from "@/shared/types";

const stable = (value: unknown) => JSON.stringify(value);

export const queryKeys = {
  firePlanner: (input: FirePlannerInput) => ["fire-planner", stable(input)] as const,
  healthScore: (input: MoneyHealthScoreInput) => ["health-score", stable(input)] as const,
  taxWizard: (input: TaxWizardInput) => ["tax-wizard", stable(input)] as const,
  mfXray: (input: MFXrayInput) => ["mf-xray", stable(input)] as const,
  lifeEvents: (input: LifeEventAdvisorInput) => ["life-events", stable(input)] as const,
  couplesPlanner: (input: CouplesPlannerInput) => ["couples-planner", stable(input)] as const,
};
