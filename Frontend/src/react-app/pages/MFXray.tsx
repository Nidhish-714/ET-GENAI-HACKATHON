import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import MultiStepForm from "@/react-app/components/shared/MultiStepForm";
import RupeeInput from "@/react-app/components/shared/RupeeInput";
import ToolResultCard from "@/react-app/components/shared/ToolResultCard";
import AICommentaryBox from "@/react-app/components/shared/AICommentaryBox";
import { Button } from "@/react-app/components/ui/button";
import { Input } from "@/react-app/components/ui/input";
import { Slider } from "@/react-app/components/ui/slider";
import { useMFXray } from "@/react-app/hooks/useMFXray";
import { mfXraySchema, type MFXrayFormValues } from "@/react-app/schemas/toolSchemas";
import { calcAbsoluteReturn, formatRupee, formatXIRR } from "@/react-app/utils/format";
import type { MFFundInput } from "@/shared/types";

const categories = ["Large Cap", "Mid Cap", "Small Cap", "Flexi Cap", "Index", "ELSS", "Debt", "Liquid", "International", "Gold"] as const;

const suggestions = [
  "HDFC Top 100 Fund",
  "Axis Bluechip Fund",
  "Parag Parikh Flexi Cap",
  "Mirae Asset Large Cap",
  "SBI Small Cap Fund",
  "ICICI Prudential Nifty 50 Index",
  "Kotak Emerging Equity",
  "Nippon India Growth",
  "UTI Nifty Index",
  "Aditya Birla Frontline Equity",
];

export default function MFXray() {
  const [step, setStep] = useState(0);
  const [funds, setFunds] = useState<MFFundInput[]>([
    {
      fund_name: "HDFC Top 100 Fund",
      amount_invested: 400000,
      current_value: 520000,
      investment_date: "2020-06-01",
      category: "Large Cap" as const,
      expense_ratio: 1.1,
      benchmark_1yr_return: 14.2,
    },
    {
      fund_name: "Parag Parikh Flexi Cap",
      amount_invested: 250000,
      current_value: 338000,
      investment_date: "2021-08-01",
      category: "Flexi Cap" as const,
      expense_ratio: 0.8,
      benchmark_1yr_return: 12.5,
    },
  ]);

  const mutation = useMFXray();

  const { watch, setValue, handleSubmit } = useForm<MFXrayFormValues>({
    resolver: zodResolver(mfXraySchema),
    defaultValues: {
      funds,
      risk_profile: "Moderate",
      investment_horizon_years: 10,
    },
  });

  const addFund = () => {
    if (funds.length >= 15) return;
    const next = [
      ...funds,
      {
        fund_name: "",
        amount_invested: 0,
        current_value: 0,
        investment_date: "",
        category: "Large Cap" as const,
        expense_ratio: 1,
        benchmark_1yr_return: 10,
      },
    ];
    setFunds(next);
    setValue("funds", next);
  };

  const deleteFund = (index: number) => {
    const next = funds.filter((_, i) => i !== index);
    setFunds(next);
    setValue("funds", next);
  };

  const onSubmit = handleSubmit((values) => mutation.mutate({ ...values, funds }));

  const invested = funds.reduce((acc, row) => acc + row.amount_invested, 0);
  const current = funds.reduce((acc, row) => acc + row.current_value, 0);

  const result = mutation.data;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">MF Portfolio X-Ray</h1>

      <MultiStepForm
        steps={[
          { title: "Portfolio Entry", description: "Add holdings", icon: <span>1</span> },
          { title: "Review", description: "Analyse portfolio", icon: <span>2</span> },
        ]}
        currentStep={step}
        onNext={() => setStep(1)}
        onBack={() => setStep(0)}
        onSubmit={onSubmit}
        isLoading={mutation.isPending}
      >
        {step === 0 ? (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="p-2 text-left">Fund Name</th>
                    <th className="p-2 text-left">Invested</th>
                    <th className="p-2 text-left">Current</th>
                    <th className="p-2 text-left">Date</th>
                    <th className="p-2 text-left">Category</th>
                    <th className="p-2 text-left">Expense %</th>
                    <th className="p-2 text-left">Benchmark 1yr</th>
                    <th className="p-2 text-left">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {funds.map((fund, index) => (
                    <tr key={index} className="border-t align-top">
                      <td className="p-2">
                        <Input
                          list={`fund-suggest-${index}`}
                          value={fund.fund_name}
                          onChange={(event) => {
                            const next = [...funds];
                            next[index].fund_name = event.target.value;
                            setFunds(next);
                            setValue("funds", next);
                          }}
                        />
                        <datalist id={`fund-suggest-${index}`}>
                          {suggestions.map((s) => (
                            <option key={s} value={s} />
                          ))}
                        </datalist>
                      </td>
                      <td className="p-2"><RupeeInput label="Invested" value={fund.amount_invested} onChange={(n) => {
                        const next = [...funds];
                        next[index].amount_invested = n;
                        setFunds(next);
                        setValue("funds", next);
                      }} /></td>
                      <td className="p-2"><RupeeInput label="Current" value={fund.current_value} onChange={(n) => {
                        const next = [...funds];
                        next[index].current_value = n;
                        setFunds(next);
                        setValue("funds", next);
                      }} /></td>
                      <td className="p-2"><Input type="date" value={fund.investment_date} onChange={(event) => {
                        const next = [...funds];
                        next[index].investment_date = event.target.value;
                        setFunds(next);
                        setValue("funds", next);
                      }} /></td>
                      <td className="p-2">
                        <select className="h-10 rounded-md border bg-background px-2" value={fund.category} onChange={(event) => {
                          const next = [...funds];
                          next[index].category = event.target.value as (typeof categories)[number];
                          setFunds(next);
                          setValue("funds", next);
                        }}>
                          {categories.map((category) => <option key={category}>{category}</option>)}
                        </select>
                      </td>
                      <td className="p-2"><Input type="number" min={0} max={3} value={fund.expense_ratio} onChange={(event) => {
                        const next = [...funds];
                        next[index].expense_ratio = Number(event.target.value);
                        setFunds(next);
                        setValue("funds", next);
                      }} /></td>
                      <td className="p-2"><Input type="number" value={fund.benchmark_1yr_return} onChange={(event) => {
                        const next = [...funds];
                        next[index].benchmark_1yr_return = Number(event.target.value);
                        setFunds(next);
                        setValue("funds", next);
                      }} /></td>
                      <td className="p-2"><Button variant="outline" onClick={() => deleteFund(index)}>Delete</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Button type="button" variant="outline" onClick={addFund} disabled={funds.length >= 15}>+ Add Fund</Button>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-sm font-medium">Risk Profile</p>
                <div className="mt-2 flex gap-2">
                  {(["Conservative", "Moderate", "Aggressive"] as const).map((risk) => (
                    <button key={risk} type="button" onClick={() => setValue("risk_profile", risk)} className={`rounded-md border px-3 py-2 text-sm ${watch("risk_profile") === risk ? "bg-emerald/10 border-emerald" : ""}`}>{risk}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium">Investment Horizon: {watch("investment_horizon_years")} years</p>
                <Slider min={1} max={30} value={[watch("investment_horizon_years")]} onValueChange={(v) => setValue("investment_horizon_years", v[0])} />
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm">
            <p>Total funds: {funds.length}</p>
            <p>Invested: {formatRupee(invested)}</p>
            <p>Current: {formatRupee(current)}</p>
          </div>
        )}
      </MultiStepForm>

      {result ? (
        <ToolResultCard
          title="Portfolio X-Ray Results"
          subtitle="Allocation, alpha and rebalancing"
          actions={[
            { label: "Download X-Ray Report PDF", onClick: () => window.print() },
            { label: "Ask Mentor about my portfolio", onClick: () => (window.location.href = "/chat?prompt=Review my portfolio xray") },
          ]}
        >
          <div className="grid gap-3 rounded-lg border p-4 md:grid-cols-5">
            <div><p className="text-xs text-muted-foreground">Total Invested</p><p className="font-semibold">{formatRupee(result.total_invested)}</p></div>
            <div><p className="text-xs text-muted-foreground">Current Value</p><p className="font-semibold">{formatRupee(result.current_value)}</p></div>
            <div><p className="text-xs text-muted-foreground">Absolute Gain</p><p className={result.absolute_gain >= 0 ? "text-emerald font-semibold" : "text-red-500 font-semibold"}>{formatRupee(result.absolute_gain)} ({result.absolute_gain_percent.toFixed(1)}%)</p></div>
            <div><p className="text-xs text-muted-foreground">Portfolio XIRR</p><p className="font-semibold">{formatXIRR(result.portfolio_xirr)}</p></div>
            <div><p className="text-xs text-muted-foreground">Expense Drag / year</p><p className="font-semibold">{formatRupee(result.expense_drag_per_year)}</p></div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="h-64 rounded-lg border p-3">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={Object.entries(result.allocation).map(([name, value]) => ({ name, value }))} dataKey="value" nameKey="name" outerRadius={85}>
                    {Object.entries(result.allocation).map(([name], idx) => <Cell key={name} fill={["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"][idx % 5]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="rounded-lg border p-3 text-sm">
              {Object.entries(result.allocation).map(([key, value]) => (
                <p key={key}>{key}: {value.toFixed(1)}%</p>
              ))}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className="p-2 text-left">Fund</th>
                  <th className="p-2">Invested</th>
                  <th className="p-2">Current</th>
                  <th className="p-2">Gain%</th>
                  <th className="p-2">XIRR%</th>
                  <th className="p-2">Expense</th>
                  <th className="p-2">Benchmark</th>
                  <th className="p-2">Alpha</th>
                  <th className="p-2">Recommendation</th>
                </tr>
              </thead>
              <tbody>
                {result.fund_analysis.map((row) => (
                  <tr key={row.fund_name} className="border-t">
                    <td className="p-2">{row.fund_name}</td>
                    <td className="p-2">{formatRupee(row.invested)}</td>
                    <td className="p-2">{formatRupee(row.current_value)}</td>
                    <td className="p-2">{calcAbsoluteReturn(row.invested, row.current_value).toFixed(1)}%</td>
                    <td className="p-2">{row.xirr.toFixed(1)}%</td>
                    <td className="p-2">{row.expense_ratio.toFixed(2)}%</td>
                    <td className="p-2">{row.benchmark_1yr_return.toFixed(1)}%</td>
                    <td className={`p-2 ${row.alpha >= 0 ? "text-emerald" : "text-red-500"}`}>{row.alpha.toFixed(1)}%</td>
                    <td className="p-2">
                      <span className={`rounded px-2 py-1 text-xs ${row.recommendation === "HOLD" ? "bg-blue-100 text-blue-700" : row.recommendation === "REVIEW" ? "bg-amber-100 text-amber-700" : row.recommendation === "REDEEM" ? "bg-red-100 text-red-700" : "bg-emerald/10 text-emerald"}`}>{row.recommendation}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {result.overlap_warning.length ? (
            <div className="mt-4 space-y-2">
              {result.overlap_warning.map((warning) => (
                <div key={warning} className="rounded-lg border border-amber-300 bg-amber/10 p-3 text-sm text-amber-800">{warning}</div>
              ))}
            </div>
          ) : null}

          {result.rebalancing_plan.length ? (
            <div className="mt-4 overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="p-2 text-left">Asset Class</th>
                    <th className="p-2">Current %</th>
                    <th className="p-2">Target %</th>
                    <th className="p-2">Action</th>
                    <th className="p-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rebalancing_plan.map((row) => (
                    <tr key={row.asset_class} className="border-t">
                      <td className="p-2">{row.asset_class}</td>
                      <td className="p-2">{row.current_percent}%</td>
                      <td className="p-2">{row.target_percent}%</td>
                      <td className="p-2"><span className={`rounded px-2 py-1 text-xs ${row.action === "BUY" ? "bg-emerald/10 text-emerald" : "bg-red-100 text-red-700"}`}>{row.action}</span></td>
                      <td className="p-2">{formatRupee(row.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          <div className="mt-4">
            <AICommentaryBox commentary={result.ai_commentary} isLoading={mutation.isPending} />
          </div>
        </ToolResultCard>
      ) : null}
    </div>
  );
}
