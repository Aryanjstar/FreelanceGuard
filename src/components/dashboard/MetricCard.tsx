import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  variant?: "default" | "primary" | "warning" | "success" | "accent";
}

const variantStyles = {
  default: {
    iconBg: "bg-secondary",
    iconColor: "text-foreground",
    glow: "",
  },
  primary: {
    iconBg: "bg-primary/20",
    iconColor: "text-primary",
    glow: "glow-primary",
  },
  warning: {
    iconBg: "bg-warning/20",
    iconColor: "text-warning",
    glow: "glow-warning",
  },
  success: {
    iconBg: "bg-success/20",
    iconColor: "text-success",
    glow: "glow-success",
  },
  accent: {
    iconBg: "bg-accent/20",
    iconColor: "text-accent",
    glow: "glow-accent",
  },
};

export function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = "default",
}: MetricCardProps) {
  const styles = variantStyles[variant];

  return (
    <div className="glass-card p-5 rounded-xl hover:border-primary/30 transition-all duration-300 group">
      <div className="flex items-start justify-between mb-4">
        <div className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300",
          styles.iconBg,
          "group-hover:" + styles.glow
        )}>
          <Icon className={cn("w-6 h-6", styles.iconColor)} />
        </div>
        {trend && (
          <div className={cn(
            "text-xs font-mono px-2 py-1 rounded-md",
            trend.isPositive ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
          )}>
            {trend.isPositive ? "+" : ""}{trend.value}%
          </div>
        )}
      </div>
      <div>
        <p className="text-muted-foreground text-sm mb-1">{title}</p>
        <p className="text-3xl font-bold font-mono tracking-tight">{value}</p>
        {subtitle && (
          <p className="text-muted-foreground text-xs mt-1">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
