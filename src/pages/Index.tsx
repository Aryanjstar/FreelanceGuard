import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  RefreshCw,
  Zap,
  Database,
  Settings,
  LogOut
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { dashboardApi, DashboardMetrics } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const Index = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const fetchMetrics = async (showToast = false) => {
    if (!initialLoad) setLoading(true);
    const { data, error } = await dashboardApi.getMetrics();
    if (data) {
      setMetrics(data);
      if (showToast) {
        toast({
          title: "Data Refreshed",
          description: "Dashboard metrics have been updated.",
        });
      }
    } else if (error) {
      console.error('Failed to fetch metrics:', error);
    }
    setLoading(false);
    setInitialLoad(false);
  };

  const seedDemoData = async () => {
    setSeeding(true);
    const { data, error } = await dashboardApi.seedDemo();
    if (data?.success) {
      toast({
        title: "Demo Data Loaded",
        description: "Sample contracts, invoices, and negotiations have been created.",
      });
      await fetchMetrics();
    } else {
      toast({
        title: "Error",
        description: error || "Failed to seed demo data",
        variant: "destructive",
      });
    }
    setSeeding(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Auto-load demo data if metrics are empty
  useEffect(() => {
    const loadInitialData = async () => {
      const { data } = await dashboardApi.getMetrics();
      if (data) {
        setMetrics(data);
        // If no contracts, auto-seed demo data for better UX
        if (data.activeContracts === 0) {
          await dashboardApi.seedDemo();
          const { data: newData } = await dashboardApi.getMetrics();
          if (newData) setMetrics(newData);
        }
      }
      setLoading(false);
      setInitialLoad(false);
    };
    
    loadInitialData();
    
    // Poll for updates every 30 seconds
    const interval = setInterval(() => fetchMetrics(), 30000);
    return () => clearInterval(interval);
  }, []);

  const notifications = [
    { id: 1, title: "Contract Risk Alert", desc: "TechCorp MSA has high-risk clauses", time: "2m ago", type: "warning" },
    { id: 2, title: "Payment Received", desc: "Invoice #1039 paid - $2,500", time: "1h ago", type: "success" },
    { id: 3, title: "Scope Change Detected", desc: "Client requested additional features", time: "3h ago", type: "info" },
  ];

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-1">
              Mission <span className="text-gradient-primary">Control</span>
            </h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Welcome back, {user?.name?.split(' ')[0] || 'there'}! Your AI agents are working.
            </p>
          </div>
          <div className="flex items-center gap-2 md:gap-3 flex-wrap">
            <Button 
              variant="outline" 
              size="sm" 
              className="gap-2 text-xs md:text-sm transition-all duration-200 hover:scale-105"
              onClick={seedDemoData}
              disabled={seeding}
            >
              <Database className={`w-4 h-4 ${seeding ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{seeding ? "Loading..." : "Load Demo Data"}</span>
              <span className="sm:hidden">{seeding ? "..." : "Demo"}</span>
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => fetchMetrics(true)}
              disabled={loading}
              className="transition-all duration-200 hover:scale-105"
            >
              <RefreshCw className={`w-4 h-4 transition-transform duration-500 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            
            {/* Notification Bell */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon" className="relative transition-all duration-200 hover:scale-105">
                  <Bell className="w-5 h-5" />
                  {(metrics?.atRiskContracts || 0) > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full text-[10px] flex items-center justify-center font-bold animate-pulse">
                      {metrics?.atRiskContracts || 0}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0" align="end">
                <div className="p-4 border-b border-border">
                  <h4 className="font-semibold">Notifications</h4>
                  <p className="text-xs text-muted-foreground">Your recent alerts and updates</p>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.map((notif) => (
                    <div key={notif.id} className="p-4 border-b border-border/50 hover:bg-secondary/50 transition-colors cursor-pointer">
                      <div className="flex items-start gap-3">
                        <div className={`w-2 h-2 rounded-full mt-2 ${
                          notif.type === 'warning' ? 'bg-warning' : 
                          notif.type === 'success' ? 'bg-success' : 'bg-primary'
                        }`} />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{notif.title}</p>
                          <p className="text-xs text-muted-foreground">{notif.desc}</p>
                          <p className="text-xs text-muted-foreground mt-1">{notif.time}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-3 text-center border-t border-border">
                  <Button variant="ghost" size="sm" className="text-xs">View All Notifications</Button>
                </div>
              </PopoverContent>
            </Popover>
            
            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-full transition-all duration-200 hover:scale-105">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={user?.picture} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                      {getInitials(user?.name || 'User')}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium">{user?.name}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/settings')} className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive cursor-pointer">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Connection Status Banner */}
        <div className="p-3 rounded-lg bg-primary/10 border border-primary/30 flex items-center gap-3 animate-slide-in" style={{ animationDelay: '0.1s' }}>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="animate-slide-in" style={{ animationDelay: '0.15s' }}>
            <MetricCard
              title="Total Receivables"
              value={metrics ? `$${metrics.totalReceivables.toLocaleString()}` : "$--"}
              subtitle={`From ${metrics?.activeContracts || 0} active contracts`}
              icon={DollarSign}
              variant="primary"
              trend={{ value: 12, isPositive: true }}
            />
          </div>
          <div className="animate-slide-in" style={{ animationDelay: '0.2s' }}>
            <MetricCard
              title="Active Contracts"
              value={metrics?.activeContracts?.toString() || "--"}
              subtitle={`${metrics?.pendingReview || 0} pending review`}
              icon={FileText}
              variant="accent"
            />
          </div>
          <div className="animate-slide-in" style={{ animationDelay: '0.25s' }}>
            <MetricCard
              title="Overdue Amount"
              value={metrics ? `$${metrics.overdueAmount.toLocaleString()}` : "$--"}
              subtitle={`${metrics?.atRiskContracts || 0} at risk`}
              icon={AlertTriangle}
              variant="warning"
              trend={{ value: -8, isPositive: true }}
            />
          </div>
          <div className="animate-slide-in" style={{ animationDelay: '0.3s' }}>
            <MetricCard
              title="Collection Rate"
              value={metrics?.collectionRate || "--%"}
              subtitle="Last 30 days"
              icon={TrendingUp}
              variant="success"
              trend={{ value: 5, isPositive: true }}
            />
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-slide-in" style={{ animationDelay: '0.35s' }}>
          {/* Revenue Chart - Takes 2 columns */}
          <div className="lg:col-span-2">
            <RevenueChart />
          </div>
          
          {/* Risk Gauges */}
          <div className="space-y-4">
            <RiskGauge score={metrics?.avgRiskScore || 0} label="Average Risk Score" />
            <div className="grid grid-cols-2 gap-4">
              <div className="glass-card p-4 rounded-xl text-center hover:scale-105 transition-transform duration-200">
                <p className="text-xs text-muted-foreground mb-1">Negotiations</p>
                <p className="text-2xl font-bold font-mono text-primary">
                  {metrics?.activeNegotiations || 0}
                </p>
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
              <div className="glass-card p-4 rounded-xl text-center hover:scale-105 transition-transform duration-200">
                <p className="text-xs text-muted-foreground mb-1">Win Rate</p>
                <p className="text-2xl font-bold font-mono text-success">
                  {metrics?.negotiationWinRate || "0%"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-slide-in" style={{ animationDelay: '0.4s' }}>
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
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-all duration-200 hover:scale-[1.02] cursor-pointer"
                  onClick={() => navigate(action.path)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      action.urgency === "high" ? "bg-destructive animate-pulse" :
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
                    className="transition-all duration-200 hover:scale-105"
                  >
                    Review
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default Index;
