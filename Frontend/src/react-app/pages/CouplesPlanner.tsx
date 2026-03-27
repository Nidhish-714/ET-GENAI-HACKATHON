import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import MultiStepForm from "@/react-app/components/shared/MultiStepForm";
import RupeeInput from "@/react-app/components/shared/RupeeInput";
import ToolResultCard from "@/react-app/components/shared/ToolResultCard";
import AICommentaryBox from "@/react-app/components/shared/AICommentaryBox";
import { Input } from "@/react-app/components/ui/input";
import { Button } from "@/react-app/components/ui/button";
import { useCouplesPlanner } from "@/react-app/hooks/useCouplesPlanner";
import { couplesPlannerSchema, type CouplesPlannerFormValues } from "@/react-app/schemas/toolSchemas";
import { formatPercent, formatRupee } from "@/react-app/utils/format";

export default function CouplesPlanner() {
  const [step, setStep] = useState(0);
  const [goals, setGoals] = useState([
    { name: "Child's Education", target_amount: 3500000, years_from_now: 12 },
    { name: "Vacation Home", target_amount: 5000000, years_from_now: 9 },
  ]);
  const mutation = useCouplesPlanner();

  const { watch, setValue, handleSubmit } = useForm<CouplesPlannerFormValues>({
    resolver: zodResolver(couplesPlannerSchema),
    defaultValues: {
      partner_a: {
        name: "Arjun",
        age: 31,
        monthly_income: 125000,
        monthly_expenses: 55000,
        existing_investments: 1800000,
        risk_profile: "Moderate",
      },
      partner_b: {
        name: "Priya",
        age: 29,
        monthly_income: 98000,
        monthly_expenses: 46000,
        existing_investments: 1200000,
        risk_profile: "Moderate",
      },
      goals,
      finance_manager: "joint",
      investment_style: "combined",
    },
  });

  const addGoal = () => {
    if (goals.length >= 6) return;
    const next = [...goals, { name: "", target_amount: 0, years_from_now: 5 }];
    setGoals(next);
    setValue("goals", next);
  };

  const onSubmit = handleSubmit((values) => mutation.mutate({ ...values, goals }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Couple's Planner</h1>
      <MultiStepForm
        steps={[
          { title: "Partner Profiles", description: "Income and expenses", icon: <span>1</span> },
          { title: "Shared Goals", description: "Goal planning and governance", icon: <span>2</span> },
          { title: "Review", description: "Submit for joint plan", icon: <span>3</span> },
        ]}
        currentStep={step}
        onNext={() => setStep((s) => Math.min(2, s + 1))}
        onBack={() => setStep((s) => Math.max(0, s - 1))}
        onSubmit={onSubmit}
        isLoading={mutation.isPending}
      >
        {step === 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {(["partner_a", "partner_b"] as const).map((key, idx) => (
              <div key={key} className="space-y-3 rounded-lg border p-4">
                <h3 className="font-semibold">Partner {idx === 0 ? "A" : "B"}</h3>
                <Input value={watch(`${key}.name`)} onChange={(e) => setValue(`${key}.name`, e.target.value)} placeholder="Name" />
                <Input type="number" value={watch(`${key}.age`)} onChange={(e) => setValue(`${key}.age`, Number(e.target.value))} placeholder="Age" />
                <RupeeInput label="Monthly Income" value={watch(`${key}.monthly_income`)} onChange={(n) => setValue(`${key}.monthly_income`, n)} />
                <RupeeInput label="Monthly Expenses" value={watch(`${key}.monthly_expenses`)} onChange={(n) => setValue(`${key}.monthly_expenses`, n)} />
                <RupeeInput label="Existing Investments" value={watch(`${key}.existing_investments`)} onChange={(n) => setValue(`${key}.existing_investments`, n)} />
                <div className="flex gap-2">
                  {(["Conservative", "Moderate", "Aggressive"] as const).map((risk) => (
                    <button
                      key={risk}
                      type="button"
                      className={`rounded-md border px-3 py-1 text-sm ${watch(`${key}.risk_profile`) === risk ? "border-emerald bg-emerald/10" : ""}`}
                      onClick={() => setValue(`${key}.risk_profile`, risk)}
                    >
                      {risk}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-3">
            {goals.map((goal, index) => (
              <div key={index} className="grid gap-3 rounded-lg border p-3 md:grid-cols-4">
                <Input value={goal.name} onChange={(e) => {
                  const next = [...goals];
                  next[index].name = e.target.value;
                  setGoals(next);
                  setValue("goals", next);
                }} placeholder="Goal Name" />
                <RupeeInput label="Target Amount" value={goal.target_amount} onChange={(n) => {
                  const next = [...goals];
                  next[index].target_amount = n;
                  setGoals(next);
                  setValue("goals", next);
                }} />
                <Input type="number" value={goal.years_from_now} onChange={(e) => {
                  const next = [...goals];
                  next[index].years_from_now = Number(e.target.value);
                  setGoals(next);
                  setValue("goals", next);
                }} placeholder="Years" />
                <Button type="button" variant="outline" onClick={() => {
                  const next = goals.filter((_, i) => i !== index);
                  setGoals(next);
                  setValue("goals", next);
                }}>Remove</Button>
              </div>
            ))}
            <Button type="button" variant="outline" onClick={addGoal} disabled={goals.length >= 6}>+ Add Goal</Button>

            <div className="grid gap-3 md:grid-cols-2">
              <label className="text-sm">Who manages finances?
                <select className="h-10 w-full rounded-md border bg-background px-3" value={watch("finance_manager")} onChange={(e) => setValue("finance_manager", e.target.value as "joint" | "partner_a" | "partner_b")}> 
                  <option value="joint">Joint</option>
                  <option value="partner_a">Partner A</option>
                  <option value="partner_b">Partner B</option>
                </select>
              </label>
              <label className="text-sm">Combined or separate investments?
                <select className="h-10 w-full rounded-md border bg-background px-3" value={watch("investment_style")} onChange={(e) => setValue("investment_style", e.target.value as "combined" | "separate")}> 
                  <option value="combined">Combined</option>
                  <option value="separate">Separate</option>
                </select>
              </label>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-2 text-sm">
            <p>Review partner profiles and shared goals.</p>
            <p>Goals count: {goals.length}</p>
            <p>Finance manager: {watch("finance_manager")}</p>
            <p>Investment style: {watch("investment_style")}</p>
          </div>
        ) : null}
      </MultiStepForm>

      {mutation.data ? (
        <ToolResultCard title="Couples Financial Plan" subtitle="Joint readiness and SIP split">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Combined Income</p><p className="font-semibold">{formatRupee(mutation.data.combined_income)}</p></div>
            <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Combined Expenses</p><p className="font-semibold">{formatRupee(mutation.data.combined_expenses)}</p></div>
            <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Savings Rate</p><p className="font-semibold">{formatPercent(mutation.data.savings_rate)}</p></div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border p-3 text-sm">Partner A FIRE: {mutation.data.partner_a_fire_years} years</div>
            <div className="rounded-lg border p-3 text-sm">Partner B FIRE: {mutation.data.partner_b_fire_years} years</div>
            <div className="rounded-lg border p-3 text-sm">Combined FIRE: {mutation.data.combined_fire_years} years</div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40"><tr><th className="p-2 text-left">Goal</th><th className="p-2">Target</th><th className="p-2">SIP Needed</th><th className="p-2">Feasibility</th></tr></thead>
              <tbody>
                {mutation.data.goals_feasibility.map((goal) => (
                  <tr key={goal.goal_name} className="border-t">
                    <td className="p-2">{goal.goal_name}</td>
                    <td className="p-2">{formatRupee(goal.target_amount)}</td>
                    <td className="p-2">{formatRupee(goal.sip_needed)}</td>
                    <td className="p-2">{goal.feasibility}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 rounded-lg border p-3 text-sm">
            Suggested SIP split: Partner A {formatRupee(mutation.data.sip_split.partner_a)} / Partner B {formatRupee(mutation.data.sip_split.partner_b)}
          </div>

          <div className="mt-4"><AICommentaryBox commentary={mutation.data.ai_commentary} isLoading={mutation.isPending} /></div>
        </ToolResultCard>
      ) : null}
    </div>
  );
}
