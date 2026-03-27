import { NavLink } from "react-router-dom";
import { primaryNav } from "@/react-app/utils/toolMeta";
import { cn } from "@/react-app/lib/utils";

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t bg-card px-2 py-1 lg:hidden">
      <div className="grid grid-cols-5 gap-1 overflow-x-auto">
        {primaryNav.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-0.5 rounded-md px-2 py-1 text-[11px]",
                  isActive ? "text-emerald" : "text-muted-foreground"
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
