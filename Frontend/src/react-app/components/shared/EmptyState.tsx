import { ReactNode } from "react";
import { Button } from "@/react-app/components/ui/button";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  ctaLabel: string;
  onCta: () => void;
}

export default function EmptyState({ icon, title, description, ctaLabel, onCta }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed bg-card p-8 text-center">
      <div className="mx-auto mb-3 inline-flex rounded-full bg-muted p-4">{icon}</div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      <Button className="mt-5" onClick={onCta}>
        {ctaLabel}
      </Button>
    </div>
  );
}
