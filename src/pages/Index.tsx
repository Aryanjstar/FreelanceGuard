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
  Settings,
  LogOut,
  HelpCircle,
  BookOpen,
  Shield,
  Target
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// Initial metrics state - loaded immediately for instant UX
const INITIAL_METRICS: DashboardMetrics = {
  totalReceivables: 1580320,
  overdueAmount: 501320,
  activeContracts: 5,
  atRiskContracts: 2,
  collectionRate: '87.5%',
  avgRiskScore: 48,
  activeNegotiations: 1,
  negotiationWinRate: '50%',
  pendingReview: 1,
  recentActivities: []
};

const Index = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics>(INITIAL_METRICS);
  const [loading, setLoading] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const fetchMetrics = async (showToast = false) => {
    setLoading(true);
    const { data } = await dashboardApi.getMetrics();
    if (data && data.activeContracts > 0) {
      setMetrics(data);
    }
    if (showToast) {
      toast({
        title: "Data Refreshed",
        description: "Dashboard metrics have been updated.",
      });
    }
    setLoading(false);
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

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(() => fetchMetrics(), 30000);
    return () => clearInterval(interval);
  }, []);

  const notifications = [
    { id: 1, title: "Contract Risk Alert", desc: "TechCorp MSA has high-risk clauses", time: "2m ago", type: "warning" },
    { id: 2, title: "Payment Received", desc: "Invoice #1039 paid - ₹2,08,000", time: "1h ago", type: "success" },
    { id: 3, title: "Scope Change Detected", desc: "Client requested additional features", time: "3h ago", type: "info" },
  ];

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
              Welcome back, {user?.name?.split(' ')[0] || 'there'}! Your AI agents are working.
            </p>
          </div>
          <div className="flex items-center gap-2 md:gap-3 flex-wrap">
            {/* Guide Button */}
            <Dialog open={showGuide} onOpenChange={setShowGuide}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">How to Use</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-primary" />
                    Beginner's Guide to FreelanceGuard
                  </DialogTitle>
                  <DialogDescription>
                    Learn how to use our AI agents to protect your revenue
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 mt-4">
                  <div className="p-4 rounded-lg bg-primary/10 border border-primary/30">
                    <div className="flex items-center gap-2 mb-2">
                      <Shield className="w-5 h-5 text-primary" />
                      <h3 className="font-semibold">Legal Sentinel</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">AI-powered contract analyzer</p>
                    <ol className="text-sm space-y-2 list-decimal list-inside">
                      <li>Go to <strong>Contracts</strong> page from sidebar</li>
                      <li>Click <strong>"Upload Contract"</strong> button</li>
                      <li>Upload your contract PDF/document</li>
                      <li>AI will analyze risks and red flags</li>
                      <li>Review recommendations before signing</li>
                    </ol>
                  </div>
                  
                  <div className="p-4 rounded-lg bg-success/10 border border-success/30">
                    <div className="flex items-center gap-2 mb-2">
                      <DollarSign className="w-5 h-5 text-success" />
                      <h3 className="font-semibold">Finance Bulldog</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">Automated payment collections</p>
                    <ol className="text-sm space-y-2 list-decimal list-inside">
                      <li>Go to <strong>Invoices</strong> page</li>
                      <li>Add your pending invoices</li>
                      <li>Set due dates and amounts</li>
                      <li>AI sends automated reminders</li>
                      <li>Track payment status in real-time</li>
                    </ol>
                  </div>
                  
                  <div className="p-4 rounded-lg bg-warning/10 border border-warning/30">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="w-5 h-5 text-warning" />
                      <h3 className="font-semibold">Scope Watchdog</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">Scope creep detection</p>
                    <ol className="text-sm space-y-2 list-decimal list-inside">
                      <li>Go to <strong>Negotiations</strong> page</li>
                      <li>Track active client conversations</li>
                      <li>AI monitors for scope changes</li>
                      <li>Get alerts when clients request extra work</li>
                      <li>Auto-draft change order proposals</li>
                    </ol>
                  </div>

                  <div className="p-4 rounded-lg bg-secondary border border-border">
                    <h3 className="font-semibold mb-2">🚀 Quick Tips</h3>
                    <ul className="text-sm space-y-2 list-disc list-inside text-muted-foreground">
                      <li>Check the <strong>Dashboard</strong> daily for agent activity</li>
                      <li>Configure preferences in <strong>Settings</strong></li>
                      <li>All agents work 24/7 automatically</li>
                      <li>Review pending actions in the sidebar</li>
                    </ul>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => fetchMetrics(true)}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            
            {/* Notification Bell */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon" className="relative">
                  <Bell className="w-5 h-5" />
                  {(metrics?.atRiskContracts || 0) > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full text-[10px] flex items-center justify-center font-bold">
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
              </PopoverContent>
            </Popover>
            
            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-full">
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
                <DropdownMenuItem onClick={() => setShowGuide(true)} className="cursor-pointer">
                  <BookOpen className="mr-2 h-4 w-4" />
                  How to Use
                </DropdownMenuItem>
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
        <div className="p-3 rounded-lg bg-primary/10 border border-primary/30 flex items-center gap-3">
          <Zap className="w-5 h-5 text-primary" />
          <div className="flex-1">
            <p className="text-sm font-medium">AI Agents Connected via Make.com</p>
            <p className="text-xs text-muted-foreground">
              Legal Sentinel • Scope Watchdog • Finance Bulldog — All systems operational
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-success" />
            <span className="text-xs text-success font-medium">Live</span>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Receivables"
            value={metrics ? `₹${(metrics.totalReceivables * 83).toLocaleString()}` : "₹0"}
            subtitle={`From ${metrics?.activeContracts || 0} active contracts`}
            icon={DollarSign}
            variant="primary"
            trend={{ value: 12, isPositive: true }}
          />
          <MetricCard
            title="Active Contracts"
            value={metrics?.activeContracts?.toString() || "0"}
            subtitle={`${metrics?.pendingReview || 0} pending review`}
            icon={FileText}
            variant="accent"
          />
          <MetricCard
            title="Overdue Amount"
            value={metrics ? `₹${(metrics.overdueAmount * 83).toLocaleString()}` : "₹0"}
            subtitle={`${metrics?.atRiskContracts || 0} at risk`}
            icon={AlertTriangle}
            variant="warning"
            trend={{ value: -8, isPositive: true }}
          />
          <MetricCard
            title="Collection Rate"
            value={metrics?.collectionRate || "0%"}
            subtitle="Last 30 days"
            icon={TrendingUp}
            variant="success"
            trend={{ value: 5, isPositive: true }}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
              <span className="w-2 h-2 rounded-full bg-accent" />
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
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors cursor-pointer"
                  onClick={() => navigate(action.path)}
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
                  <Button variant="outline" size="sm">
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
