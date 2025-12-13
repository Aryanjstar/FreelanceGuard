import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { AgentActivityFeed } from "@/components/dashboard/AgentActivityFeed";
import { RiskGauge } from "@/components/dashboard/RiskGauge";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { 
  DollarSign, 
  FileText, 
  AlertTriangle, 
  TrendingUp,
  Bell,
  User,
  RefreshCw,
  Zap,
  Database
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { dashboardApi, DashboardMetrics } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const { toast } = useToast();

  const fetchMetrics = async () => {
    setLoading(true);
    const { data, error } = await dashboardApi.getMetrics();
    if (data) {
      setMetrics(data);
    } else if (error) {
      console.error('Failed to fetch metrics:', error);
    }
    setLoading(false);
  };

  const seedDemoData = async () => {
    setSeeding(true);
    const { data, error } = await dashboardApi.seedDemo();
    if (data?.success) {
      toast({
        title: "Demo Data Loaded",
        description: "Sample contracts, invoices, and negotiations have been created.",
      });
      fetchMetrics();
    } else {
      toast({
        title: "Error",
        description: error || "Failed to seed demo data",
        variant: "destructive",
      });
    }
    setSeeding(false);
  };

  useEffect(() => {
    fetchMetrics();
    // Poll for updates every 10 seconds
    const interval = setInterval(fetchMetrics, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-1">
              Mission <span className="text-gradient-primary">Control</span>
            </h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Your autonomous RevOps command center
            </p>
          </div>
          <div className="flex items-center gap-2 md:gap-3 flex-wrap">
            <Button 
              variant="outline" 
              size="sm" 
              className="gap-2 text-xs md:text-sm"
              onClick={seedDemoData}
              disabled={seeding}
            >
              <Database className="w-4 h-4" />
              <span className="hidden sm:inline">{seeding ? "Loading..." : "Load Demo Data"}</span>
              <span className="sm:hidden">{seeding ? "..." : "Demo"}</span>
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={fetchMetrics}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button variant="outline" size="icon" className="relative">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full text-[10px] flex items-center justify-center font-bold">
                {metrics?.atRiskContracts || 0}
              </span>
            </Button>
            <Button variant="outline" size="icon">
              <User className="w-5 h-5" />
            </Button>
          </div>
        </header>

        {/* Connection Status Banner */}
        <div className="mb-6 p-3 rounded-lg bg-primary/10 border border-primary/30 flex items-center gap-3">
          <Zap className="w-5 h-5 text-primary" />
          <div className="flex-1">
            <p className="text-sm font-medium">AI Agents Connected via Make.com</p>
            <p className="text-xs text-muted-foreground">
              Legal Sentinel • Scope Watchdog • Finance Bulldog — All systems operational
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-xs text-success font-medium">Live</span>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <MetricCard
            title="Total Receivables"
            value={metrics ? `$${metrics.totalReceivables.toLocaleString()}` : "$--"}
            subtitle={`From ${metrics?.activeContracts || 0} active contracts`}
            icon={DollarSign}
            variant="primary"
            trend={{ value: 12, isPositive: true }}
          />
          <MetricCard
            title="Active Contracts"
            value={metrics?.activeContracts?.toString() || "--"}
            subtitle={`${metrics?.pendingReview || 0} pending review`}
            icon={FileText}
            variant="accent"
          />
          <MetricCard
            title="Overdue Amount"
            value={metrics ? `$${metrics.overdueAmount.toLocaleString()}` : "$--"}
            subtitle={`${metrics?.atRiskContracts || 0} at risk`}
            icon={AlertTriangle}
            variant="warning"
            trend={{ value: -8, isPositive: true }}
          />
          <MetricCard
            title="Collection Rate"
            value={metrics?.collectionRate || "--%"}
            subtitle="Last 30 days"
            icon={TrendingUp}
            variant="success"
            trend={{ value: 5, isPositive: true }}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Revenue Chart - Takes 2 columns */}
          <div className="lg:col-span-2">
            <RevenueChart />
          </div>
          
          {/* Risk Gauges */}
          <div className="space-y-4">
            <RiskGauge score={metrics?.avgRiskScore || 0} label="Average Risk Score" />
            <div className="grid grid-cols-2 gap-4">
              <div className="glass-card p-4 rounded-xl text-center">
                <p className="text-xs text-muted-foreground mb-1">Negotiations</p>
                <p className="text-2xl font-bold font-mono text-primary">
                  {metrics?.activeNegotiations || 0}
                </p>
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
              <div className="glass-card p-4 rounded-xl text-center">
                <p className="text-xs text-muted-foreground mb-1">Win Rate</p>
                <p className="text-2xl font-bold font-mono text-success">
                  {metrics?.negotiationWinRate || "0%"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AgentActivityFeed activities={metrics?.recentActivities} />
          
          {/* Quick Actions */}
          <div className="glass-card p-6 rounded-xl">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              Pending Actions
            </h3>
            <div className="space-y-3">
              {[
                { title: "Review TechCorp Contract", agent: "Sentinel", urgency: "high", path: "/contracts" },
                { title: "Approve collection email for Invoice #1041", agent: "Bulldog", urgency: "medium", path: "/invoices" },
                { title: "Confirm scope change response", agent: "Watchdog", urgency: "low", path: "/negotiations" },
              ].map((action, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      action.urgency === "high" ? "bg-destructive" :
                      action.urgency === "medium" ? "bg-warning" : "bg-success"
                    }`} />
                    <div>
                      <p className="text-sm font-medium">{action.title}</p>
                      <p className="text-xs text-muted-foreground">via {action.agent}</p>
                    </div>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => window.location.href = action.path}
                  >
                    Review
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Make.com Integration Info */}
        <div className="mt-8 glass-card p-6 rounded-xl">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Make.com Webhook Endpoints
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div className="p-3 bg-secondary/30 rounded-lg">
              <p className="font-mono text-xs text-primary mb-1">POST /api/webhooks/contract-analyzed</p>
              <p className="text-muted-foreground text-xs">Receives AI contract analysis results</p>
            </div>
            <div className="p-3 bg-secondary/30 rounded-lg">
              <p className="font-mono text-xs text-primary mb-1">POST /api/webhooks/invoice-chased</p>
              <p className="text-muted-foreground text-xs">Updates invoice chase status</p>
            </div>
            <div className="p-3 bg-secondary/30 rounded-lg">
              <p className="font-mono text-xs text-primary mb-1">POST /api/webhooks/scope-analyzed</p>
              <p className="text-muted-foreground text-xs">Logs scope creep detection events</p>
            </div>
            <div className="p-3 bg-secondary/30 rounded-lg">
              <p className="font-mono text-xs text-primary mb-1">POST /api/webhooks/negotiation-update</p>
              <p className="text-muted-foreground text-xs">Updates negotiation progress</p>
            </div>
            <div className="p-3 bg-secondary/30 rounded-lg">
              <p className="font-mono text-xs text-primary mb-1">POST /api/webhooks/payment-received</p>
              <p className="text-muted-foreground text-xs">Marks invoice as paid</p>
            </div>
            <div className="p-3 bg-secondary/30 rounded-lg">
              <p className="font-mono text-xs text-accent mb-1">GET /api/dashboard/metrics</p>
              <p className="text-muted-foreground text-xs">Fetch all dashboard metrics</p>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default Index;
