import { ChangeEvent, useMemo, useState } from "react";
import { formatRupee } from "@/react-app/utils/format";
import { cn } from "@/react-app/lib/utils";

interface RupeeInputProps {
  value: number;
  onChange: (n: number) => void;
  label: string;
  placeholder?: string;
  min?: number;
  max?: number;
  hint?: string;
  error?: string;
  required?: boolean;
}

function parseInput(value: string): number {
  const clean = value.replace(/[^\d.]/g, "");
  return clean ? Number(clean) : 0;
}

export default function RupeeInput({
  value,
  onChange,
  label,
  placeholder,
  min,
  max,
  hint,
  error,
  required,
}: RupeeInputProps) {
  const [focused, setFocused] = useState(false);

  const displayValue = useMemo(() => {
    if (focused) return String(value || "");
    if (!value) return "";
    return formatRupee(value).replace("₹", "");
  }, [value, focused]);

  const conversion = useMemo(() => {
    if (value < 100000) return "";
    if (value >= 10000000) return `= ${formatRupee(value, true)}`;
    return `= ${formatRupee(value, true)}`;
  }, [value]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const parsed = parseInput(event.target.value);
    if (min !== undefined && parsed < min) {
      onChange(min);
      return;
    }
    if (max !== undefined && parsed > max) {
      onChange(max);
      return;
    }
    onChange(parsed);
  };

  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-foreground">
        {label}
        {required ? <span className="text-red-500"> *</span> : null}
      </span>
      <div
        className={cn(
          "flex items-center rounded-lg border bg-card px-3 py-2 focus-within:ring-2 focus-within:ring-ring",
          error ? "border-red-500" : "border-input"
        )}
      >
        <span className="mr-2 text-muted-foreground" aria-hidden>
          ₹
        </span>
        <input
          type="text"
          inputMode="numeric"
          className="w-full bg-transparent outline-none"
          value={displayValue}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-label={label}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={handleChange}
        />
      </div>
      {error ? <p className="text-xs text-red-500">{error}</p> : null}
      {!error && (hint || conversion) ? (
        <p className="text-xs text-muted-foreground">{conversion || hint}</p>
      ) : null}
    </label>
  );
}
