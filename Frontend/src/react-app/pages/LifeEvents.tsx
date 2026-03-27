import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import MultiStepForm from "@/react-app/components/shared/MultiStepForm";
import RupeeInput from "@/react-app/components/shared/RupeeInput";
import ToolResultCard from "@/react-app/components/shared/ToolResultCard";
import AICommentaryBox from "@/react-app/components/shared/AICommentaryBox";
import { Slider } from "@/react-app/components/ui/slider";
import { useLifeEventAdvisor } from "@/react-app/hooks/useLifeEventAdvisor";
import { lifeEventAdvisorSchema, type LifeEventAdvisorFormValues } from "@/react-app/schemas/toolSchemas";
import { formatRupee } from "@/react-app/utils/format";

const events = [
  { emoji: "🎓", label: "Higher Education" },
  { emoji: "💍", label: "Wedding" },
  { emoji: "🏠", label: "Buying a Home" },
  { emoji: "👶", label: "Having a Child" },
  { emoji: "🌍", label: "International Trip" },
  { emoji: "🏥", label: "Medical Emergency Fund" },
  { emoji: "🎂", label: "Parent's Retirement" },
  { emoji: "💼", label: "Starting a Business" },
  { emoji: "✈️", label: "Sabbatical / Career Break" },
  { emoji: "🎓", label: "Child's Education" },
];

export default function LifeEvents() {
  const [step, setStep] = useState(0);
  const mutation = useLifeEventAdvisor();

  const { watch, setValue, handleSubmit } = useForm<LifeEventAdvisorFormValues>({
    resolver: zodResolver(lifeEventAdvisorSchema),
    defaultValues: {
      event_type: "Buying a Home",
      timeline_years: 7,
      target_amount: 10000000,
      current_savings: 1500000,
      monthly_contribution: 40000,
      risk_profile: "Moderate",
      age: 30,
    },
  });

  const onSubmit = handleSubmit((values) => mutation.mutate(values));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Life Event Advisor</h1>
      <MultiStepForm
        steps={[
          { title: "Pick Event", description: "Choose your milestone", icon: <span>1</span> },
          { title: "Event Details", description: "Target and timeline", icon: <span>2</span> },
        ]}
        currentStep={step}
        onNext={() => setStep(1)}
        onBack={() => setStep(0)}
        onSubmit={onSubmit}
        isLoading={mutation.isPending}
      >
        {step === 0 ? (
          <div className="grid gap-3 md:grid-cols-3">
            {events.map((event) => (
              <button
                key={event.label}
                type="button"
                className={`rounded-xl border p-4 text-left ${watch("event_type") === event.label ? "border-emerald bg-emerald/10" : ""}`}
                onClick={() => setValue("event_type", event.label)}
              >
                <p className="text-2xl">{event.emoji}</p>
                <p className="mt-2 font-medium">{event.label}</p>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {watch("event_type") === "Buying a Home" ? (
              <>
                <label className="space-y-1 text-sm">
                  Target City
                  <select className="h-10 w-full rounded-md border bg-background px-3">
                    <option>Mumbai</option>
                    <option>Bengaluru</option>
                    <option>Delhi</option>
                    <option>Pune</option>
                  </select>
                </label>
                <RupeeInput label="Property Value" value={watch("target_amount")} onChange={(n) => setValue("target_amount", n)} />
                <div className="space-y-2 md:col-span-2">
                  <p className="text-sm">Down payment %: 20%</p>
                  <Slider min={10} max={50} value={[20]} onValueChange={() => undefined} />
                </div>
              </>
            ) : null}
            <div className="space-y-2 md:col-span-2">
              <p className="text-sm">Timeline: {watch("timeline_years")} years</p>
              <Slider min={1} max={25} value={[watch("timeline_years")]} onValueChange={(v) => setValue("timeline_years", v[0])} />
            </div>
            <RupeeInput label="Current Savings" value={watch("current_savings")} onChange={(n) => setValue("current_savings", n)} />
            <RupeeInput label="Monthly Contribution" value={watch("monthly_contribution")} onChange={(n) => setValue("monthly_contribution", n)} />
            <div>
              <p className="text-sm font-medium">Risk Profile</p>
              <div className="mt-2 flex gap-2">
                {(["Conservative", "Moderate", "Aggressive"] as const).map((risk) => (
                  <button key={risk} type="button" className={`rounded-md border px-3 py-2 text-sm ${watch("risk_profile") === risk ? "border-emerald bg-emerald/10" : ""}`} onClick={() => setValue("risk_profile", risk)}>{risk}</button>
                ))}
              </div>
            </div>
            <label className="space-y-1 text-sm">
              Age
              <input className="h-10 w-full rounded-md border px-3" type="number" value={watch("age")} onChange={(event) => setValue("age", Number(event.target.value))} />
            </label>
          </div>
        )}
      </MultiStepForm>

      {mutation.data ? (
        <ToolResultCard title="Life Event Plan" subtitle={watch("event_type") + " roadmap"}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border p-4"><p className="text-sm text-muted-foreground">Required Corpus</p><p className="text-2xl font-bold">{formatRupee(mutation.data.corpus_needed)}</p></div>
            <div className="rounded-lg border p-4"><p className="text-sm text-muted-foreground">Monthly SIP</p><p className="text-2xl font-bold">{formatRupee(mutation.data.monthly_sip)}</p></div>
            <div className="rounded-lg border p-4 md:col-span-2">
              <p className="mb-2 text-sm text-muted-foreground">Suggested Instruments</p>
              <div className="flex flex-wrap gap-2">
                {mutation.data.recommended_instruments.map((instrument) => (
                  <span key={instrument} className="rounded-full bg-emerald/10 px-3 py-1 text-sm text-emerald">{instrument}</span>
                ))}
              </div>
            </div>
            <div className="rounded-lg border p-4 md:col-span-2">
              <p className="text-sm">Feasibility Score: {mutation.data.feasibility_score}/100</p>
              <div className="mt-2 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-emerald" style={{ width: `${mutation.data.feasibility_score}%` }} /></div>
            </div>
          </div>
          <div className="mt-4"><AICommentaryBox commentary={mutation.data.ai_commentary} isLoading={mutation.isPending} /></div>
        </ToolResultCard>
      ) : null}
    </div>
  );
}
