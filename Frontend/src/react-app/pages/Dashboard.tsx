import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Bot, Calendar, PieChart, Target } from "lucide-react";
import ScoreGauge from "@/react-app/components/shared/ScoreGauge";
import EmptyState from "@/react-app/components/shared/EmptyState";
import SkeletonLoader from "@/react-app/components/shared/SkeletonLoader";
import { useBackendHealth, useBackendTools } from "@/react-app/hooks/useBackendMeta";
import { formatPercent, formatRupee } from "@/react-app/utils/format";
import { daysAgo, readLocal } from "@/react-app/utils/storage";
import { toolMeta } from "@/react-app/utils/toolMeta";
import type { ChatMessage, MoneyHealthScoreResponse, ToolUsageMeta } from "@/shared/types";

interface FinancialSnapshot {
  monthlyIncome: number;
  monthlyExpenses: number;
  savingsRate: number;
  netWorth?: number;
}

const quickActions = [
  { label: "Plan my FIRE", path: "/fire-planner", prompt: "Help me retire by 45" },
  { label: "Check my taxes", path: "/tax-wizard", prompt: "Should I choose old or new tax regime?" },
  { label: "Analyse my portfolio", path: "/mf-xray", prompt: "Analyse my mutual fund portfolio" },
  { label: "Plan a goal", path: "/life-events", prompt: "Plan a goal" },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [usage, setUsage] = useState<ToolUsageMeta[]>([]);
  const [scoreResult, setScoreResult] = useState<MoneyHealthScoreResponse | null>(null);
  const backendHealth = useBackendHealth();
  const backendTools = useBackendTools();

  useEffect(() => {
    const timer = setTimeout(() => {
      setUsage(readLocal<ToolUsageMeta[]>("dashboard:usage", []));
      setScoreResult(readLocal<MoneyHealthScoreResponse | null>("moneyHealth:lastResult", null));
      setIsLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  const snapshot = useMemo<FinancialSnapshot | null>(() => {
    const fireInput = readLocal<{ monthly_income: number; monthly_expenses: number } | null>("firePlanner:lastInput", null);
    if (!fireInput) return null;
    const savingsRate = ((fireInput.monthly_income - fireInput.monthly_expenses) / fireInput.monthly_income) * 100;
    return {
      monthlyIncome: fireInput.monthly_income,
      monthlyExpenses: fireInput.monthly_expenses,
      savingsRate,
      netWorth: readLocal<number | undefined>("dashboard:netWorth", undefined),
    };
  }, []);

  const chatPreview = useMemo(() => {
    const sessions = readLocal<{ messages: ChatMessage[] }[]>("chat:sessions", []);
    if (!sessions.length) return [] as ChatMessage[];
    return sessions[0].messages.slice(-2);
  }, []);

  if (isLoading) {
    return <SkeletonLoader variant="dashboard" />;
  }

  return (
    <div className="space-y-6">
      {!snapshot ? (
        <EmptyState
          icon={<Target className="h-7 w-7 text-emerald" />}
          title="Complete Money Health Score to unlock snapshot"
          description="We use your latest diagnostics to populate income, expenses, savings rate and net worth."
          ctaLabel="Get Your Score"
          onCta={() => navigate("/health-score")}
        />
      ) : (
        <div className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-4">
          <div>
            <p className="text-xs text-muted-foreground">Monthly Income</p>
            <p className="text-xl font-semibold">{formatRupee(snapshot.monthlyIncome)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Monthly Expenses</p>
            <p className="text-xl font-semibold">{formatRupee(snapshot.monthlyExpenses)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Savings Rate</p>
            <p className="text-xl font-semibold">{formatPercent(snapshot.savingsRate)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Net Worth</p>
            <p className="text-xl font-semibold">{snapshot.netWorth ? formatRupee(snapshot.netWorth) : "Not provided"}</p>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {toolMeta.map((tool) => {
              const status = usage.find((item) => item.toolKey === tool.key);
              const Icon = tool.icon;
              return (
                <article key={tool.key} className={`rounded-xl border bg-card p-4 ${tool.accent}`}>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="rounded-lg bg-muted p-2">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-emerald/10 px-2 py-1 text-xs text-emerald">{status?.status ?? "Ready"}</span>
                  </div>
                  <h3 className="font-semibold">{tool.label}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{tool.description}</p>
                  <p className="mt-2 text-xs text-muted-foreground">Last used: {daysAgo(status?.lastUsedAt)}</p>
                  <Link to={tool.path} className="mt-3 inline-flex items-center text-sm font-medium text-emerald">
                    Open Tool <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </article>
              );
            })}
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="mb-3 text-sm font-semibold">Quick Actions</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  className="shrink-0 rounded-full border px-3 py-1.5 text-sm hover:bg-muted"
                  onClick={() => navigate(`${action.path}?prompt=${encodeURIComponent(action.prompt)}`)}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border bg-card p-4 text-center">
            {!scoreResult ? (
              <button className="text-emerald" onClick={() => navigate("/health-score")}>Get Your Score →</button>
            ) : (
              <>
                <p className="mb-3 text-sm text-muted-foreground">Money Health Score</p>
                <ScoreGauge score={scoreResult.overall_score} size="md" />
              </>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4">
            <div className="mb-3 flex items-center gap-2">
              <Bot className="h-4 w-4 text-emerald" />
              <p className="text-sm font-semibold">AI Mentor Chat</p>
            </div>
            {chatPreview.length === 0 ? (
              <p className="text-sm text-muted-foreground">No chat yet. Ask your first money question.</p>
            ) : (
              <div className="space-y-2">
                {chatPreview.map((message) => (
                  <p key={message.id} className="rounded-lg bg-muted p-2 text-sm">
                    {message.content}
                  </p>
                ))}
              </div>
            )}
            <Link to="/chat" className="mt-3 inline-flex items-center text-sm font-medium text-emerald">
              Continue Chat <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              Last updated today
            </div>
            <p className="mt-1 text-sm">Complete tools to improve this dashboard insight quality.</p>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <PieChart className="h-3.5 w-3.5" /> Based on local saved results
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-sm font-semibold">Backend API Status</p>
            <p className="mt-1 text-xs text-muted-foreground">Base URL: {import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"}</p>
            <div className="mt-2 flex items-center gap-2 text-sm">
              <span className={`inline-block h-2.5 w-2.5 rounded-full ${backendHealth.data?.status === "ok" ? "bg-emerald" : "bg-red-500"}`} />
              <span>{backendHealth.data?.service || "Backend unreachable"}</span>
            </div>
            <p className="mt-3 text-xs font-medium text-muted-foreground">Available API tools ({backendTools.data?.tools.length ?? 0})</p>
            <ul className="mt-1 max-h-28 space-y-1 overflow-auto text-xs text-muted-foreground">
              {(backendTools.data?.tools || []).map((tool) => (
                <li key={tool.name} className="rounded bg-muted px-2 py-1">{tool.name}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
