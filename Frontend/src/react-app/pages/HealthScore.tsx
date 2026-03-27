import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from "recharts";
import MultiStepForm from "@/react-app/components/shared/MultiStepForm";
import RupeeInput from "@/react-app/components/shared/RupeeInput";
import ScoreGauge from "@/react-app/components/shared/ScoreGauge";
import AICommentaryBox from "@/react-app/components/shared/AICommentaryBox";
import ToolResultCard from "@/react-app/components/shared/ToolResultCard";
import { Slider } from "@/react-app/components/ui/slider";
import { useMoneyHealthScore } from "@/react-app/hooks/useMoneyHealthScore";
import { moneyHealthScoreSchema, type MoneyHealthScoreFormValues } from "@/react-app/schemas/toolSchemas";
import { formatPercent, formatRupee, getDimensionColor } from "@/react-app/utils/format";

const steps = [
  { title: "Income & Expenses", description: "Cash flow baseline", icon: <span>1</span> },
  { title: "Protection", description: "Insurance and will", icon: <span>2</span> },
  { title: "Investments", description: "Allocation and balances", icon: <span>3</span> },
  { title: "Retirement", description: "Corpus projection", icon: <span>4</span> },
  { title: "Review", description: "Submit diagnostics", icon: <span>5</span> },
];

export default function HealthScore() {
  const [step, setStep] = useState(0);
  const mutation = useMoneyHealthScore();

  const { watch, setValue, register, handleSubmit } = useForm<MoneyHealthScoreFormValues>({
    resolver: zodResolver(moneyHealthScoreSchema),
    defaultValues: {
      annual_income: 1800000,
      monthly_income: 150000,
      monthly_expenses: 70000,
      total_debt_emi: 12000,
      term_insurance_cover: 15000000,
      health_insurance_cover: 1000000,
      has_will: false,
      total_investments: 2200000,
      equity_percent: 55,
      debt_percent: 30,
      gold_percent: 15,
      epf_balance: 420000,
      nps_balance: 190000,
      age: 30,
    },
  });

  const income = watch("monthly_income");
  const emi = watch("total_debt_emi");
  const annualIncome = watch("annual_income");
  const debtToIncome = income ? (emi / income) * 100 : 0;

  const equity = watch("equity_percent");
  const debt = watch("debt_percent");
  const gold = watch("gold_percent");

  const donutData = [
    { name: "Equity", value: equity, color: "#3b82f6" },
    { name: "Debt", value: debt, color: "#10b981" },
    { name: "Gold", value: gold, color: "#f59e0b" },
  ];

  const projectedCorpus = useMemo(() => {
    const years = Math.max(0, 60 - watch("age"));
    const principal = watch("epf_balance") + watch("nps_balance") + watch("total_investments");
    const growth = Math.pow(1 + 0.1, years);
    return principal * growth;
  }, [watch]);

  const onSubmit = handleSubmit((values) => mutation.mutate(values));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Money Health Score</h1>
      <MultiStepForm
        steps={steps}
        currentStep={step}
        onNext={() => setStep((s) => Math.min(4, s + 1))}
        onBack={() => setStep((s) => Math.max(0, s - 1))}
        onSubmit={onSubmit}
        isLoading={mutation.isPending}
      >
        {step === 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            <RupeeInput label="Annual Income" value={watch("annual_income")} onChange={(n) => setValue("annual_income", n)} />
            <RupeeInput label="Monthly Income" value={income} onChange={(n) => setValue("monthly_income", n)} />
            <RupeeInput label="Monthly Expenses" value={watch("monthly_expenses")} onChange={(n) => setValue("monthly_expenses", n)} />
            <RupeeInput label="Total Debt EMI" value={emi} onChange={(n) => setValue("total_debt_emi", n)} />
            <p className="rounded-lg bg-muted p-3 text-sm md:col-span-2">Debt-to-income ratio: {formatPercent(debtToIncome)}</p>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="grid gap-4 md:grid-cols-2">
            <RupeeInput label="Term Insurance Cover" value={watch("term_insurance_cover")} onChange={(n) => setValue("term_insurance_cover", n)} />
            <RupeeInput label="Health Insurance Cover" value={watch("health_insurance_cover")} onChange={(n) => setValue("health_insurance_cover", n)} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={watch("has_will")} onChange={(e) => setValue("has_will", e.target.checked)} /> Has Will
            </label>
            <p className="rounded-lg bg-emerald/10 p-3 text-sm md:col-span-2">Recommended term cover = 10–15× annual income = {formatRupee(annualIncome * 12)} to {formatRupee(annualIncome * 15)}.</p>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-4 md:grid-cols-2">
            <RupeeInput label="Total Investments" value={watch("total_investments")} onChange={(n) => setValue("total_investments", n)} />
            <RupeeInput label="EPF Balance" value={watch("epf_balance")} onChange={(n) => setValue("epf_balance", n)} />
            <RupeeInput label="NPS Balance" value={watch("nps_balance")} onChange={(n) => setValue("nps_balance", n)} />
            <div className="md:col-span-2 grid gap-3">
              <p className="text-sm">Equity %: {equity}</p>
              <Slider min={0} max={100} value={[equity]} onValueChange={(v) => {
                const eq = v[0];
                const remaining = 100 - eq;
                const debtVal = Math.min(debt, remaining);
                setValue("equity_percent", eq);
                setValue("debt_percent", debtVal);
                setValue("gold_percent", remaining - debtVal);
              }} />
              <p className="text-sm">Debt %: {debt}</p>
              <Slider min={0} max={100} value={[debt]} onValueChange={(v) => {
                const dt = v[0];
                const remaining = 100 - dt;
                const eqVal = Math.min(equity, remaining);
                setValue("debt_percent", dt);
                setValue("equity_percent", eqVal);
                setValue("gold_percent", remaining - eqVal);
              }} />
              <p className="text-sm">Gold %: {gold}</p>
              <Slider min={0} max={100} value={[gold]} onValueChange={(v) => {
                const gd = v[0];
                const remaining = 100 - gd;
                const eqVal = Math.min(equity, remaining);
                setValue("gold_percent", gd);
                setValue("equity_percent", eqVal);
                setValue("debt_percent", remaining - eqVal);
              }} />
            </div>
            <div className="h-52 md:col-span-2">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={donutData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}>
                    {donutData.map((item) => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm">
              Age
              <input className="h-10 w-full rounded-md border px-3" type="number" {...register("age", { valueAsNumber: true })} />
            </label>
            <RupeeInput label="EPF Balance" value={watch("epf_balance")} onChange={(n) => setValue("epf_balance", n)} />
            <RupeeInput label="NPS Balance" value={watch("nps_balance")} onChange={(n) => setValue("nps_balance", n)} />
            <p className="rounded-lg bg-muted p-3 text-sm md:col-span-2">Projected corpus at 60: {formatRupee(projectedCorpus, true)}</p>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-2 text-sm">
            <p>Review your entries and submit to calculate the full diagnostic score.</p>
            <p>Income: {formatRupee(watch("monthly_income"))}</p>
            <p>Expenses: {formatRupee(watch("monthly_expenses"))}</p>
            <p>Allocation: Equity {equity}% / Debt {debt}% / Gold {gold}%</p>
          </div>
        ) : null}
      </MultiStepForm>

      {mutation.data ? (
        <ToolResultCard title="Money Health Score Report" subtitle="Comprehensive diagnostics" badge={mutation.data.grade}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border p-4">
              <ScoreGauge score={mutation.data.overall_score} size="lg" />
            </div>
            <div className="space-y-2">
              {mutation.data.dimensions.map((dimension) => (
                <div key={dimension.name} className="rounded-lg border p-3">
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{dimension.name}</span>
                    <span className={getDimensionColor(dimension.score)}>{dimension.score}/100</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div className="h-2 rounded-full bg-emerald" style={{ width: `${dimension.score}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{dimension.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {mutation.data.top_actions.map((item) => (
              <div key={item.priority} className="rounded-lg border bg-muted/30 p-3">
                <span className="rounded-full bg-emerald px-2 py-1 text-xs text-white">#{item.priority}</span>
                <p className="mt-2 font-semibold">{item.title}</p>
                <p className="text-sm text-muted-foreground">{item.explanation}</p>
                <button className="mt-2 text-sm text-emerald">Learn More</button>
              </div>
            ))}
          </div>

          {mutation.data.score_history.length > 0 ? (
            <div className="mt-4 h-64 rounded-lg border p-3">
              <ResponsiveContainer>
                <LineChart data={mutation.data.score_history}>
                  <XAxis dataKey="date" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : null}

          <div className="mt-4">
            <AICommentaryBox commentary={mutation.data.ai_commentary} isLoading={mutation.isPending} />
          </div>
        </ToolResultCard>
      ) : null}
    </div>
  );
}
