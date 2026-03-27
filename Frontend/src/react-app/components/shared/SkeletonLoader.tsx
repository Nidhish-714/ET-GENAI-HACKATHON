import { cn } from "@/react-app/lib/utils";

interface SkeletonLoaderProps {
  variant?: "dashboard" | "results" | "table" | "form";
}

export default function SkeletonLoader({ variant = "form" }: SkeletonLoaderProps) {
  if (variant === "dashboard") {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="animate-pulse rounded-xl border bg-card p-5">
            <div className="h-4 w-24 rounded bg-muted" />
            <div className="mt-3 h-8 w-32 rounded bg-muted" />
            <div className="mt-2 h-3 w-40 rounded bg-muted" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div className="animate-pulse space-y-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-10 rounded bg-muted" />
        ))}
      </div>
    );
  }

  if (variant === "results") {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  return (
    <div className={cn("animate-pulse space-y-3")}> 
      <div className="h-4 w-24 rounded bg-muted" />
      <div className="h-10 w-full rounded bg-muted" />
      <div className="h-4 w-36 rounded bg-muted" />
    </div>
  );
}
