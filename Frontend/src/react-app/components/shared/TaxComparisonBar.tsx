import { CheckCircle2 } from "lucide-react";
import { formatRupee } from "@/react-app/utils/format";
import type { TaxWizardResponse } from "@/shared/types";

interface TaxComparisonBarProps {
  result: TaxWizardResponse;
}

export default function TaxComparisonBar({ result }: TaxComparisonBarProps) {
  const oldTax = result.old_regime.net_tax_payable;
  const newTax = result.new_regime.net_tax_payable;
  const max = Math.max(oldTax, newTax, 1);

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className={`rounded-lg border p-4 ${result.recommended_regime === "old" ? "border-emerald" : "border-border"}`}>
          <div className="mb-1 flex items-center justify-between">
            <h4 className="font-semibold">Old Regime</h4>
            {result.recommended_regime === "old" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald/10 px-2 py-1 text-xs font-medium text-emerald">
                <CheckCircle2 className="h-3.5 w-3.5" /> ✓ RECOMMENDED
              </span>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">Net Tax Payable</p>
          <p className="text-2xl font-bold">{formatRupee(oldTax)}</p>
          <div className="mt-2 h-2 rounded-full bg-muted">
            <div className="h-2 rounded-full bg-blue-500" style={{ width: `${(oldTax / max) * 100}%` }} />
          </div>
        </div>
        <div className={`rounded-lg border p-4 ${result.recommended_regime === "new" ? "border-emerald" : "border-border"}`}>
          <div className="mb-1 flex items-center justify-between">
            <h4 className="font-semibold">New Regime</h4>
            {result.recommended_regime === "new" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald/10 px-2 py-1 text-xs font-medium text-emerald">
                <CheckCircle2 className="h-3.5 w-3.5" /> ✓ RECOMMENDED
              </span>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">Net Tax Payable</p>
          <p className="text-2xl font-bold">{formatRupee(newTax)}</p>
          <div className="mt-2 h-2 rounded-full bg-muted">
            <div className="h-2 rounded-full bg-emerald" style={{ width: `${(newTax / max) * 100}%` }} />
          </div>
        </div>
      </div>
      <p className="mt-3 text-sm text-emerald">
        Save {formatRupee(result.savings_amount)} by choosing {result.recommended_regime === "new" ? "New" : "Old"} Regime.
      </p>
    </div>
  );
}
