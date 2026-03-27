import { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/react-app/components/ui/button";
import { cn } from "@/react-app/lib/utils";

export interface StepDefinition {
  title: string;
  description: string;
  icon: ReactNode;
}

interface MultiStepFormProps {
  steps: StepDefinition[];
  currentStep: number;
  onNext: () => void;
  onBack: () => void;
  onSubmit: () => void;
  isLoading?: boolean;
  children: ReactNode;
}

export default function MultiStepForm({
  steps,
  currentStep,
  onNext,
  onBack,
  onSubmit,
  isLoading,
  children,
}: MultiStepFormProps) {
  const isLast = currentStep === steps.length - 1;
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-emerald transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="hidden items-center gap-3 md:flex">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className={cn(
                "flex-1 rounded-lg border p-3",
                index <= currentStep ? "border-emerald bg-emerald/5" : "border-border"
              )}
            >
              <div className="text-sm font-semibold">{step.title}</div>
              <div className="text-xs text-muted-foreground">{step.description}</div>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground md:hidden">
          Step {currentStep + 1} of {steps.length}: {steps[currentStep]?.title}
        </p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          className="rounded-xl border bg-card p-5"
        >
          {children}
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onBack} disabled={currentStep === 0 || isLoading}>
          Back
        </Button>
        {isLast ? (
          <Button onClick={onSubmit} disabled={isLoading}>
            {isLoading ? "Submitting..." : "Submit"}
          </Button>
        ) : (
          <Button onClick={onNext} disabled={isLoading}>
            Next
          </Button>
        )}
      </div>
    </div>
  );
}
