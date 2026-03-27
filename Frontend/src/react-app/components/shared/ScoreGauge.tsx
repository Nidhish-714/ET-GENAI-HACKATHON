import { useEffect, useMemo, useState } from "react";
import { scoreToGrade } from "@/react-app/utils/format";

interface ScoreGaugeProps {
  score: number;
  size?: "sm" | "md" | "lg";
}

const sizeMap = {
  sm: 120,
  md: 180,
  lg: 240,
};

function colorByScore(score: number) {
  if (score <= 40) return "#ef4444";
  if (score <= 60) return "#f59e0b";
  if (score <= 80) return "#3b82f6";
  return "#10b981";
}

export default function ScoreGauge({ score, size = "md" }: ScoreGaugeProps) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const dimensions = sizeMap[size];
  const radius = dimensions / 2 - 14;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setAnimatedScore(score));
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const strokeDashoffset = useMemo(
    () => circumference - (animatedScore / 100) * circumference,
    [animatedScore, circumference]
  );

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={dimensions} height={dimensions} className="-rotate-90">
        <circle
          cx={dimensions / 2}
          cy={dimensions / 2}
          r={radius}
          stroke="#e5e7eb"
          strokeWidth="12"
          fill="none"
        />
        <circle
          cx={dimensions / 2}
          cy={dimensions / 2}
          r={radius}
          stroke={colorByScore(animatedScore)}
          strokeWidth="12"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-3xl font-bold">{Math.round(animatedScore)}</div>
        <div className="text-sm text-muted-foreground">{scoreToGrade(animatedScore)}</div>
      </div>
    </div>
  );
}
