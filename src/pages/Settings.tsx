import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { 
  User,
  Shield,
  Bell,
  Wallet,
  Link,
  Key,
  Save
} from "lucide-react";
import { cn } from "@/lib/utils";

const Settings = () => {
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
                <Input defaultValue="Alex Chen" className="bg-secondary/50" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Email</label>
                <Input defaultValue="alex@freelancer.com" className="bg-secondary/50" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Business Name</label>
                <Input defaultValue="Alex Chen Design Studio" className="bg-secondary/50" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Timezone</label>
                <Input defaultValue="Asia/Kolkata (IST)" className="bg-secondary/50" />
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
                    variant={int.connected ? "outline" : "glow"} 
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
            <Button variant="glow" className="gap-2">
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default Settings;
