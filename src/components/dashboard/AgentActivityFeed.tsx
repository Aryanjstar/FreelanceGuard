import { cn } from "@/lib/utils";
import { Shield, Eye, DollarSign, AlertTriangle, CheckCircle2, Clock, Zap, XCircle } from "lucide-react";
import { ActivityLog } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";

interface AgentActivityFeedProps {
  activities?: ActivityLog[];
}

const agentConfig = {
  sentinel: {
    name: "Legal Sentinel",
    icon: Shield,
    color: "text-primary",
    bgColor: "bg-primary/20",
  },
  watchdog: {
    name: "Scope Watchdog",
    icon: Eye,
    color: "text-accent",
    bgColor: "bg-accent/20",
  },
  bulldog: {
    name: "Finance Bulldog",
    icon: DollarSign,
    color: "text-success",
    bgColor: "bg-success/20",
  },
};

const statusConfig = {
  success: { icon: CheckCircle2, color: "text-success" },
  warning: { icon: AlertTriangle, color: "text-warning" },
  pending: { icon: Clock, color: "text-muted-foreground" },
  active: { icon: Zap, color: "text-primary" },
  failed: { icon: XCircle, color: "text-destructive" },
};

// Default mock data when no activities provided
const defaultActivities = [
  {
    _id: "1",
    agent: "sentinel" as const,
    action: "Analyzing contract terms",
    target: "TechCorp MSA",
    status: "active" as const,
    createdAt: new Date().toISOString(),
  },
  {
    _id: "2",
    agent: "bulldog" as const,
    action: "Sent payment reminder",
    target: "Invoice #1042",
    status: "success" as const,
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
  },
  {
    _id: "3",
    agent: "watchdog" as const,
    action: "Detected scope creep",
    target: "Slack: #project-alpha",
    status: "warning" as const,
    createdAt: new Date(Date.now() - 32 * 60 * 1000).toISOString(),
  },
  {
    _id: "4",
    agent: "sentinel" as const,
    action: "Risk assessment complete",
    target: "StartupXYZ Contract",
    status: "success" as const,
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  },
  {
    _id: "5",
    agent: "bulldog" as const,
    action: "Voice call scheduled",
    target: "Client: Acme Inc",
    status: "pending" as const,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
];

export function AgentActivityFeed({ activities }: AgentActivityFeedProps) {
  const displayActivities = activities?.length ? activities : defaultActivities;

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      <div className="p-4 border-b border-border/50 flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2">
          <Zap className="w-4 h-4 text-primary" />
          Agent Activity Feed
        </h3>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
          <span className="text-xs text-muted-foreground">Live</span>
        </div>
      </div>
      <div className="divide-y divide-border/30 max-h-[400px] overflow-y-auto">
        {displayActivities.map((activity, index) => {
          const agent = agentConfig[activity.agent];
          const status = statusConfig[activity.status];
          const AgentIcon = agent.icon;
          const StatusIcon = status.icon;

          const timeAgo = activity.createdAt 
            ? formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })
            : 'just now';

          return (
            <div
              key={activity._id}
              className={cn(
                "p-4 hover:bg-secondary/30 transition-colors duration-200",
                index === 0 && "bg-primary/5"
              )}
              style={{
                animationDelay: `${index * 100}ms`,
              }}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0",
                  agent.bgColor
                )}>
                  <AgentIcon className={cn("w-5 h-5", agent.color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={cn("text-xs font-medium", agent.color)}>
                      {agent.name}
                    </span>
                    <StatusIcon className={cn("w-3 h-3", status.color)} />
                  </div>
                  <p className="text-sm text-foreground truncate">
                    {activity.action}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted-foreground font-mono truncate">
                      {activity.target}
                    </span>
                    <span className="text-xs text-muted-foreground">•</span>
                    <span className="text-xs text-muted-foreground">
                      {timeAgo}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
