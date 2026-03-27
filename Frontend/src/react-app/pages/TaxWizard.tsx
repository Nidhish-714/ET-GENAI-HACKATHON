import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import MultiStepForm from "@/react-app/components/shared/MultiStepForm";
import RupeeInput from "@/react-app/components/shared/RupeeInput";
import ToolResultCard from "@/react-app/components/shared/ToolResultCard";
import AICommentaryBox from "@/react-app/components/shared/AICommentaryBox";
import TaxComparisonBar from "@/react-app/components/shared/TaxComparisonBar";
import { Input } from "@/react-app/components/ui/input";
import { useTaxWizard } from "@/react-app/hooks/useTaxWizard";
import { getTaxSchemaWarnings, taxWizardSchema, type TaxWizardFormValues } from "@/react-app/schemas/toolSchemas";
import { formatPercent, formatRupee } from "@/react-app/utils/format";

const steps = [
  { title: "Salary", description: "Breakdown and HRA", icon: <span>1</span> },
  { title: "Deductions", description: "All sections", icon: <span>2</span> },
  { title: "Review", description: "Submit and compare", icon: <span>3</span> },
];

export default function TaxWizard() {
  const [step, setStep] = useState(0);
  const mutation = useTaxWizard();

  const { watch, setValue, register, handleSubmit } = useForm<TaxWizardFormValues>({
    resolver: zodResolver(taxWizardSchema),
    defaultValues: {
      gross_salary: 1800000,
      basic_salary: 720000,
      hra_received: 360000,
      rent_paid: 360000,
      city_type: "metro",
      epf_employee_contribution: 86400,
      elss_ppf_other_80c: 40000,
      life_insurance_premium: 12000,
      nps_80ccd_1b: 50000,
      health_insurance_self: 25000,
      health_insurance_parents: 40000,
      parents_senior_citizen: true,
      home_loan_interest_24b: 120000,
      other_deductions: 15000,
    },
  });

  const gross = watch("gross_salary");
  const basic = watch("basic_salary");
  const hra = watch("hra_received");
  const rent = watch("rent_paid");
  const standardDeduction = 75000;
  const hraExemption = Math.min(hra, rent - basic * 0.1, watch("city_type") === "metro" ? basic * 0.5 : basic * 0.4);
  const taxableSalary = Math.max(0, gross - Math.max(0, hraExemption) - standardDeduction);

  const section80cUsed = watch("epf_employee_contribution") + watch("elss_ppf_other_80c") + watch("life_insurance_premium");
  const section80cPercent = Math.min(100, (section80cUsed / 150000) * 100);

  const onSubmit = handleSubmit((values) => mutation.mutate(values));
  const warnings = getTaxSchemaWarnings(watch());

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Tax Wizard</h1>

      <MultiStepForm
        steps={steps}
        currentStep={step}
        onNext={() => setStep((s) => Math.min(2, s + 1))}
        onBack={() => setStep((s) => Math.max(0, s - 1))}
        onSubmit={onSubmit}
        isLoading={mutation.isPending}
      >
        {step === 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <RupeeInput label="Gross Salary" value={gross} onChange={(n) => {
                setValue("gross_salary", n);
                setValue("basic_salary", Math.round(n * 0.4));
              }} />
              <RupeeInput label="Basic Salary" value={basic} onChange={(n) => setValue("basic_salary", n)} />
              <RupeeInput label="HRA Received" value={hra} onChange={(n) => setValue("hra_received", n)} />
              <RupeeInput label="Rent Paid" value={rent} onChange={(n) => setValue("rent_paid", n)} />
              <label className="text-sm">
                City Type
                <select className="h-10 w-full rounded-md border bg-background px-3" {...register("city_type")}>
                  <option value="metro">Metro</option>
                  <option value="non-metro">Non-Metro</option>
                </select>
              </label>
              <RupeeInput
                label="EPF Employee Contribution"
                value={watch("epf_employee_contribution")}
                onChange={(n) => setValue("epf_employee_contribution", n)}
              />
            </div>

            <div className="rounded-xl border bg-muted/20 p-4">
              <h3 className="mb-3 font-semibold">Live Salary Slip</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span>Gross Salary</span><span>{formatRupee(gross)}</span></div>
                <div className="flex justify-between"><span>Less: HRA Exemption</span><span>{formatRupee(Math.max(0, hraExemption))}</span></div>
                <div className="flex justify-between"><span>Less: Standard Deduction</span><span>{formatRupee(standardDeduction)}</span></div>
                <div className="mt-2 border-t pt-2 flex justify-between font-semibold"><span>= Taxable Salary</span><span>{formatRupee(taxableSalary)}</span></div>
              </div>
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="grid gap-4 md:grid-cols-2">
            <RupeeInput label="80C EPF" value={watch("epf_employee_contribution")} onChange={(n) => setValue("epf_employee_contribution", n)} />
            <RupeeInput label="80C ELSS/PPF/Other" value={watch("elss_ppf_other_80c")} onChange={(n) => setValue("elss_ppf_other_80c", n)} />
            <RupeeInput label="80C Life Insurance Premium" value={watch("life_insurance_premium")} onChange={(n) => setValue("life_insurance_premium", n)} />
            <div className="rounded-lg border p-3 text-sm md:col-span-2">
              <p className="mb-2">80C utilisation: {formatRupee(section80cUsed)} / ₹1,50,000</p>
              <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-emerald" style={{ width: `${section80cPercent}%` }} /></div>
            </div>
            <RupeeInput label="80CCD(1B) NPS" value={watch("nps_80ccd_1b")} onChange={(n) => setValue("nps_80ccd_1b", n)} />
            <RupeeInput label="80D Health Insurance (Self)" value={watch("health_insurance_self")} onChange={(n) => setValue("health_insurance_self", n)} />
            <RupeeInput label="80D Health Insurance (Parents)" value={watch("health_insurance_parents")} onChange={(n) => setValue("health_insurance_parents", n)} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={watch("parents_senior_citizen")} onChange={(e) => setValue("parents_senior_citizen", e.target.checked)} />
              Parents are senior citizens
            </label>
            <RupeeInput label="24(b) Home loan interest" value={watch("home_loan_interest_24b")} onChange={(n) => setValue("home_loan_interest_24b", n)} />
            <RupeeInput label="Other deductions (80G/80E/others)" value={watch("other_deductions")} onChange={(n) => setValue("other_deductions", n)} />
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-2 text-sm">
            <p>Review all salary and deduction values before running tax optimization.</p>
            <p>Gross: {formatRupee(gross)}</p>
            <p>Total 80C used: {formatRupee(section80cUsed)}</p>
            {warnings.map((warning) => (
              <p key={warning} className="rounded bg-amber/10 p-2 text-amber-700">{warning}</p>
            ))}
          </div>
        ) : null}
      </MultiStepForm>

      {mutation.data ? (
        <ToolResultCard
          title="Tax Regime Comparison"
          subtitle="Old vs New regime detailed analysis"
          badge={mutation.data.recommended_regime.toUpperCase()}
          actions={[
            { label: "Download Tax Summary PDF", onClick: () => window.print() },
            { label: "Ask Mentor to explain my taxes", onClick: () => (window.location.href = "/chat?prompt=Explain my tax report") },
          ]}
        >
          <TaxComparisonBar result={mutation.data} />

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border p-3">
              <h4 className="mb-2 font-semibold">Old Regime</h4>
              <p>Gross Income: {formatRupee(mutation.data.old_regime.gross_income)}</p>
              <p>Total Deductions: {formatRupee(mutation.data.old_regime.total_deductions)}</p>
              <p>Taxable Income: {formatRupee(mutation.data.old_regime.taxable_income)}</p>
              <p>Tax: {formatRupee(mutation.data.old_regime.tax)}</p>
              <p>Cess (4%): {formatRupee(mutation.data.old_regime.cess)}</p>
              <p className="font-semibold">Net Tax Payable: {formatRupee(mutation.data.old_regime.net_tax_payable)}</p>
            </div>
            <div className="rounded-lg border p-3">
              <h4 className="mb-2 font-semibold">New Regime</h4>
              <p>Gross Income: {formatRupee(mutation.data.new_regime.gross_income)}</p>
              <p>Total Deductions: {formatRupee(mutation.data.new_regime.total_deductions)}</p>
              <p>Taxable Income: {formatRupee(mutation.data.new_regime.taxable_income)}</p>
              <p>Tax: {formatRupee(mutation.data.new_regime.tax)}</p>
              <p>Cess (4%): {formatRupee(mutation.data.new_regime.cess)}</p>
              <p className="font-semibold">Net Tax Payable: {formatRupee(mutation.data.new_regime.net_tax_payable)}</p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <details className="rounded-lg border p-3" open>
              <summary className="cursor-pointer font-semibold">Tax Slab Breakdown — Old Regime</summary>
              <ul className="mt-2 space-y-1 text-sm">
                {mutation.data.old_regime.slab_breakdown.map((item) => (
                  <li key={`old-${item.slab}`} className="flex justify-between"><span>{item.slab}</span><span>{formatRupee(item.tax)}</span></li>
                ))}
              </ul>
            </details>
            <details className="rounded-lg border p-3">
              <summary className="cursor-pointer font-semibold">Tax Slab Breakdown — New Regime</summary>
              <ul className="mt-2 space-y-1 text-sm">
                {mutation.data.new_regime.slab_breakdown.map((item) => (
                  <li key={`new-${item.slab}`} className="flex justify-between"><span>{item.slab}</span><span>{formatRupee(item.tax)}</span></li>
                ))}
              </ul>
            </details>
          </div>

          {mutation.data.missed_deductions.length ? (
            <div className="mt-4 overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-2 text-left">Section</th>
                    <th className="p-2 text-left">Description</th>
                    <th className="p-2 text-left">You Used</th>
                    <th className="p-2 text-left">Max Limit</th>
                    <th className="p-2 text-left">Potential Tax Saving</th>
                    <th className="p-2 text-left">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {mutation.data.missed_deductions.map((row) => (
                    <tr key={row.section} className="border-t">
                      <td className="p-2">{row.section}</td>
                      <td className="p-2">{row.description}</td>
                      <td className="p-2">{formatRupee(row.used)}</td>
                      <td className="p-2">{formatRupee(row.max_limit)}</td>
                      <td className="p-2">{formatRupee(row.potential_tax_saving)}</td>
                      <td className="p-2"><a href="#" className="text-emerald">How to claim →</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          <div className="mt-4 rounded-lg border p-3">
            <p className="text-sm">Effective tax rate: {formatPercent(mutation.data.effective_tax_rate)} (income-bracket avg: {formatPercent(mutation.data.bracket_avg_rate)})</p>
            <div className="mt-2 h-2 rounded-full bg-muted">
              <div className="h-2 rounded-full bg-emerald" style={{ width: `${Math.min(100, mutation.data.effective_tax_rate)}%` }} />
            </div>
          </div>

          <div className="mt-4">
            <AICommentaryBox commentary={mutation.data.ai_commentary} isLoading={mutation.isPending} />
          </div>
        </ToolResultCard>
      ) : null}

      <div className="hidden">
        <Input />
      </div>
    </div>
  );
}
