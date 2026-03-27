export function indianNumberFormat(n: number): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(n));
  const value = abs.toString();
  if (value.length <= 3) return `${sign}${value}`;
  const lastThree = value.slice(-3);
  const remaining = value.slice(0, -3);
  const grouped = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${sign}${grouped},${lastThree}`;
}

export function formatRupee(amount: number, compact = false): string {
  if (!compact) {
    return `₹${indianNumberFormat(Math.round(amount))}`;
  }
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(1)} Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(1)} L`;
  }
  return `${sign}₹${indianNumberFormat(Math.round(abs))}`;
}

export function formatCrore(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 10000000) {
    const value = abs / 10000000;
    return `${sign}₹${Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1)} Cr`;
  }
  return formatLakh(amount);
}

export function formatLakh(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  const value = abs / 100000;
  return `${sign}₹${Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1)} L`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatXIRR(value: number): string {
  return `${value.toFixed(1)}% p.a.`;
}

export function timeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function calcAbsoluteReturn(invested: number, current: number): number {
  if (invested <= 0) return 0;
  return ((current - invested) / invested) * 100;
}

export function getDimensionColor(score: number): string {
  if (score <= 40) return "text-red-500";
  if (score <= 60) return "text-amber-500";
  if (score <= 80) return "text-blue-500";
  return "text-emerald";
}

export function scoreToGrade(score: number): "A+" | "A" | "B" | "C" | "D" | "F" {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  if (score >= 45) return "D";
  return "F";
}
