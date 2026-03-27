import { UserCircle2 } from "lucide-react";
import { timeOfDayGreeting } from "@/react-app/utils/format";

export default function TopBar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/90 px-4 backdrop-blur md:px-6">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-emerald/10 px-2 py-1 text-sm font-semibold text-emerald">AI Money Mentor</div>
        <span className="hidden text-sm text-muted-foreground md:inline">Your personal finance copilot</span>
      </div>
      <div className="flex items-center gap-3">
        <p className="text-sm font-medium">{timeOfDayGreeting()}, Arjun 👋</p>
        <UserCircle2 className="h-8 w-8 text-muted-foreground" />
      </div>
    </header>
  );
}
