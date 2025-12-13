import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Shield, 
  Zap, 
  Target, 
  DollarSign, 
  FileText, 
  TrendingUp,
  CheckCircle,
  ArrowRight,
  Github,
  Linkedin,
  Globe,
  Bot,
  Brain,
  Clock,
  Loader2
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export default function Landing() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [demoLoading, setDemoLoading] = useState(false);

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      
      if (data.token) {
        login(data.token, data.user);
        // Seed demo data
        try {
          await fetch(`${API_URL}/api/seed-demo`, { method: 'POST' });
        } catch (e) {
          console.log('Demo data seeding skipped');
        }
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Demo login failed:', error);
      navigate('/login');
    } finally {
      setDemoLoading(false);
    }
  };

  const features = [
    {
      icon: Shield,
      title: "Legal Sentinel",
      description: "AI-powered contract analysis with risk scoring and clause-by-clause recommendations.",
      color: "text-primary",
      bgColor: "bg-primary/10"
    },
    {
      icon: Target,
      title: "Scope Watchdog",
      description: "Real-time monitoring to detect scope creep and auto-draft change orders.",
      color: "text-warning",
      bgColor: "bg-warning/10"
    },
    {
      icon: DollarSign,
      title: "Finance Bulldog",
      description: "Automated invoice chasing with multi-channel escalation (Email → SMS → Voice).",
      color: "text-success",
      bgColor: "bg-success/10"
    }
  ];

  const stats = [
    { value: "63%", label: "of freelancers face payment delays >30 days" },
    { value: "₹2.5L", label: "average unpaid invoice per freelancer" },
    { value: "85%", label: "can't afford legal counsel" },
  ];

  const benefits = [
    "AI contract review in seconds, not hours",
    "Automated payment reminders & collections",
    "Real-time scope creep detection",
    "Professional negotiation assistance",
    "Compliance monitoring for visa holders",
    "24/7 autonomous business operations"
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 cyber-grid opacity-10" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
      
      {/* Navigation */}
      <nav className="relative z-10 border-b border-border/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Shield className="w-6 h-6 text-background" />
              </div>
              <span className="text-xl font-bold text-gradient-primary">FreelanceGuard</span>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => navigate('/login')}>
                Sign In
              </Button>
              <Button onClick={() => navigate('/signup')} className="gap-2">
                Get Started <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 pt-20 pb-32 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/30 mb-8">
            <Bot className="w-4 h-4 text-primary" />
            <span className="text-sm text-primary font-medium">AI-Powered Autonomous Agents</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6">
            Stop Being a <br />
            <span className="text-gradient-primary">Department of One</span>
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-10">
            AI agents that handle contracts, chase payments, and protect your scope — 
            so you can focus on what you do best.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" onClick={() => navigate('/signup')} className="gap-2 h-12 px-8">
              Start Free <ArrowRight className="w-5 h-5" />
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              onClick={handleDemoLogin}
              disabled={demoLoading}
              className="gap-2 h-12 px-8"
            >
              {demoLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Zap className="w-5 h-5 text-primary" />
              )}
              {demoLoading ? 'Loading...' : 'Try Demo Mode'}
            </Button>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative z-10 py-16 border-y border-border/50 bg-secondary/20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {stats.map((stat, i) => (
              <div key={i} className="text-center">
                <p className="text-4xl md:text-5xl font-bold text-gradient-primary mb-2">{stat.value}</p>
                <p className="text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Your AI <span className="text-gradient-primary">Business Team</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Three specialized agents working 24/7 to protect your revenue and time.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, i) => (
              <Card key={i} className="glass-card border-border/50 hover:border-primary/50 transition-colors">
                <CardContent className="p-8">
                  <div className={`w-14 h-14 rounded-xl ${feature.bgColor} flex items-center justify-center mb-6`}>
                    <feature.icon className={`w-7 h-7 ${feature.color}`} />
                  </div>
                  <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative z-10 py-24 px-4 bg-secondary/20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How It <span className="text-gradient-primary">Works</span>
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center mx-auto mb-6">
                <FileText className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">1. Upload Contracts</h3>
              <p className="text-muted-foreground">Upload your contracts and our AI instantly analyzes them for risks and red flags.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-warning/10 border-2 border-warning flex items-center justify-center mx-auto mb-6">
                <Brain className="w-8 h-8 text-warning" />
              </div>
              <h3 className="text-xl font-semibold mb-2">2. AI Agents Work</h3>
              <p className="text-muted-foreground">Agents monitor your business, chase payments, and alert you to scope changes.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-success/10 border-2 border-success flex items-center justify-center mx-auto mb-6">
                <TrendingUp className="w-8 h-8 text-success" />
              </div>
              <h3 className="text-xl font-semibold mb-2">3. Get Paid Faster</h3>
              <p className="text-muted-foreground">See improved collection rates and protected revenue with zero extra effort.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="relative z-10 py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                Everything You Need to <span className="text-gradient-primary">Run Your Business</span>
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                No more juggling spreadsheets, emails, and contracts. Let AI handle the operations while you focus on delivering great work.
              </p>
              <ul className="space-y-4">
                {benefits.map((benefit, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="glass-card p-8 rounded-2xl border border-border/50">
              <div className="flex items-center gap-3 mb-6">
                <Clock className="w-5 h-5 text-primary" />
                <span className="text-sm text-muted-foreground">Live Agent Activity</span>
                <span className="ml-auto flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-success" />
                  <span className="text-xs text-success">Live</span>
                </span>
              </div>
              <div className="space-y-4">
                {[
                  { agent: "Legal Sentinel", action: "Analyzing TechCorp contract...", time: "2m ago" },
                  { agent: "Finance Bulldog", action: "Sent reminder for Invoice #1042", time: "15m ago" },
                  { agent: "Scope Watchdog", action: "Detected scope change request", time: "32m ago" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Zap className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.agent}</p>
                      <p className="text-xs text-muted-foreground">{item.action}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{item.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 py-24 px-4 bg-gradient-to-b from-primary/5 to-transparent">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to <span className="text-gradient-primary">Automate</span> Your Business?
          </h2>
          <p className="text-lg text-muted-foreground mb-10">
            Join freelancers who've reclaimed their time and protected their revenue with AI.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" onClick={() => navigate('/signup')} className="gap-2 h-12 px-8">
              Get Started Free <ArrowRight className="w-5 h-5" />
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              onClick={handleDemoLogin}
              disabled={demoLoading}
              className="gap-2 h-12 px-8"
            >
              {demoLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Zap className="w-5 h-5 text-primary" />
              )}
              {demoLoading ? 'Loading...' : 'Try Demo Mode'}
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/50 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                  <Shield className="w-6 h-6 text-background" />
                </div>
                <span className="text-xl font-bold text-gradient-primary">FreelanceGuard</span>
              </div>
              <p className="text-muted-foreground mb-6 max-w-md">
                Autonomous Revenue Operations System for Freelancers. AI agents that run your business while you focus on your craft.
              </p>
              <p className="text-sm text-muted-foreground">
                Built for <span className="text-primary">Bangalore AI Hack Day 2025</span>
              </p>
            </div>
            
            {/* Quick Links */}
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><button onClick={() => navigate('/login')} className="hover:text-primary transition-colors">Sign In</button></li>
                <li><button onClick={() => navigate('/signup')} className="hover:text-primary transition-colors">Sign Up</button></li>
                <li><a href="#features" className="hover:text-primary transition-colors">Features</a></li>
              </ul>
            </div>
            
            {/* Developer */}
            <div>
              <h4 className="font-semibold mb-4">Meet the Developer</h4>
              <div className="flex items-center gap-4">
                <a 
                  href="https://aryanjaiswal.in" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center hover:bg-primary/20 transition-colors"
                >
                  <Globe className="w-5 h-5" />
                </a>
                <a 
                  href="https://www.linkedin.com/in/aryanjstar/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center hover:bg-primary/20 transition-colors"
                >
                  <Linkedin className="w-5 h-5" />
                </a>
                <a 
                  href="https://github.com/Aryanjstar/FreelanceGuard" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center hover:bg-primary/20 transition-colors"
                >
                  <Github className="w-5 h-5" />
                </a>
              </div>
              <p className="text-sm text-muted-foreground mt-4">
                Created by <a href="https://aryanjaiswal.in" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Aryan Jaiswal</a>
              </p>
            </div>
          </div>
          
          <div className="border-t border-border/50 mt-12 pt-8 text-center text-sm text-muted-foreground">
            <p>© 2025 FreelanceGuard. Built with ❤️ for freelancers worldwide.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
