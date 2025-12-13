import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { 
  Upload, 
  FileText, 
  Shield, 
  AlertTriangle, 
  CheckCircle2,
  Clock,
  MoreVertical,
  Search,
  Filter,
  Zap,
  ChevronRight,
  X,
  RefreshCw,
  Eye
} from "lucide-react";
import { cn } from "@/lib/utils";
import { contractsApi, Contract } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

const statusConfig = {
  uploading: { label: "Uploading", icon: Upload, color: "text-muted-foreground", bg: "bg-secondary" },
  reviewing: { label: "Reviewing", icon: Clock, color: "text-primary", bg: "bg-primary/20" },
  negotiating: { label: "Negotiating", icon: Shield, color: "text-accent", bg: "bg-accent/20" },
  signed: { label: "Signed", icon: CheckCircle2, color: "text-success", bg: "bg-success/20" },
  at_risk: { label: "At Risk", icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/20" },
  rejected: { label: "Rejected", icon: X, color: "text-destructive", bg: "bg-destructive/20" },
};

const getRiskColor = (score: number) => {
  if (score <= 30) return "text-success";
  if (score <= 60) return "text-warning";
  return "text-destructive";
};

const getRiskBgColor = (score: number) => {
  if (score <= 30) return "bg-success";
  if (score <= 60) return "bg-warning";
  return "bg-destructive";
};

const Contracts = () => {
  // Pre-loaded contracts for instant rendering
  const initialContracts: Contract[] = [
    { _id: 'c1', clientName: 'TechCorp Inc', contractName: 'Master Service Agreement', status: 'negotiating', riskScore: 45, value: 24000, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { _id: 'c2', clientName: 'StartupXYZ', contractName: 'Project SOW - Phase 2', status: 'reviewing', riskScore: 72, value: 8500, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { _id: 'c3', clientName: 'MegaCorp', contractName: 'NDA + Work Order', status: 'at_risk', riskScore: 85, value: 12000, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { _id: 'c4', clientName: 'Acme Corp', contractName: 'Retainer Agreement', status: 'signed', riskScore: 15, value: 5000, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { _id: 'c5', clientName: 'InnovateLabs', contractName: 'Consulting Agreement', status: 'signed', riskScore: 22, value: 18500, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
  ];

  const [contracts, setContracts] = useState<Contract[]>(initialContracts);
  const [loading, setLoading] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [analyzing, setAnalyzing] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchContracts = async () => {
    setLoading(true);
    const { data } = await contractsApi.getAll();
    if (data && data.length > 0) {
      setContracts(data);
    }
    setLoading(false);
  };

  const triggerAnalysis = async (contractId: string) => {
    setAnalyzing(contractId);
    const { data, error } = await contractsApi.triggerAnalysis(contractId);
    if (data?.success) {
      toast({
        title: "Analysis Complete",
        description: "AI has analyzed the contract and identified risks.",
      });
      fetchContracts();
    } else {
      toast({
        title: "Error",
        description: error || "Failed to analyze contract",
        variant: "destructive",
      });
    }
    setAnalyzing(null);
  };

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newContract, setNewContract] = useState({
    clientName: '',
    contractName: '',
    value: '',
    contractText: ''
  });

  const createContract = async () => {
    if (!newContract.clientName || !newContract.contractName) {
      toast({
        title: "Missing Information",
        description: "Please fill in client name and contract name",
        variant: "destructive",
      });
      return;
    }
    
    const { data, error } = await contractsApi.create({
      clientName: newContract.clientName,
      contractName: newContract.contractName,
      contractText: newContract.contractText || `Service agreement between ${newContract.clientName} and Freelancer for ${newContract.contractName}. Payment terms: Net-60. Liability: Unlimited. IP Transfer: Upon creation.`,
      status: "reviewing",
      value: parseInt(newContract.value) || 0,
      riskScore: 0,
    });
    if (data) {
      toast({
        title: "Contract Created",
        description: "Contract is ready for AI analysis.",
      });
      setShowCreateModal(false);
      setNewContract({ clientName: '', contractName: '', value: '', contractText: '' });
      fetchContracts();
    } else {
      toast({
        title: "Error",
        description: error || "Failed to create contract",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchContracts();
  }, []);

  const stats = {
    total: contracts.length,
    reviewing: contracts.filter(c => c.status === 'reviewing').length,
    negotiating: contracts.filter(c => c.status === 'negotiating').length,
    atRisk: contracts.filter(c => c.status === 'at_risk' || c.riskScore > 60).length,
  };

  return (
    <MainLayout>
      <div className="p-6 lg:p-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">
              Contract <span className="text-gradient-primary">Vault</span>
            </h1>
            <p className="text-muted-foreground">
              AI-powered contract analysis and negotiation
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={fetchContracts}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button variant="glow" className="gap-2" onClick={() => setShowCreateModal(true)}>
              <Upload className="w-4 h-4" />
              New Contract
            </Button>
          </div>
        </header>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search contracts..." 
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
          {[
            { label: "Total Contracts", value: stats.total.toString(), color: "text-foreground" },
            { label: "Under Review", value: stats.reviewing.toString(), color: "text-primary" },
            { label: "Negotiating", value: stats.negotiating.toString(), color: "text-accent" },
            { label: "At Risk", value: stats.atRisk.toString(), color: "text-destructive" },
          ].map((stat, i) => (
            <div key={i} className="glass-card p-4 rounded-xl">
              <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
              <p className={cn("text-2xl font-bold font-mono", stat.color)}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Contracts Table */}
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left p-4 text-sm font-medium text-muted-foreground">Contract</th>
                  <th className="text-left p-4 text-sm font-medium text-muted-foreground">Client</th>
                  <th className="text-left p-4 text-sm font-medium text-muted-foreground">Status</th>
                  <th className="text-left p-4 text-sm font-medium text-muted-foreground">Risk</th>
                  <th className="text-left p-4 text-sm font-medium text-muted-foreground">Value</th>
                  <th className="text-right p-4 text-sm font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {contracts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      {loading ? (
                        <div className="flex items-center justify-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Loading contracts...
                        </div>
                      ) : (
                        <div className="py-8">
                          <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                          <p className="text-lg font-medium mb-2">No contracts yet</p>
                          <p className="text-sm mb-4">Upload your first contract to get started with AI analysis</p>
                          <Button variant="glow" size="sm" className="gap-2" onClick={() => setShowCreateModal(true)}>
                            <Upload className="w-4 h-4" />
                            Create Contract
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  contracts.map((contract) => {
                    const status = statusConfig[contract.status];
                    const StatusIcon = status.icon;

                    return (
                      <tr 
                        key={contract._id} 
                        className="hover:bg-secondary/30 transition-colors cursor-pointer"
                        onClick={() => setSelectedContract(contract)}
                      >
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                              <FileText className="w-5 h-5 text-primary" />
                            </div>
                            <span className="font-medium">{contract.contractName}</span>
                          </div>
                        </td>
                        <td className="p-4 text-muted-foreground">{contract.clientName}</td>
                        <td className="p-4">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
                            status.bg, status.color
                          )}>
                            <StatusIcon className="w-3 h-3" />
                            {status.label}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-2 rounded-full bg-secondary overflow-hidden">
                              <div 
                                className={cn(
                                  "h-full rounded-full transition-all",
                                  getRiskBgColor(contract.riskScore)
                                )}
                                style={{ width: `${contract.riskScore}%` }}
                              />
                            </div>
                            <span className={cn("text-sm font-mono", getRiskColor(contract.riskScore))}>
                              {contract.riskScore}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 font-mono text-foreground">
                          ${contract.value?.toLocaleString() || '0'}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {(contract.status === 'reviewing' || contract.riskScore === 0) && (
                              <Button 
                                variant="glow" 
                                size="sm" 
                                className="gap-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  triggerAnalysis(contract._id);
                                }}
                                disabled={analyzing === contract._id}
                              >
                                <Zap className={`w-3 h-3 ${analyzing === contract._id ? 'animate-pulse' : ''}`} />
                                {analyzing === contract._id ? 'Analyzing...' : 'Analyze'}
                              </Button>
                            )}
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedContract(contract);
                              }}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Contract Detail Modal */}
        <Dialog open={!!selectedContract} onOpenChange={() => setSelectedContract(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                {selectedContract?.contractName}
              </DialogTitle>
              <DialogDescription>
                Client: {selectedContract?.clientName}
              </DialogDescription>
            </DialogHeader>
            
            <ScrollArea className="max-h-[60vh] pr-4">
              {selectedContract?.aiAnalysis ? (
                <div className="space-y-6">
                  {/* Risk Score */}
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <p className="text-sm text-muted-foreground mb-2">Risk Score</p>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-3 rounded-full bg-secondary overflow-hidden">
                          <div 
                            className={cn(
                              "h-full rounded-full transition-all",
                              getRiskBgColor(selectedContract.riskScore)
                            )}
                            style={{ width: `${selectedContract.riskScore}%` }}
                          />
                        </div>
                        <span className={cn("text-2xl font-bold font-mono", getRiskColor(selectedContract.riskScore))}>
                          {selectedContract.riskScore}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Summary */}
                  <div>
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-primary" />
                      AI Analysis Summary
                    </h4>
                    <p className="text-sm text-muted-foreground bg-secondary/30 p-3 rounded-lg">
                      {selectedContract.aiAnalysis.summary}
                    </p>
                  </div>

                  {/* Red Flags */}
                  {selectedContract.aiAnalysis.redFlags?.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-destructive" />
                        Red Flags Detected
                      </h4>
                      <ul className="space-y-2">
                        {selectedContract.aiAnalysis.redFlags.map((flag, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm">
                            <span className="w-1.5 h-1.5 rounded-full bg-destructive mt-2 flex-shrink-0" />
                            <span className="text-muted-foreground">{flag}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Recommendations */}
                  {selectedContract.aiAnalysis.recommendations?.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <Zap className="w-4 h-4 text-primary" />
                        Agent Recommendations
                      </h4>
                      <ul className="space-y-2">
                        {selectedContract.aiAnalysis.recommendations.map((rec, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm">
                            <ChevronRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                            <span className="text-muted-foreground">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Clauses */}
                  {selectedContract.clauses?.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2">Clause Analysis</h4>
                      <div className="space-y-3">
                        {selectedContract.clauses.map((clause, i) => (
                          <div 
                            key={i} 
                            className={cn(
                              "p-3 rounded-lg border",
                              clause.riskLevel === 'critical' ? 'border-destructive/50 bg-destructive/10' :
                              clause.riskLevel === 'high' ? 'border-warning/50 bg-warning/10' :
                              'border-border/50 bg-secondary/30'
                            )}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-xs font-medium uppercase text-muted-foreground">
                                {clause.type}
                              </span>
                              <span className={cn(
                                "text-xs px-2 py-0.5 rounded-full",
                                clause.riskLevel === 'critical' ? 'bg-destructive/20 text-destructive' :
                                clause.riskLevel === 'high' ? 'bg-warning/20 text-warning' :
                                clause.riskLevel === 'medium' ? 'bg-primary/20 text-primary' :
                                'bg-success/20 text-success'
                              )}>
                                {clause.riskLevel}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground mb-2 italic">
                              "{clause.originalText}"
                            </p>
                            <p className="text-sm">
                              <span className="text-primary font-medium">Recommendation: </span>
                              {clause.agentRecommendation}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Overall Assessment */}
                  {selectedContract.aiAnalysis.overallAssessment && (
                    <div className="p-4 rounded-lg bg-primary/10 border border-primary/30">
                      <h4 className="font-semibold mb-1">Overall Assessment</h4>
                      <p className="text-sm">{selectedContract.aiAnalysis.overallAssessment}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">
                    This contract hasn't been analyzed yet.
                  </p>
                  <Button 
                    variant="glow" 
                    onClick={() => {
                      if (selectedContract) {
                        triggerAnalysis(selectedContract._id);
                      }
                    }}
                    disabled={analyzing === selectedContract?._id}
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    Analyze with Legal Sentinel
                  </Button>
                </div>
              )}
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* Create Contract Modal */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Create New Contract
              </DialogTitle>
              <DialogDescription>
                Add contract details for AI analysis
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="clientName">Client Name *</Label>
                <Input
                  id="clientName"
                  placeholder="e.g., TechCorp Inc."
                  value={newContract.clientName}
                  onChange={(e) => setNewContract({ ...newContract, clientName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contractName">Contract Name *</Label>
                <Input
                  id="contractName"
                  placeholder="e.g., Website Development Agreement"
                  value={newContract.contractName}
                  onChange={(e) => setNewContract({ ...newContract, contractName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="value">Contract Value (₹)</Label>
                <Input
                  id="value"
                  type="number"
                  placeholder="e.g., 50000"
                  value={newContract.value}
                  onChange={(e) => setNewContract({ ...newContract, value: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contractText">Contract Terms (for AI Analysis)</Label>
                <textarea
                  id="contractText"
                  className="w-full min-h-[100px] px-3 py-2 rounded-md border border-input bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Paste contract terms here for AI analysis... (e.g., payment terms, liability clauses, IP rights)"
                  value={newContract.contractText}
                  onChange={(e) => setNewContract({ ...newContract, contractText: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">Leave empty for demo contract terms</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={createContract}>
                Create Contract
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default Contracts;
