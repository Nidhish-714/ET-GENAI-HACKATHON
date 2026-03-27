import { ReactNode } from "react";
import { LucideIcon } from "lucide-react";
import { Button } from "@/react-app/components/ui/button";

interface Action {
  label: string;
  onClick: () => void;
  variant?: "default" | "outline";
}

interface ToolResultCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: LucideIcon;
  actions?: Action[];
  children: ReactNode;
}

export default function ToolResultCard({
  title,
  subtitle,
  badge,
  icon: Icon,
  actions = [],
  children,
}: ToolResultCardProps) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div className="flex items-center gap-3">
          {Icon ? (
            <div className="rounded-lg bg-emerald/10 p-2">
              <Icon className="h-5 w-5 text-emerald" />
            </div>
          ) : null}
          <div>
            <h3 className="text-lg font-semibold">{title}</h3>
            {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
          </div>
          {badge ? <span className="rounded-full bg-blue-100 px-2 py-1 text-xs text-blue-700">{badge}</span> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <Button key={action.label} variant={action.variant ?? "outline"} onClick={action.onClick}>
              {action.label}
            </Button>
          ))}
        </div>
      </div>
      {children}
    </div>
  );
}
