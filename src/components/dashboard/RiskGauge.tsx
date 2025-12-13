import { cn } from "@/lib/utils";

interface RiskGaugeProps {
  score: number; // 0-100
  label: string;
}

export function RiskGauge({ score, label }: RiskGaugeProps) {
  const getColor = (score: number) => {
    if (score <= 30) return { color: "text-success", bg: "bg-success", glow: "shadow-[0_0_20px_hsl(142_76%_45%/0.4)]" };
    if (score <= 60) return { color: "text-warning", bg: "bg-warning", glow: "shadow-[0_0_20px_hsl(38_92%_50%/0.4)]" };
    return { color: "text-destructive", bg: "bg-destructive", glow: "shadow-[0_0_20px_hsl(0_84%_60%/0.4)]" };
  };

  const { color, bg, glow } = getColor(score);
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="glass-card p-6 rounded-xl flex flex-col items-center">
      <h3 className="text-sm text-muted-foreground mb-4">{label}</h3>
      <div className="relative w-32 h-32">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="hsl(var(--secondary))"
            strokeWidth="8"
          />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={cn("transition-all duration-1000 ease-out", color)}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className={cn(
            "w-20 h-20 rounded-full flex items-center justify-center",
            bg + "/20",
            glow
          )}>
            <span className={cn("text-3xl font-bold font-mono", color)}>
              {score}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-success" />
          Low
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-warning" />
          Med
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-destructive" />
          High
        </div>
      </div>
    </div>
  );
}
