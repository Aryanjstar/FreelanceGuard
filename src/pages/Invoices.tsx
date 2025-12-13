import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Receipt, 
  Clock,
  CheckCircle2,
  AlertTriangle,
  Phone,
  Mail,
  MoreVertical,
  Search,
  Filter,
  Play,
  RefreshCw,
  MessageSquare,
  FileText,
  DollarSign,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { invoicesApi, Invoice } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow, format, isPast } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const statusConfig = {
  draft: { label: "Draft", icon: Receipt, color: "text-muted-foreground", bg: "bg-secondary" },
  sent: { label: "Sent", icon: Clock, color: "text-primary", bg: "bg-primary/20" },
  viewed: { label: "Viewed", icon: Clock, color: "text-accent", bg: "bg-accent/20" },
  overdue: { label: "Overdue", icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/20" },
  paid: { label: "Paid", icon: CheckCircle2, color: "text-success", bg: "bg-success/20" },
  disputed: { label: "Disputed", icon: AlertTriangle, color: "text-warning", bg: "bg-warning/20" },
};

const chaseActionConfig = {
  email: { icon: Mail, label: "Email", color: "text-warning" },
  sms: { icon: MessageSquare, label: "SMS", color: "text-accent" },
  call: { icon: Phone, label: "Voice Call", color: "text-destructive" },
  letter: { icon: FileText, label: "Formal Letter", color: "text-destructive" },
};

const Invoices = () => {
  // Pre-loaded invoices for instant rendering
  const initialInvoices: Invoice[] = [
    { _id: 'i1', invoiceNumber: 'INV-1042', clientName: 'TechCorp Inc', amount: 24000, status: 'overdue', dueDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), chaseCount: 2, escalationLevel: 2, chaseHistory: [], createdAt: new Date().toISOString() },
    { _id: 'i2', invoiceNumber: 'INV-1041', clientName: 'StartupXYZ', amount: 8500, status: 'sent', dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), chaseCount: 0, escalationLevel: 0, chaseHistory: [], createdAt: new Date().toISOString() },
    { _id: 'i3', invoiceNumber: 'INV-1040', clientName: 'MegaCorp', amount: 12000, status: 'paid', dueDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), paidAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(), chaseCount: 1, escalationLevel: 0, chaseHistory: [], createdAt: new Date().toISOString() },
    { _id: 'i4', invoiceNumber: 'INV-1039', clientName: 'Acme Corp', amount: 5000, status: 'paid', dueDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(), paidAt: new Date(Date.now() - 44 * 24 * 60 * 60 * 1000).toISOString(), chaseCount: 0, escalationLevel: 0, chaseHistory: [], createdAt: new Date().toISOString() }
  ];

  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [loading, setLoading] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [chasing, setChasing] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchInvoices = async () => {
    setLoading(true);
    const { data } = await invoicesApi.getAll();
    if (data && data.length > 0) {
      setInvoices(data);
    }
    setLoading(false);
  };

  const triggerChase = async (invoiceId: string, action: string = 'email') => {
    setChasing(invoiceId);
    const { data, error } = await invoicesApi.triggerChase(invoiceId, action);
    if (data?.success) {
      toast({
        title: "Chase Initiated",
        description: `Finance Bulldog sent ${action} reminder.`,
      });
      fetchInvoices();
    } else {
      toast({
        title: "Error",
        description: error || "Failed to chase invoice",
        variant: "destructive",
      });
    }
    setChasing(null);
  };

  const markAsPaid = async (invoiceId: string) => {
    const { data, error } = await invoicesApi.update(invoiceId, {
      status: 'paid',
      paidAt: new Date().toISOString(),
    });
    if (data) {
      toast({
        title: "Payment Recorded",
        description: "Invoice marked as paid.",
      });
      fetchInvoices();
      setSelectedInvoice(null);
    } else {
      toast({
        title: "Error",
        description: error || "Failed to update invoice",
        variant: "destructive",
      });
    }
  };

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newInvoice, setNewInvoice] = useState({
    clientName: '',
    amount: '',
    dueDate: ''
  });

  const createInvoice = async () => {
    if (!newInvoice.clientName || !newInvoice.amount) {
      toast({
        title: "Missing Information",
        description: "Please fill in client name and amount",
        variant: "destructive",
      });
      return;
    }
    
    const { data, error } = await invoicesApi.create({
      clientName: newInvoice.clientName,
      amount: parseInt(newInvoice.amount),
      status: "draft",
      dueDate: newInvoice.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
    if (data) {
      setShowCreateModal(false);
      setNewInvoice({ clientName: '', amount: '', dueDate: '' });
      toast({
        title: "Invoice Created",
        description: `Invoice ${data.invoiceNumber} created.`,
      });
      fetchInvoices();
    } else {
      toast({
        title: "Error",
        description: error || "Failed to create invoice",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const totalReceivables = invoices
    .filter(i => i.status !== 'paid')
    .reduce((sum, i) => sum + (i.amount || 0), 0);
  
  const overdueAmount = invoices
    .filter(i => i.status === 'overdue')
    .reduce((sum, i) => sum + (i.amount || 0), 0);

  const activeChases = invoices.filter(i => i.status === 'overdue' && i.chaseCount > 0).length;
  
  const paidCount = invoices.filter(i => i.status === 'paid').length;
  const collectionRate = invoices.length > 0 
    ? ((paidCount / invoices.length) * 100).toFixed(1)
    : '0';

  return (
    <MainLayout>
      <div className="p-6 lg:p-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">
              Invoice <span className="text-gradient-primary">Tracker</span>
            </h1>
            <p className="text-muted-foreground">
              Automated collections with AI-powered escalation
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={fetchInvoices}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button variant="glow" className="gap-2" onClick={() => setShowCreateModal(true)}>
              <Plus className="w-4 h-4" />
              New Invoice
            </Button>
          </div>
        </header>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search invoices..." 
              className="pl-10 bg-secondary/50 border-border/50"
            />
          </div>
          <Button variant="outline" className="gap-2">
            <Filter className="w-4 h-4" />
            Filters
          </Button>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="glass-card p-4 rounded-xl">
            <p className="text-xs text-muted-foreground mb-1">Total Receivables</p>
            <p className="text-2xl font-bold font-mono text-primary">
              ${totalReceivables.toLocaleString()}
            </p>
          </div>
          <div className="glass-card p-4 rounded-xl">
            <p className="text-xs text-muted-foreground mb-1">Overdue Amount</p>
            <p className="text-2xl font-bold font-mono text-destructive">
              ${overdueAmount.toLocaleString()}
            </p>
          </div>
          <div className="glass-card p-4 rounded-xl">
            <p className="text-xs text-muted-foreground mb-1">Active Chases</p>
            <p className="text-2xl font-bold font-mono text-warning">{activeChases}</p>
          </div>
          <div className="glass-card p-4 rounded-xl">
            <p className="text-xs text-muted-foreground mb-1">Collection Rate</p>
            <p className="text-2xl font-bold font-mono text-success">{collectionRate}%</p>
          </div>
        </div>

        {/* Invoices List */}
        <div className="space-y-4">
          {invoices.length === 0 ? (
            <div className="glass-card p-8 rounded-xl text-center">
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Loading invoices...
                </div>
              ) : (
                <div>
                  <Receipt className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium mb-2">No invoices yet</p>
                  <p className="text-muted-foreground mb-4">Create your first invoice to start tracking payments</p>
                  <Button variant="glow" size="sm" onClick={() => setShowCreateModal(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Invoice
                  </Button>
                </div>
              )}
            </div>
          ) : (
            invoices.map((invoice) => {
              const status = statusConfig[invoice.status];
              const StatusIcon = status.icon;
              const isOverdue = invoice.status === 'overdue' || 
                (invoice.dueDate && isPast(new Date(invoice.dueDate)) && invoice.status !== 'paid');

              return (
                <div 
                  key={invoice._id}
                  className={cn(
                    "glass-card p-4 rounded-xl hover:border-primary/30 transition-all cursor-pointer",
                    isOverdue && "border-destructive/30"
                  )}
                  onClick={() => setSelectedInvoice(invoice)}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    {/* Invoice Info */}
                    <div className="flex items-center gap-4 flex-1">
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center",
                        status.bg
                      )}>
                        <StatusIcon className={cn("w-6 h-6", status.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono font-bold">{invoice.invoiceNumber}</span>
                          <span className={cn(
                            "text-xs px-2 py-0.5 rounded-full",
                            status.bg, status.color
                          )}>
                            {status.label}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {invoice.clientName}
                        </p>
                      </div>
                    </div>

                    {/* Amount & Due Date */}
                    <div className="flex items-center gap-8 lg:gap-12">
                      <div className="text-right">
                        <p className="text-2xl font-bold font-mono">
                          ${invoice.amount.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Due: {invoice.dueDate ? format(new Date(invoice.dueDate), 'MMM d, yyyy') : 'Not set'}
                        </p>
                      </div>

                      {/* Chase Status */}
                      {isOverdue && invoice.chaseCount > 0 && (
                        <div className="hidden md:block">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="flex -space-x-1">
                              {invoice.chaseHistory?.slice(0, 4).map((chase, i) => {
                                const config = chaseActionConfig[chase.action as keyof typeof chaseActionConfig] || chaseActionConfig.email;
                                const ActionIcon = config.icon;
                                return (
                                  <div 
                                    key={i}
                                    className={cn(
                                      "w-6 h-6 rounded-full border-2 border-card flex items-center justify-center text-xs",
                                      i < 2 ? "bg-warning/20" : "bg-destructive/20"
                                    )}
                                  >
                                    <ActionIcon className={cn("w-3 h-3", config.color)} />
                                  </div>
                                );
                              })}
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {invoice.chaseCount} chase{invoice.chaseCount !== 1 ? 's' : ''}
                            </span>
                          </div>
                          {invoice.lastChasedAt && (
                            <p className="text-xs text-muted-foreground">
                              Last: {formatDistanceToNow(new Date(invoice.lastChasedAt), { addSuffix: true })}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        {isOverdue && (
                          <Button 
                            variant="warning" 
                            size="sm" 
                            className="gap-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              const nextAction = invoice.escalationLevel >= 2 ? 'call' : 
                                                 invoice.escalationLevel >= 1 ? 'sms' : 'email';
                              triggerChase(invoice._id, nextAction);
                            }}
                            disabled={chasing === invoice._id}
                          >
                            <Play className={`w-3 h-3 ${chasing === invoice._id ? 'animate-pulse' : ''}`} />
                            {chasing === invoice._id ? 'Chasing...' : 'Chase'}
                          </Button>
                        )}
                        {invoice.status === 'draft' && (
                          <Button 
                            variant="glow" 
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              invoicesApi.update(invoice._id, { status: 'sent', sentAt: new Date().toISOString() })
                                .then(() => {
                                  toast({ title: "Invoice Sent", description: `${invoice.invoiceNumber} sent to client.` });
                                  fetchInvoices();
                                });
                            }}
                          >
                            Send
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedInvoice(invoice);
                          }}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Escalation Timeline for Overdue */}
                  {isOverdue && invoice.chaseCount > 0 && (
                    <div className="mt-4 pt-4 border-t border-border/30">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1 bg-secondary rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-warning to-destructive"
                            style={{ width: `${Math.min(invoice.escalationLevel * 25, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">
                          Escalation Level {invoice.escalationLevel}/4
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Invoice Detail Modal */}
        <Dialog open={!!selectedInvoice} onOpenChange={() => setSelectedInvoice(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-primary" />
                {selectedInvoice?.invoiceNumber}
              </DialogTitle>
              <DialogDescription>
                Client: {selectedInvoice?.clientName}
              </DialogDescription>
            </DialogHeader>
            
            {selectedInvoice && (
              <div className="space-y-6">
                {/* Amount */}
                <div className="text-center p-4 bg-secondary/30 rounded-lg">
                  <p className="text-4xl font-bold font-mono">
                    ${selectedInvoice.amount.toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Due: {selectedInvoice.dueDate ? format(new Date(selectedInvoice.dueDate), 'MMMM d, yyyy') : 'Not set'}
                  </p>
                </div>

                {/* Chase History */}
                {selectedInvoice.chaseHistory && selectedInvoice.chaseHistory.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <Zap className="w-4 h-4 text-primary" />
                      Chase History
                    </h4>
                    <div className="space-y-2">
                      {selectedInvoice.chaseHistory.map((chase, i) => {
                        const config = chaseActionConfig[chase.action as keyof typeof chaseActionConfig] || chaseActionConfig.email;
                        const ActionIcon = config.icon;
                        return (
                          <div key={i} className="flex items-center gap-3 p-2 bg-secondary/20 rounded-lg">
                            <div className={cn("w-8 h-8 rounded-full flex items-center justify-center", 
                              chase.successful ? "bg-success/20" : "bg-warning/20"
                            )}>
                              <ActionIcon className={cn("w-4 h-4", config.color)} />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-medium">{config.label} sent</p>
                              <p className="text-xs text-muted-foreground">
                                {formatDistanceToNow(new Date(chase.sentAt), { addSuffix: true })}
                              </p>
                            </div>
                            {chase.successful && (
                              <CheckCircle2 className="w-4 h-4 text-success" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  {selectedInvoice.status !== 'paid' && (
                    <>
                      <Button 
                        variant="glow" 
                        className="flex-1 gap-2"
                        onClick={() => markAsPaid(selectedInvoice._id)}
                      >
                        <DollarSign className="w-4 h-4" />
                        Mark as Paid
                      </Button>
                      <Button 
                        variant="warning" 
                        className="flex-1 gap-2"
                        onClick={() => triggerChase(selectedInvoice._id, 'email')}
                        disabled={chasing === selectedInvoice._id}
                      >
                        <Play className="w-4 h-4" />
                        Send Reminder
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Create Invoice Modal */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-primary" />
                Create New Invoice
              </DialogTitle>
              <DialogDescription>
                Add invoice details for payment tracking
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="invoiceClient">Client Name *</Label>
                <Input
                  id="invoiceClient"
                  placeholder="e.g., TechCorp Inc."
                  value={newInvoice.clientName}
                  onChange={(e) => setNewInvoice({ ...newInvoice, clientName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invoiceAmount">Amount (₹) *</Label>
                <Input
                  id="invoiceAmount"
                  type="number"
                  placeholder="e.g., 50000"
                  value={newInvoice.amount}
                  onChange={(e) => setNewInvoice({ ...newInvoice, amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invoiceDue">Due Date</Label>
                <Input
                  id="invoiceDue"
                  type="date"
                  value={newInvoice.dueDate}
                  onChange={(e) => setNewInvoice({ ...newInvoice, dueDate: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={createInvoice}>
                Create Invoice
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default Invoices;
