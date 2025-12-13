import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { 
  MessageSquare,
  Shield,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  FileText,
  RefreshCw,
  Send,
  ThumbsUp,
  ThumbsDown,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { negotiationsApi, Negotiation } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";

const statusConfig = {
  active: { label: "Active", icon: MessageSquare, color: "text-primary", bg: "bg-primary/20" },
  won: { label: "Won", icon: CheckCircle2, color: "text-success", bg: "bg-success/20" },
  lost: { label: "Lost", icon: XCircle, color: "text-destructive", bg: "bg-destructive/20" },
  stalled: { label: "Stalled", icon: Clock, color: "text-warning", bg: "bg-warning/20" },
};

const Negotiations = () => {
  const [negotiations, setNegotiations] = useState<Negotiation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedNegotiation, setSelectedNegotiation] = useState<Negotiation | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  const fetchNegotiations = async () => {
    setLoading(true);
    const { data, error } = await negotiationsApi.getAll();
    if (data) {
      setNegotiations(data);
    } else if (error) {
      toast({
        title: "Error",
        description: "Failed to fetch negotiations",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const sendAgentMessage = async () => {
    if (!selectedNegotiation || !newMessage.trim()) return;
    
    setSending(true);
    const { data, error } = await negotiationsApi.addLog(selectedNegotiation._id, {
      sender: 'agent',
      content: newMessage,
      sentimentScore: 0.5,
      strategyUsed: 'collaborative',
      timestamp: new Date().toISOString(),
    });
    
    if (data) {
      toast({
        title: "Message Sent",
        description: "Legal Sentinel sent your negotiation message.",
      });
      setSelectedNegotiation(data);
      setNewMessage("");
      fetchNegotiations();
    } else {
      toast({
        title: "Error",
        description: error || "Failed to send message",
        variant: "destructive",
      });
    }
    setSending(false);
  };

  const updateNegotiationStatus = async (id: string, status: Negotiation['status']) => {
    const { data, error } = await negotiationsApi.update(id, { status });
    if (data) {
      toast({
        title: "Status Updated",
        description: `Negotiation marked as ${status}.`,
      });
      setSelectedNegotiation(data);
      fetchNegotiations();
    } else {
      toast({
        title: "Error",
        description: error || "Failed to update status",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchNegotiations();
  }, []);

  const stats = {
    active: negotiations.filter(n => n.status === 'active').length,
    won: negotiations.filter(n => n.status === 'won').length,
    lost: negotiations.filter(n => n.status === 'lost').length,
    stalled: negotiations.filter(n => n.status === 'stalled').length,
    winRate: negotiations.length > 0 
      ? Math.round((negotiations.filter(n => n.status === 'won').length / negotiations.filter(n => n.status !== 'active' && n.status !== 'stalled').length) * 100) || 0
      : 0,
    avgRounds: negotiations.length > 0
      ? (negotiations.reduce((sum, n) => sum + n.rounds, 0) / negotiations.length).toFixed(1)
      : '0',
  };

  return (
    <MainLayout>
      <div className="p-6 lg:p-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
          <h1 className="text-3xl font-bold mb-1">
            Negotiation <span className="text-gradient-primary">War Room</span>
          </h1>
          <p className="text-muted-foreground">
            AI-powered contract negotiation with strategic recommendations
          </p>
          </div>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={fetchNegotiations}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="glass-card p-4 rounded-xl">
            <p className="text-xs text-muted-foreground mb-1">Active Negotiations</p>
            <p className="text-2xl font-bold font-mono text-primary">{stats.active}</p>
          </div>
          <div className="glass-card p-4 rounded-xl">
            <p className="text-xs text-muted-foreground mb-1">Win Rate</p>
            <p className="text-2xl font-bold font-mono text-success">{stats.winRate}%</p>
          </div>
          <div className="glass-card p-4 rounded-xl">
            <p className="text-xs text-muted-foreground mb-1">Avg. Rounds</p>
            <p className="text-2xl font-bold font-mono text-accent">{stats.avgRounds}</p>
          </div>
          <div className="glass-card p-4 rounded-xl">
            <p className="text-xs text-muted-foreground mb-1">Total</p>
            <p className="text-2xl font-bold font-mono text-foreground">{negotiations.length}</p>
          </div>
        </div>

        {/* Negotiations List */}
        <div className="space-y-4">
          {negotiations.length === 0 ? (
            <div className="glass-card p-8 rounded-xl text-center">
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Loading negotiations...
                </div>
              ) : (
                <div>
                  <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No active negotiations</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Negotiations are automatically created when contracts enter review.
                  </p>
                </div>
              )}
            </div>
          ) : (
            negotiations.map((negotiation) => {
            const status = statusConfig[negotiation.status];
            const StatusIcon = status.icon;
              const lastLog = negotiation.logs?.[negotiation.logs.length - 1];

            return (
              <div 
                  key={negotiation._id}
                className={cn(
                  "glass-card rounded-xl overflow-hidden hover:border-primary/30 transition-all cursor-pointer",
                  negotiation.status === "active" && "border-primary/30"
                )}
                  onClick={() => setSelectedNegotiation(negotiation)}
              >
                <div className="p-4 lg:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                    {/* Contract Info */}
                    <div className="flex items-start gap-4 flex-1">
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0",
                        status.bg
                      )}>
                        <StatusIcon className={cn("w-6 h-6", status.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="font-semibold">{negotiation.clientName}</h3>
                          <span className={cn(
                            "text-xs px-2 py-0.5 rounded-full",
                            status.bg, status.color
                          )}>
                            {status.label}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">
                            Contract Negotiation
                        </p>
                        
                        {/* Progress indicator */}
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Shield className="w-3 h-3 text-primary" />
                              Phase: {negotiation.currentPhase || 'Initial Review'}
                          </span>
                          <span>•</span>
                            <span>{negotiation.rounds} round{negotiation.rounds !== 1 ? 's' : ''}</span>
                          </div>
                      </div>
                    </div>

                    {/* Key Issue */}
                    {negotiation.keyIssue && negotiation.status !== "won" && (
                      <div className="lg:w-48">
                        <div className="flex items-center gap-1 mb-1">
                          <AlertTriangle className="w-3 h-3 text-warning" />
                          <span className="text-xs text-warning font-medium">Key Issue</span>
                        </div>
                        <p className="text-sm font-mono">{negotiation.keyIssue}</p>
                      </div>
                    )}

                    {/* Actions */}
                    {negotiation.status === "active" && (
                      <Button variant="glow" size="sm" className="gap-2 flex-shrink-0">
                        Open
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    )}
                    {negotiation.status === "won" && (
                      <Button variant="success" size="sm" className="gap-2 flex-shrink-0">
                        <FileText className="w-4 h-4" />
                        Sign
                      </Button>
                    )}
                  </div>
                </div>

                {/* Last Message */}
                  {lastLog && (
                <div className="px-4 lg:px-6 py-3 bg-secondary/30 border-t border-border/30">
                  <div className="flex items-start gap-3">
                        <div className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0",
                          lastLog.sender === 'agent' ? "bg-primary/20" : 
                          lastLog.sender === 'client' ? "bg-accent/20" : "bg-secondary"
                        )}>
                          {lastLog.sender === 'agent' ? (
                      <Shield className="w-3 h-3 text-primary" />
                          ) : lastLog.sender === 'client' ? (
                            <MessageSquare className="w-3 h-3 text-accent" />
                          ) : (
                            <FileText className="w-3 h-3" />
                          )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-muted-foreground line-clamp-2">
                            {lastLog.content}
                      </p>
                      <p className="text-xs text-muted-foreground/60 mt-1">
                            {lastLog.timestamp 
                              ? formatDistanceToNow(new Date(lastLog.timestamp), { addSuffix: true })
                              : 'recently'
                            }
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Negotiation Detail Modal */}
        <Dialog open={!!selectedNegotiation} onOpenChange={() => setSelectedNegotiation(null)}>
          <DialogContent className="max-w-2xl max-h-[85vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Negotiation with {selectedNegotiation?.clientName}
              </DialogTitle>
              <DialogDescription>
                Phase: {selectedNegotiation?.currentPhase || 'Initial Review'} • 
                {selectedNegotiation?.rounds || 0} rounds
              </DialogDescription>
            </DialogHeader>
            
            {selectedNegotiation && (
              <div className="space-y-4">
                {/* Status Actions */}
                {selectedNegotiation.status === 'active' && (
                  <div className="flex gap-2">
                    <Button 
                      variant="success" 
                      size="sm" 
                      className="gap-1"
                      onClick={() => updateNegotiationStatus(selectedNegotiation._id, 'won')}
                    >
                      <ThumbsUp className="w-3 h-3" />
                      Mark Won
                    </Button>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      className="gap-1"
                      onClick={() => updateNegotiationStatus(selectedNegotiation._id, 'lost')}
                    >
                      <ThumbsDown className="w-3 h-3" />
                      Mark Lost
                    </Button>
                  </div>
                )}

                {/* Key Issue */}
                {selectedNegotiation.keyIssue && (
                  <div className="p-3 bg-warning/10 border border-warning/30 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertTriangle className="w-4 h-4 text-warning" />
                      <span className="text-sm font-medium text-warning">Key Issue</span>
                    </div>
                    <p className="text-sm font-mono">{selectedNegotiation.keyIssue}</p>
                  </div>
                )}

                {/* Conversation Log */}
                <div>
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-primary" />
                    Negotiation History
                  </h4>
                  <ScrollArea className="h-[300px] pr-4">
                    <div className="space-y-4">
                      {selectedNegotiation.logs?.map((log, i) => (
                        <div 
                          key={i}
                          className={cn(
                            "p-3 rounded-lg",
                            log.sender === 'agent' ? "bg-primary/10 border border-primary/20 ml-4" :
                            log.sender === 'client' ? "bg-secondary/50 border border-border/30 mr-4" :
                            "bg-secondary/30"
                          )}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <div className={cn(
                              "w-6 h-6 rounded-full flex items-center justify-center",
                              log.sender === 'agent' ? "bg-primary/20" : 
                              log.sender === 'client' ? "bg-accent/20" : "bg-secondary"
                            )}>
                              {log.sender === 'agent' ? (
                                <Shield className="w-3 h-3 text-primary" />
                              ) : (
                                <MessageSquare className="w-3 h-3 text-accent" />
                              )}
                            </div>
                            <span className="text-xs font-medium">
                              {log.sender === 'agent' ? 'Legal Sentinel' : 
                               log.sender === 'client' ? 'Client' : 'You'}
                            </span>
                            {log.strategyUsed && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary">
                                {log.strategyUsed}
                              </span>
                            )}
                            {log.sentimentScore !== undefined && (
                              <span className={cn(
                                "text-xs px-2 py-0.5 rounded-full",
                                log.sentimentScore > 0.3 ? "bg-success/20 text-success" :
                                log.sentimentScore < -0.3 ? "bg-destructive/20 text-destructive" :
                                "bg-secondary text-muted-foreground"
                              )}>
                                {log.sentimentScore > 0.3 ? 'Positive' :
                                 log.sentimentScore < -0.3 ? 'Negative' : 'Neutral'}
                              </span>
                            )}
                          </div>
                          <p className="text-sm">{log.content}</p>
                          {log.timestamp && (
                            <p className="text-xs text-muted-foreground mt-2">
                              {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>

                {/* Send Message */}
                {selectedNegotiation.status === 'active' && (
                  <div className="space-y-2">
                    <Textarea 
                      placeholder="Draft a negotiation message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      className="bg-secondary/50"
                    />
                    <div className="flex justify-between items-center">
                      <p className="text-xs text-muted-foreground">
                        Legal Sentinel will refine and send your message
                      </p>
                      <Button 
                        variant="glow" 
                        size="sm" 
                        className="gap-2"
                        onClick={sendAgentMessage}
                        disabled={sending || !newMessage.trim()}
                      >
                        <Send className={`w-4 h-4 ${sending ? 'animate-pulse' : ''}`} />
                        {sending ? 'Sending...' : 'Send via Agent'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default Negotiations;
