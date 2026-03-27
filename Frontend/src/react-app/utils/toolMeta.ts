import { Calculator, Calendar, Flame, Heart, MessageCircle, PieChart, Settings, Users } from "lucide-react";

export const toolMeta = [
  {
    key: "fire-planner",
    label: "FIRE Planner",
    path: "/fire-planner",
    icon: Flame,
    description: "Retire early with SIP and corpus planning",
    accent: "border-emerald/40",
  },
  {
    key: "health-score",
    label: "Money Health",
    path: "/health-score",
    icon: Heart,
    description: "5-step diagnostics for your financial health",
    accent: "border-blue-500/40",
  },
  {
    key: "tax-wizard",
    label: "Tax Wizard",
    path: "/tax-wizard",
    icon: Calculator,
    description: "Compare old vs new regime and save tax",
    accent: "border-amber/40",
  },
  {
    key: "mf-xray",
    label: "MF X-Ray",
    path: "/mf-xray",
    icon: PieChart,
    description: "Portfolio analytics, overlap and alpha",
    accent: "border-purple-500/40",
  },
  {
    key: "life-events",
    label: "Life Events",
    path: "/life-events",
    icon: Calendar,
    description: "Plan major milestones with goal-based SIP",
    accent: "border-cyan-500/40",
  },
  {
    key: "couples",
    label: "Couples",
    path: "/couples",
    icon: Users,
    description: "Joint planning for partners and shared goals",
    accent: "border-pink-500/40",
  },
] as const;

export const primaryNav = [
  { label: "Dashboard", path: "/", icon: Heart },
  ...toolMeta.map((tool) => ({ label: tool.label, path: tool.path, icon: tool.icon })),
  { label: "Chat", path: "/chat", icon: MessageCircle },
  { label: "Settings", path: "/settings", icon: Settings },
] as const;
