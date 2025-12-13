import { useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { 
  User,
  Shield,
  Link,
  Key,
  Save,
  HelpCircle,
  BookOpen,
  Zap,
  FileText,
  DollarSign,
  Target
} from "lucide-react";

const Settings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      toast({
        title: "Settings Saved",
        description: "Your preferences have been updated.",
      });
      setSaving(false);
    }, 1000);
  };

  return (
    <MainLayout>
      <div className="p-6 lg:p-8 max-w-4xl">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold mb-1">
            <span className="text-gradient-primary">Settings</span>
          </h1>
          <p className="text-muted-foreground">
            Configure your FreelanceGuard preferences
          </p>
        </header>

        <div className="space-y-8">
          {/* Profile Section */}
          <section className="glass-card p-6 rounded-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold">Profile</h2>
                <p className="text-sm text-muted-foreground">Your personal information</p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Full Name</label>
                <Input defaultValue={user?.name || ''} className="bg-secondary/50" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Email</label>
                <Input defaultValue={user?.email || ''} className="bg-secondary/50" readOnly />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Business Name</label>
                <Input defaultValue={user?.businessName || `${user?.name || 'Your'} Studio`} className="bg-secondary/50" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Timezone</label>
                <Input defaultValue="Asia/Kolkata (IST)" className="bg-secondary/50" />
              </div>
            </div>
          </section>

          {/* How to Use - Help Section */}
          <section className="glass-card p-6 rounded-xl border-2 border-primary/30">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <HelpCircle className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold">How to Use FreelanceGuard</h2>
                <p className="text-sm text-muted-foreground">Quick guide to get started</p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="p-4 rounded-lg bg-secondary/30 border border-border/50">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-5 h-5 text-primary" />
                  <h3 className="font-medium">Legal Sentinel</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-2">AI contract analyzer</p>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>• Go to <strong>Contracts</strong> page</li>
                  <li>• Upload a contract PDF</li>
                  <li>• AI analyzes risks instantly</li>
                  <li>• Review recommendations</li>
                </ul>
              </div>
              <div className="p-4 rounded-lg bg-secondary/30 border border-border/50">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="w-5 h-5 text-success" />
                  <h3 className="font-medium">Finance Bulldog</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-2">Automated collections</p>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>• Go to <strong>Invoices</strong> page</li>
                  <li>• Add your invoices</li>
                  <li>• Set due dates</li>
                  <li>• AI sends reminders automatically</li>
                </ul>
              </div>
              <div className="p-4 rounded-lg bg-secondary/30 border border-border/50">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-5 h-5 text-warning" />
                  <h3 className="font-medium">Scope Watchdog</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-2">Scope creep detection</p>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>• Connect Slack/Email</li>
                  <li>• AI monitors conversations</li>
                  <li>• Alerts on scope changes</li>
                  <li>• Auto-drafts change orders</li>
                </ul>
              </div>
              <div className="p-4 rounded-lg bg-secondary/30 border border-border/50">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-5 h-5 text-accent" />
                  <h3 className="font-medium">Dashboard</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-2">Mission Control center</p>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>• View all metrics at a glance</li>
                  <li>• See agent activity feed</li>
                  <li>• Track receivables & risks</li>
                  <li>• Review pending actions</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Agent Preferences */}
          <section className="glass-card p-6 rounded-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center">
                <Shield className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h2 className="font-semibold">Agent Preferences</h2>
                <p className="text-sm text-muted-foreground">Configure your AI agents behavior</p>
              </div>
            </div>
            <div className="space-y-4">
              {[
                { title: "Auto-negotiate contracts", desc: "Allow Legal Sentinel to respond to negotiations", enabled: true },
                { title: "Auto-send payment reminders", desc: "Finance Bulldog sends reminders automatically", enabled: true },
                { title: "Voice call escalation", desc: "Enable AI voice calls for overdue invoices", enabled: false },
                { title: "Scope creep alerts", desc: "Get notified when Watchdog detects scope changes", enabled: true },
              ].map((pref, i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium">{pref.title}</p>
                    <p className="text-sm text-muted-foreground">{pref.desc}</p>
                  </div>
                  <Switch defaultChecked={pref.enabled} />
                </div>
              ))}
            </div>
          </section>

          {/* Legal Playbook */}
          <section className="glass-card p-6 rounded-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-warning/20 flex items-center justify-center">
                <Key className="w-5 h-5 text-warning" />
              </div>
              <div>
                <h2 className="font-semibold">Freelancer Playbook</h2>
                <p className="text-sm text-muted-foreground">Your non-negotiable terms</p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">
                  Maximum Payment Terms
                </label>
                <Input defaultValue="Net-30" className="bg-secondary/50" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">
                  Minimum Deposit %
                </label>
                <Input defaultValue="25%" className="bg-secondary/50" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">
                  Liability Cap
                </label>
                <Input defaultValue="Total Contract Value" className="bg-secondary/50" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">
                  IP Transfer Terms
                </label>
                <Input defaultValue="Only upon full payment" className="bg-secondary/50" />
              </div>
            </div>
          </section>

          {/* Integrations */}
          <section className="glass-card p-6 rounded-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
                <Link className="w-5 h-5 text-success" />
              </div>
              <div>
                <h2 className="font-semibold">Integrations</h2>
                <p className="text-sm text-muted-foreground">Connect your tools</p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {[
                { name: "Gmail", connected: true },
                { name: "Slack", connected: false },
                { name: "Stripe", connected: true },
                { name: "Make.com", connected: true },
              ].map((int, i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <span className="font-medium">{int.name}</span>
                  <Button 
                    variant={int.connected ? "outline" : "default"} 
                    size="sm"
                  >
                    {int.connected ? "Connected" : "Connect"}
                  </Button>
                </div>
              ))}
            </div>
          </section>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default Settings;
