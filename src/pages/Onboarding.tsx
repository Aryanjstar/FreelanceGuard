import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, Building, Clock, FileText, ChevronRight, Loader2, CheckCircle } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    businessName: '',
    timezone: 'Asia/Kolkata',
    visaStatus: '',
    maxPaymentTerms: 'Net-30',
    minDeposit: 25,
    liabilityCap: 'Total Contract Value',
    ipTransferTerms: 'Only upon full payment'
  });

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/auth/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          playbook: {
            maxPaymentTerms: formData.maxPaymentTerms,
            minDeposit: formData.minDeposit,
            liabilityCap: formData.liabilityCap,
            ipTransferTerms: formData.ipTransferTerms
          },
          onboardingCompleted: true
        })
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('user', JSON.stringify(data.user));
        setStep(4); // Success step
        setTimeout(() => navigate('/'), 2000);
      }
    } catch (error) {
      console.error('Onboarding failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 cyber-grid opacity-20" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-3xl" />

      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`w-3 h-3 rounded-full transition-all ${
              s <= step ? 'bg-primary scale-110' : 'bg-muted'
            }`}
          />
        ))}
      </div>

      <Card className="glass-card w-full max-w-lg border-border/50">
        {step === 1 && (
          <>
            <CardHeader className="text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Building className="w-7 h-7 text-background" />
              </div>
              <CardTitle className="text-2xl">Tell us about yourself</CardTitle>
              <CardDescription>
                Help us personalize your AI agents
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="businessName">Business Name</Label>
                <Input
                  id="businessName"
                  placeholder="e.g., Freelance Pro Studios"
                  value={formData.businessName}
                  onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={formData.timezone}
                  onValueChange={(value) => setFormData({ ...formData, timezone: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Asia/Kolkata">Asia/Kolkata (IST)</SelectItem>
                    <SelectItem value="America/New_York">America/New_York (EST)</SelectItem>
                    <SelectItem value="America/Los_Angeles">America/Los_Angeles (PST)</SelectItem>
                    <SelectItem value="Europe/London">Europe/London (GMT)</SelectItem>
                    <SelectItem value="Asia/Singapore">Asia/Singapore (SGT)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="visaStatus">Visa Status (Optional)</Label>
                <Select
                  value={formData.visaStatus}
                  onValueChange={(value) => setFormData({ ...formData, visaStatus: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select if applicable" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="citizen">Citizen / Permanent Resident</SelectItem>
                    <SelectItem value="f1">F-1 Student Visa</SelectItem>
                    <SelectItem value="h1b">H-1B Work Visa</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Helps our AI ensure compliance with work restrictions
                </p>
              </div>

              <Button className="w-full mt-4" onClick={() => setStep(2)}>
                Continue
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </CardContent>
          </>
        )}

        {step === 2 && (
          <>
            <CardHeader className="text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-gradient-to-br from-warning to-orange-500 flex items-center justify-center">
                <FileText className="w-7 h-7 text-background" />
              </div>
              <CardTitle className="text-2xl">Your Legal Playbook</CardTitle>
              <CardDescription>
                Set your non-negotiables for the Legal Sentinel
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Maximum Payment Terms</Label>
                <Select
                  value={formData.maxPaymentTerms}
                  onValueChange={(value) => setFormData({ ...formData, maxPaymentTerms: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Immediate">Immediate (Upon Delivery)</SelectItem>
                    <SelectItem value="Net-15">Net-15 (15 days)</SelectItem>
                    <SelectItem value="Net-30">Net-30 (30 days)</SelectItem>
                    <SelectItem value="Net-45">Net-45 (45 days)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Minimum Deposit %</Label>
                <Select
                  value={formData.minDeposit.toString()}
                  onValueChange={(value) => setFormData({ ...formData, minDeposit: parseInt(value) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">No deposit required</SelectItem>
                    <SelectItem value="25">25% upfront</SelectItem>
                    <SelectItem value="50">50% upfront</SelectItem>
                    <SelectItem value="100">100% upfront</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Liability Cap</Label>
                <Select
                  value={formData.liabilityCap}
                  onValueChange={(value) => setFormData({ ...formData, liabilityCap: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Total Contract Value">Total Contract Value</SelectItem>
                    <SelectItem value="2x Contract Value">2x Contract Value</SelectItem>
                    <SelectItem value="$10,000 Cap">$10,000 Fixed Cap</SelectItem>
                    <SelectItem value="$50,000 Cap">$50,000 Fixed Cap</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 mt-4">
                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button className="flex-1" onClick={() => setStep(3)}>
                  Continue
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </>
        )}

        {step === 3 && (
          <>
            <CardHeader className="text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-gradient-to-br from-success to-emerald-500 flex items-center justify-center">
                <Shield className="w-7 h-7 text-background" />
              </div>
              <CardTitle className="text-2xl">IP & Work Protection</CardTitle>
              <CardDescription>
                Configure your intellectual property preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>IP Transfer Terms</Label>
                <Select
                  value={formData.ipTransferTerms}
                  onValueChange={(value) => setFormData({ ...formData, ipTransferTerms: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Only upon full payment">Only upon full payment</SelectItem>
                    <SelectItem value="Upon milestone completion">Upon milestone completion</SelectItem>
                    <SelectItem value="Immediate">Immediate transfer</SelectItem>
                    <SelectItem value="License only">License only (retain ownership)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="p-4 rounded-lg bg-muted/50 space-y-2">
                <h4 className="font-medium text-sm">Your AI Agents will:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Flag contracts with terms worse than your playbook</li>
                  <li>• Auto-negotiate towards your preferred terms</li>
                  <li>• Alert you when scope creep is detected</li>
                  <li>• Chase overdue invoices automatically</li>
                </ul>
              </div>

              <div className="flex gap-2 mt-4">
                <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button className="flex-1" onClick={handleSubmit} disabled={loading}>
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      Complete Setup
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </>
        )}

        {step === 4 && (
          <>
            <CardHeader className="text-center py-8">
              <CheckCircle className="w-16 h-16 mx-auto text-success mb-4" />
              <CardTitle className="text-2xl">You're All Set!</CardTitle>
              <CardDescription>
                Your AI agents are ready to protect your business
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-sm text-muted-foreground">
                Redirecting to your dashboard...
              </p>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}

