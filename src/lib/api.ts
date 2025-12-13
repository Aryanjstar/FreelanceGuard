// FreelanceGuard API Client
const getApiBase = () => {
  const base = import.meta.env.VITE_API_URL || 'http://localhost:3001';
  // Ensure base doesn't have trailing slash
  return base.endsWith('/') ? base.slice(0, -1) : base;
};

const API_BASE = getApiBase();

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const url = `${API_BASE}/api${endpoint}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    // Check if response is JSON
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      // Return empty data for non-JSON responses (like HTML error pages)
      console.warn(`Non-JSON response from ${endpoint}`);
      return { data: getDefaultValue<T>(endpoint) };
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }

    return { data };
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    // Return default values instead of errors for better UX
    return { data: getDefaultValue<T>(endpoint) };
  }
}

// Helper to return default values for failed API calls
function getDefaultValue<T>(endpoint: string): T | undefined {
  if (endpoint.includes('/contracts')) return [] as unknown as T;
  if (endpoint.includes('/invoices')) return [] as unknown as T;
  if (endpoint.includes('/negotiations')) return [] as unknown as T;
  if (endpoint.includes('/activities')) return [] as unknown as T;
  if (endpoint.includes('/dashboard/metrics')) {
    return {
      totalReceivables: 0,
      overdueAmount: 0,
      activeContracts: 0,
      atRiskContracts: 0,
      collectionRate: '0%',
      avgRiskScore: 0,
      activeNegotiations: 0,
      negotiationWinRate: '0%',
      pendingReview: 0,
      recentActivities: [],
    } as unknown as T;
  }
  return undefined;
}

// ========== CONTRACTS ==========

export interface Contract {
  _id: string;
  clientName: string;
  contractName: string;
  status: 'uploading' | 'reviewing' | 'negotiating' | 'signed' | 'at_risk' | 'rejected';
  value: number;
  riskScore: number;
  fileUrl?: string;
  clauses?: Array<{
    type: string;
    originalText: string;
    agentRecommendation: string;
    status: 'pending' | 'accepted' | 'rejected' | 'modified';
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
  }>;
  aiAnalysis?: {
    summary: string;
    redFlags: string[];
    recommendations: string[];
    overallAssessment: string;
  };
  signedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const contractsApi = {
  getAll: () => apiCall<Contract[]>('/contracts'),
  getById: (id: string) => apiCall<Contract>(`/contracts/${id}`),
  create: (data: Partial<Contract>) =>
    apiCall<Contract>('/contracts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<Contract>) =>
    apiCall<Contract>(`/contracts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  triggerAnalysis: (contractId: string) =>
    apiCall<{ success: boolean; contract: Contract }>('/trigger/analyze-contract', {
      method: 'POST',
      body: JSON.stringify({ contractId }),
    }),
};

// ========== INVOICES ==========

export interface Invoice {
  _id: string;
  invoiceNumber: string;
  clientName: string;
  amount: number;
  status: 'draft' | 'sent' | 'viewed' | 'overdue' | 'paid' | 'disputed';
  dueDate: string;
  sentAt?: string;
  paidAt?: string;
  chaseCount: number;
  lastChasedAt?: string;
  escalationLevel: number;
  chaseHistory?: Array<{
    action: string;
    sentAt: string;
    response?: string;
    successful: boolean;
  }>;
  createdAt: string;
}

export const invoicesApi = {
  getAll: () => apiCall<Invoice[]>('/invoices'),
  getById: (id: string) => apiCall<Invoice>(`/invoices/${id}`),
  create: (data: Partial<Invoice>) =>
    apiCall<Invoice>('/invoices', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<Invoice>) =>
    apiCall<Invoice>(`/invoices/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  triggerChase: (invoiceId: string, action: string = 'email') =>
    apiCall<{ success: boolean; invoice: Invoice }>('/trigger/chase-invoice', {
      method: 'POST',
      body: JSON.stringify({ invoiceId, action }),
    }),
};

// ========== NEGOTIATIONS ==========

export interface Negotiation {
  _id: string;
  contractId?: string;
  clientName: string;
  status: 'active' | 'won' | 'lost' | 'stalled';
  currentPhase: string;
  rounds: number;
  keyIssue?: string;
  logs?: Array<{
    timestamp: string;
    sender: 'agent' | 'client' | 'user';
    content: string;
    sentimentScore?: number;
    strategyUsed?: string;
  }>;
  batna?: string;
  zopa?: {
    userMin: string;
    userMax: string;
    clientMin: string;
    clientMax: string;
  };
  createdAt: string;
}

export const negotiationsApi = {
  getAll: () => apiCall<Negotiation[]>('/negotiations'),
  getById: (id: string) => apiCall<Negotiation>(`/negotiations/${id}`),
  create: (data: Partial<Negotiation>) =>
    apiCall<Negotiation>('/negotiations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<Negotiation>) =>
    apiCall<Negotiation>(`/negotiations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  addLog: (id: string, log: Negotiation['logs'][0]) =>
    apiCall<Negotiation>(`/negotiations/${id}/logs`, {
      method: 'POST',
      body: JSON.stringify(log),
    }),
};

// ========== SCOPE EVENTS ==========

export interface ScopeEvent {
  _id: string;
  contractId?: string;
  source: string;
  originalMessage: string;
  isScopeCreep: boolean;
  reasoning?: string;
  estimatedHours?: number;
  changeOrderSent?: boolean;
  changeOrderResponse?: string;
  createdAt: string;
}

export const scopeEventsApi = {
  getAll: () => apiCall<ScopeEvent[]>('/scope-events'),
  create: (data: Partial<ScopeEvent>) =>
    apiCall<ScopeEvent>('/scope-events', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ========== ACTIVITY LOGS ==========

export interface ActivityLog {
  _id: string;
  agent: 'sentinel' | 'watchdog' | 'bulldog';
  action: string;
  target: string;
  status: 'success' | 'warning' | 'pending' | 'active' | 'failed';
  details?: Record<string, unknown>;
  createdAt: string;
}

export const activitiesApi = {
  getAll: (limit: number = 20) => apiCall<ActivityLog[]>(`/activities?limit=${limit}`),
};

// ========== DASHBOARD ==========

export interface DashboardMetrics {
  totalReceivables: number;
  overdueAmount: number;
  activeContracts: number;
  atRiskContracts: number;
  collectionRate: string;
  avgRiskScore: number;
  activeNegotiations: number;
  negotiationWinRate: string;
  pendingReview: number;
  recentActivities: ActivityLog[];
}

export const dashboardApi = {
  getMetrics: () => apiCall<DashboardMetrics>('/dashboard/metrics'),
  seedDemo: () => apiCall<{ success: boolean; message: string; counts: Record<string, number> }>('/seed-demo', { method: 'POST' }),
};

// ========== WEBHOOKS (for Make.com) ==========

export const webhooksApi = {
  contractAnalyzed: (data: {
    contractId: string;
    analysis: Contract['aiAnalysis'];
    riskScore: number;
    clauses: Contract['clauses'];
    status?: Contract['status'];
  }) =>
    apiCall('/webhooks/contract-analyzed', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  invoiceChased: (data: {
    invoiceId: string;
    action: string;
    response?: string;
    successful: boolean;
  }) =>
    apiCall('/webhooks/invoice-chased', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  paymentReceived: (data: { invoiceId: string; paidAmount?: number }) =>
    apiCall('/webhooks/payment-received', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  scopeAnalyzed: (data: {
    contractId: string;
    userId?: string;
    source: string;
    message: string;
    isScopeCreep: boolean;
    reasoning?: string;
    estimatedHours?: number;
  }) =>
    apiCall('/webhooks/scope-analyzed', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  negotiationUpdate: (data: {
    negotiationId: string;
    sender: 'agent' | 'client' | 'user';
    content: string;
    sentimentScore?: number;
    strategyUsed?: string;
    newStatus?: Negotiation['status'];
    newPhase?: string;
    keyIssue?: string;
  }) =>
    apiCall('/webhooks/negotiation-update', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Health check
export const healthCheck = () => apiCall<{ status: string; timestamp: string }>('/health');
