import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Download, Share2, Sparkles } from "lucide-react";
import MultiStepForm from "@/react-app/components/shared/MultiStepForm";
import RupeeInput from "@/react-app/components/shared/RupeeInput";
import AICommentaryBox from "@/react-app/components/shared/AICommentaryBox";
import ToolResultCard from "@/react-app/components/shared/ToolResultCard";
import { Button } from "@/react-app/components/ui/button";
import { Input } from "@/react-app/components/ui/input";
import { Slider } from "@/react-app/components/ui/slider";
import { useFirePlanner } from "@/react-app/hooks/useFirePlanner";
import { firePlannerSchema, type FirePlannerFormValues } from "@/react-app/schemas/toolSchemas";
import { formatCrore, formatPercent, formatRupee } from "@/react-app/utils/format";

const cityOptions = ["Mumbai", "Delhi", "Bengaluru", "Pune", "Chennai", "Hyderabad", "Kolkata", "Other"];

const stepDefs = [
  { title: "Personal Profile", description: "Income, expenses and risk", icon: <Sparkles className="h-4 w-4" /> },
  { title: "Investments", description: "Current corpus and retirement", icon: <Sparkles className="h-4 w-4" /> },
  { title: "Goals", description: "Target future goals", icon: <Sparkles className="h-4 w-4" /> },
  { title: "Review", description: "Submit for FIRE plan", icon: <Sparkles className="h-4 w-4" /> },
];

export default function FirePlanner() {
  const [step, setStep] = useState(0);
  const [goals, setGoals] = useState([
    { name: "Child's Education", target_amount: 2500000, years_from_now: 10 },
    { name: "Home Down Payment", target_amount: 3000000, years_from_now: 7 },
  ]);

  const mutation = useFirePlanner();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FirePlannerFormValues>({
    resolver: zodResolver(firePlannerSchema),
    defaultValues: {
      full_name: "",
      age: 28,
      city: "Bengaluru",
      monthly_income: 150000,
      monthly_expenses: 70000,
      risk_profile: "Moderate",
      existing_investments: 1500000,
      target_retirement_age: 50,
      emergency_fund: 300000,
      goals,
    },
  });

  const monthlyIncome = watch("monthly_income");
  const monthlyExpenses = watch("monthly_expenses");
  const savingsPerMonth = Math.max(0, monthlyIncome - monthlyExpenses);

  const result = mutation.data;

  const addGoal = () => {
    if (goals.length >= 6) return;
    const next = [...goals, { name: "", target_amount: 0, years_from_now: 5 }];
    setGoals(next);
    setValue("goals", next);
  };

  const removeGoal = (index: number) => {
    const next = goals.filter((_, i) => i !== index);
    setGoals(next);
    setValue("goals", next);
  };

  const onSubmit = handleSubmit((values) => {
    mutation.mutate({ ...values, goals });
  });

  const summary = useMemo(() => watch(), [watch]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">FIRE Planner</h1>

      <MultiStepForm
        steps={stepDefs}
        currentStep={step}
        onNext={() => setStep((s) => Math.min(3, s + 1))}
        onBack={() => setStep((s) => Math.max(0, s - 1))}
        onSubmit={onSubmit}
        isLoading={mutation.isPending}
      >
        {step === 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm">
              Full Name (optional)
              <Input {...register("full_name")} />
            </label>
            <label className="space-y-1 text-sm">
              Age
              <Input type="number" min={18} max={70} {...register("age", { valueAsNumber: true })} />
            </label>
            <label className="space-y-1 text-sm">
              City
              <select className="h-10 w-full rounded-md border bg-background px-3" {...register("city")}>
                {cityOptions.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            </label>
            <RupeeInput value={monthlyIncome} onChange={(n) => setValue("monthly_income", n)} label="Monthly Income" error={errors.monthly_income?.message} />
            <RupeeInput value={monthlyExpenses} onChange={(n) => setValue("monthly_expenses", n)} label="Monthly Expenses" error={errors.monthly_expenses?.message} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Risk Profile</p>
              <div className="flex gap-2">
                {(["Conservative", "Moderate", "Aggressive"] as const).map((risk) => (
                  <button
                    key={risk}
                    type="button"
                    onClick={() => setValue("risk_profile", risk)}
                    className={`rounded-md border px-3 py-2 text-sm ${watch("risk_profile") === risk ? "border-emerald bg-emerald/10" : ""}`}
                  >
                    {risk}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="grid gap-4 md:grid-cols-2">
            <RupeeInput value={watch("existing_investments")} onChange={(n) => setValue("existing_investments", n)} label="Existing Investments" />
            <RupeeInput value={watch("emergency_fund")} onChange={(n) => setValue("emergency_fund", n)} label="Emergency Fund" />
            <div className="space-y-3 md:col-span-2">
              <p className="text-sm font-medium">Target Retirement Age: {watch("target_retirement_age")}</p>
              <Slider min={35} max={65} value={[watch("target_retirement_age")]} onValueChange={(value) => setValue("target_retirement_age", value[0])} />
            </div>
            <p className="rounded-lg bg-emerald/10 p-3 text-sm md:col-span-2">At this savings rate, you save {formatRupee(savingsPerMonth)}/month.</p>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            {goals.map((goal, index) => (
              <div key={index} className="grid gap-3 rounded-lg border p-3 md:grid-cols-4">
                <Input
                  value={goal.name}
                  onChange={(event) => {
                    const next = [...goals];
                    next[index].name = event.target.value;
                    setGoals(next);
                    setValue("goals", next);
                  }}
                  placeholder="Goal Name"
                />
                <RupeeInput
                  value={goal.target_amount}
                  onChange={(n) => {
                    const next = [...goals];
                    next[index].target_amount = n;
                    setGoals(next);
                    setValue("goals", next);
                  }}
                  label="Target Amount"
                />
                <Input
                  type="number"
                  value={goal.years_from_now}
                  onChange={(event) => {
                    const next = [...goals];
                    next[index].years_from_now = Number(event.target.value);
                    setGoals(next);
                    setValue("goals", next);
                  }}
                  placeholder="Years"
                />
                <Button type="button" variant="outline" onClick={() => removeGoal(index)}>
                  Remove
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" onClick={addGoal} disabled={goals.length >= 6}>
              + Add Goal
            </Button>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-3 text-sm">
            <div className="rounded-lg border p-3">
              <p className="font-semibold">Personal</p>
              <p>Age: {summary.age}</p>
              <p>City: {summary.city}</p>
              <button type="button" className="text-emerald" onClick={() => setStep(0)}>Edit</button>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-semibold">Investments & Retirement</p>
              <p>Existing Investments: {formatRupee(summary.existing_investments || 0)}</p>
              <p>Retirement Age: {summary.target_retirement_age}</p>
              <button type="button" className="text-emerald" onClick={() => setStep(1)}>Edit</button>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-semibold">Goals</p>
              <p>{goals.length} goals added</p>
              <button type="button" className="text-emerald" onClick={() => setStep(2)}>Edit</button>
            </div>
          </div>
        ) : null}
      </MultiStepForm>

      {result ? (
        <ToolResultCard
          title="FIRE Plan Results"
          subtitle="Based on your current profile and goals"
          badge="Calculated"
          actions={[
            { label: "Recalculate", onClick: () => mutation.reset() },
            { label: "Download PDF", onClick: () => window.print() },
            { label: "Share Results", onClick: () => navigator.clipboard.writeText(window.location.href), variant: "outline" },
            { label: "Ask Mentor about this", onClick: () => (window.location.href = "/chat?prompt=Explain my FIRE plan") },
          ]}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Retirement Outlook</p>
              <p className="text-2xl font-bold">You can retire in {result.years_to_fire} years at age {result.retirement_age}</p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Corpus Needed</p>
              <p className="text-2xl font-bold">{formatRupee(result.corpus_needed)}</p>
              <p className="text-sm text-muted-foreground">= {formatCrore(result.corpus_needed)}</p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Monthly SIP Required</p>
              <p className="text-2xl font-bold">{formatRupee(result.monthly_sip_required)}</p>
              <a className="text-sm text-emerald" href="#">Start SIP →</a>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Savings Rate</p>
              <div className="mt-2 h-2 rounded-full bg-muted">
                <div
                  className={`h-2 rounded-full ${result.savings_rate < 20 ? "bg-red-500" : result.savings_rate < 40 ? "bg-amber-500" : "bg-emerald"}`}
                  style={{ width: `${Math.min(100, result.savings_rate)}%` }}
                />
              </div>
              <p className="mt-2 text-sm">{formatPercent(result.savings_rate)}</p>
            </div>
          </div>

          {result.emergency_fund_gap > 0 ? (
            <div className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
              Emergency fund gap: {formatRupee(result.emergency_fund_gap)}. Increase liquid savings over next 6 months.
            </div>
          ) : null}

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="py-2">Goal</th>
                  <th>Target</th>
                  <th>SIP Needed</th>
                  <th>Feasibility</th>
                </tr>
              </thead>
              <tbody>
                {result.goals_progress.map((goal) => (
                  <tr key={goal.goal_name} className="border-b">
                    <td className="py-2">{goal.goal_name}</td>
                    <td>{formatRupee(goal.target_amount)}</td>
                    <td>{formatRupee(goal.sip_needed)}</td>
                    <td>{goal.feasibility}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <AICommentaryBox commentary={result.ai_commentary} isLoading={mutation.isPending} />
          </div>
        </ToolResultCard>
      ) : null}

      {errors.root ? <p className="text-sm text-red-500">{errors.root.message}</p> : null}
      <div className="text-xs text-muted-foreground">Validation includes age, positive income, expenses below income, retirement age after current age, and goals max 6.</div>
      <div className="hidden">
        <Download />
        <Share2 />
      </div>
    </div>
  );
}
