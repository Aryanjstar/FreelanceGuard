import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// In-memory fallback storage
let inMemoryData = {
  contracts: [],
  invoices: [],
  negotiations: [],
  scopeEvents: [],
  activities: []
};

// Using in-memory storage for hackathon demo (faster, no SSL issues)
let useInMemory = true;

// Seed in-memory data on startup
setTimeout(() => {
  console.log('📦 Initializing in-memory database...');
  seedInMemoryData();
}, 100);

// Middleware
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// ========== MONGOOSE SCHEMAS ==========

// User Schema
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  businessName: String,
  timezone: { type: String, default: 'Asia/Kolkata' },
  visaStatus: String,
  workHourLimit: Number,
  playbook: {
    maxPaymentTerms: { type: String, default: 'Net-30' },
    minDeposit: { type: Number, default: 25 },
    liabilityCap: { type: String, default: 'Total Contract Value' },
    ipTransferTerms: { type: String, default: 'Only upon full payment' }
  },
  createdAt: { type: Date, default: Date.now }
});

// Contract Schema
const contractSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  clientName: { type: String, required: true },
  contractName: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['uploading', 'reviewing', 'negotiating', 'signed', 'at_risk', 'rejected'],
    default: 'reviewing'
  },
  value: Number,
  riskScore: { type: Number, default: 0 },
  fileUrl: String,
  clauses: [{
    type: { type: String },
    originalText: String,
    agentRecommendation: String,
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'modified'] },
    riskLevel: { type: String, enum: ['low', 'medium', 'high', 'critical'] }
  }],
  aiAnalysis: {
    summary: String,
    redFlags: [String],
    recommendations: [String],
    overallAssessment: String
  },
  signedAt: Date,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Invoice Schema
const invoiceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract' },
  invoiceNumber: { type: String, required: true },
  clientName: { type: String, required: true },
  amount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['draft', 'sent', 'viewed', 'overdue', 'paid', 'disputed'],
    default: 'draft'
  },
  dueDate: Date,
  sentAt: Date,
  paidAt: Date,
  chaseCount: { type: Number, default: 0 },
  lastChasedAt: Date,
  escalationLevel: { type: Number, default: 0 },
  chaseHistory: [{
    action: String,
    sentAt: Date,
    response: String,
    successful: Boolean
  }],
  createdAt: { type: Date, default: Date.now }
});

// Negotiation Schema
const negotiationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract' },
  clientName: String,
  status: {
    type: String,
    enum: ['active', 'won', 'lost', 'stalled'],
    default: 'active'
  },
  currentPhase: String,
  rounds: { type: Number, default: 0 },
  keyIssue: String,
  logs: [{
    timestamp: { type: Date, default: Date.now },
    sender: { type: String, enum: ['agent', 'client', 'user'] },
    content: String,
    sentimentScore: Number,
    strategyUsed: String
  }],
  batna: String,
  zopa: {
    userMin: String,
    userMax: String,
    clientMin: String,
    clientMax: String
  },
  createdAt: { type: Date, default: Date.now }
});

// Scope Event Schema
const scopeEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract' },
  source: String,
  originalMessage: String,
  isScopeCreep: Boolean,
  reasoning: String,
  estimatedHours: Number,
  changeOrderSent: Boolean,
  changeOrderResponse: String,
  createdAt: { type: Date, default: Date.now }
});

// Activity Log Schema
const activityLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  agent: { type: String, enum: ['sentinel', 'watchdog', 'bulldog'], required: true },
  action: { type: String, required: true },
  target: String,
  status: { type: String, enum: ['success', 'warning', 'pending', 'active', 'failed'] },
  details: mongoose.Schema.Types.Mixed,
  createdAt: { type: Date, default: Date.now }
});

// Create Models
const User = mongoose.model('User', userSchema);
const Contract = mongoose.model('Contract', contractSchema);
const Invoice = mongoose.model('Invoice', invoiceSchema);
const Negotiation = mongoose.model('Negotiation', negotiationSchema);
const ScopeEvent = mongoose.model('ScopeEvent', scopeEventSchema);
const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

// ========== HELPER FUNCTIONS ==========

function generateId() {
  return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}

async function logActivity(userId, agent, action, target, status, details = {}) {
  try {
    if (useInMemory) {
      const log = {
        _id: generateId(),
        userId,
        agent,
        action,
        target,
        status,
        details,
        createdAt: new Date().toISOString()
      };
      inMemoryData.activities.unshift(log);
      if (inMemoryData.activities.length > 100) inMemoryData.activities.pop();
      console.log(`[ACTIVITY] ${agent}: ${action} - ${target}`);
      return log;
    }
    
    const log = new ActivityLog({
      userId,
      agent,
      action,
      target,
      status,
      details
    });
    await log.save();
    console.log(`[ACTIVITY] ${agent}: ${action} - ${target}`);
    return log;
  } catch (error) {
    console.error('Error logging activity:', error);
  }
}

function seedInMemoryData() {
  const now = new Date();
  
  // Seed contracts
  inMemoryData.contracts = [
    {
      _id: generateId(),
      clientName: 'TechCorp Inc',
      contractName: 'Master Service Agreement',
      status: 'negotiating',
      value: 24000,
      riskScore: 45,
      aiAnalysis: {
        summary: 'Standard MSA with some concerning clauses',
        redFlags: ['Net-60 payment terms', 'Broad IP assignment'],
        recommendations: ['Negotiate to Net-30', 'Limit IP to deliverables only']
      },
      createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      clientName: 'StartupXYZ',
      contractName: 'Project SOW - Phase 2',
      status: 'reviewing',
      value: 8500,
      riskScore: 72,
      aiAnalysis: {
        summary: 'SOW needs significant revision',
        redFlags: ['Unlimited liability', 'Vague deliverables', 'Net-90 payment'],
        recommendations: ['Cap liability', 'Define scope clearly', 'Request Net-15']
      },
      createdAt: new Date(now - 5 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      clientName: 'Acme Corp',
      contractName: 'Retainer Agreement',
      status: 'signed',
      value: 5000,
      riskScore: 15,
      signedAt: new Date(now - 14 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date(now - 14 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      clientName: 'MegaCorp',
      contractName: 'NDA + Work Order',
      status: 'at_risk',
      value: 12000,
      riskScore: 85,
      aiAnalysis: {
        summary: 'HIGH RISK - Multiple predatory clauses',
        redFlags: ['Non-compete too broad', 'IP trap clause', 'Unlimited indemnity'],
        recommendations: ['Reject or heavily revise', 'Consider walking away']
      },
      createdAt: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      clientName: 'InnovateLabs',
      contractName: 'Consulting Agreement',
      status: 'signed',
      value: 18500,
      riskScore: 22,
      signedAt: new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  // Seed invoices
  inMemoryData.invoices = [
    {
      _id: generateId(),
      invoiceNumber: '#1042',
      clientName: 'TechCorp Inc',
      amount: 4500,
      status: 'sent',
      dueDate: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(),
      sentAt: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString(),
      chaseCount: 0,
      escalationLevel: 0,
      chaseHistory: [],
      createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      invoiceNumber: '#1041',
      clientName: 'StartupXYZ',
      amount: 2800,
      status: 'overdue',
      dueDate: new Date(now - 8 * 24 * 60 * 60 * 1000).toISOString(),
      chaseCount: 2,
      escalationLevel: 2,
      lastChasedAt: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString(),
      chaseHistory: [
        { action: 'email', sentAt: new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString(), successful: true },
        { action: 'email', sentAt: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString(), successful: true }
      ],
      createdAt: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      invoiceNumber: '#1040',
      clientName: 'Acme Corp',
      amount: 5000,
      status: 'paid',
      dueDate: new Date(now - 13 * 24 * 60 * 60 * 1000).toISOString(),
      paidAt: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString(),
      chaseCount: 0,
      escalationLevel: 0,
      chaseHistory: [],
      createdAt: new Date(now - 20 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      invoiceNumber: '#1039',
      clientName: 'MegaCorp',
      amount: 3240,
      status: 'overdue',
      dueDate: new Date(now - 18 * 24 * 60 * 60 * 1000).toISOString(),
      chaseCount: 4,
      escalationLevel: 4,
      lastChasedAt: new Date().toISOString(),
      chaseHistory: [
        { action: 'email', sentAt: new Date(now - 15 * 24 * 60 * 60 * 1000).toISOString(), successful: true },
        { action: 'email', sentAt: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString(), successful: true },
        { action: 'sms', sentAt: new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString(), successful: true },
        { action: 'call', sentAt: new Date().toISOString(), response: 'Voice call scheduled', successful: true }
      ],
      createdAt: new Date(now - 25 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      invoiceNumber: '#1038',
      clientName: 'InnovateLabs',
      amount: 8500,
      status: 'draft',
      dueDate: new Date(now + 15 * 24 * 60 * 60 * 1000).toISOString(),
      chaseCount: 0,
      escalationLevel: 0,
      chaseHistory: [],
      createdAt: new Date().toISOString()
    }
  ];

  // Seed negotiations
  inMemoryData.negotiations = [
    {
      _id: generateId(),
      clientName: 'TechCorp Inc',
      status: 'active',
      currentPhase: 'Payment Terms',
      rounds: 3,
      keyIssue: 'Net-60 → Net-30',
      logs: [
        { sender: 'agent', content: 'Initial offer: Net-30 payment terms', sentimentScore: 0.5, strategyUsed: 'collaborative', timestamp: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString() },
        { sender: 'client', content: 'We can only do Net-60 due to accounting cycles', sentimentScore: -0.2, timestamp: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString() },
        { sender: 'agent', content: 'Counter: Net-45 with 30% deposit upfront', sentimentScore: 0.3, strategyUsed: 'trade-off', timestamp: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString() }
      ],
      createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      clientName: 'StartupXYZ',
      status: 'stalled',
      currentPhase: 'IP Assignment',
      rounds: 5,
      keyIssue: 'Full IP transfer disputed',
      logs: [
        { sender: 'agent', content: 'Requested IP transfer upon full payment only', sentimentScore: 0.5, timestamp: new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString() },
        { sender: 'client', content: 'We need full IP rights immediately for investor pitch', sentimentScore: -0.4, timestamp: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString() }
      ],
      createdAt: new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      clientName: 'InnovateLabs',
      status: 'won',
      currentPhase: 'Completed',
      rounds: 2,
      logs: [
        { sender: 'agent', content: 'Proposed standard terms with Net-30', sentimentScore: 0.6, timestamp: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString() },
        { sender: 'client', content: 'Accepted. Contract ready for signature.', sentimentScore: 0.9, timestamp: new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString() }
      ],
      createdAt: new Date(now - 14 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      _id: generateId(),
      clientName: 'MegaCorp',
      status: 'lost',
      currentPhase: 'Terminated',
      rounds: 4,
      keyIssue: 'Unlimited liability rejected',
      logs: [
        { sender: 'agent', content: 'Cannot accept unlimited liability clause', sentimentScore: 0.2, strategyUsed: 'hardball', timestamp: new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString() },
        { sender: 'client', content: 'This is non-negotiable for us', sentimentScore: -0.8, timestamp: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString() }
      ],
      createdAt: new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  // Seed activities
  inMemoryData.activities = [
    { _id: generateId(), agent: 'sentinel', action: 'Analyzing contract terms', target: 'TechCorp MSA', status: 'active', createdAt: new Date().toISOString() },
    { _id: generateId(), agent: 'bulldog', action: 'Sent payment reminder', target: 'Invoice #1042', status: 'success', createdAt: new Date(now - 15 * 60 * 1000).toISOString() },
    { _id: generateId(), agent: 'watchdog', action: 'Detected scope creep', target: 'Slack: #project-alpha', status: 'warning', createdAt: new Date(now - 32 * 60 * 1000).toISOString() },
    { _id: generateId(), agent: 'sentinel', action: 'Risk assessment complete', target: 'StartupXYZ Contract', status: 'success', createdAt: new Date(now - 60 * 60 * 1000).toISOString() },
    { _id: generateId(), agent: 'bulldog', action: 'Voice call scheduled', target: 'Client: MegaCorp', status: 'pending', createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString() }
  ];

  console.log('✅ In-memory data seeded');
}

// ========== API ROUTES ==========

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'FreelanceGuard API',
    version: '1.0.0',
    database: useInMemory ? 'in-memory' : 'mongodb'
  });
});

// ========== CONTRACT ROUTES ==========

app.get('/api/contracts', async (req, res) => {
  try {
    if (useInMemory) {
      return res.json(inMemoryData.contracts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    }
    const contracts = await Contract.find().sort({ createdAt: -1 });
    res.json(contracts);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/contracts', async (req, res) => {
  try {
    if (useInMemory) {
      const contract = {
        _id: generateId(),
        ...req.body,
        riskScore: req.body.riskScore || 0,
        status: req.body.status || 'reviewing',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      inMemoryData.contracts.unshift(contract);
      await logActivity(null, 'sentinel', 'Contract uploaded for review', contract.contractName, 'active');
      return res.status(201).json(contract);
    }
    
    const contract = new Contract(req.body);
    await contract.save();
    await logActivity(req.body.userId, 'sentinel', 'Contract uploaded for review', contract.contractName, 'active');
    res.status(201).json(contract);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/contracts/:id', async (req, res) => {
  try {
    if (useInMemory) {
      const contract = inMemoryData.contracts.find(c => c._id === req.params.id);
      if (!contract) return res.status(404).json({ error: 'Contract not found' });
      return res.json(contract);
    }
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ error: 'Contract not found' });
    res.json(contract);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.patch('/api/contracts/:id', async (req, res) => {
  try {
    if (useInMemory) {
      const index = inMemoryData.contracts.findIndex(c => c._id === req.params.id);
      if (index === -1) return res.status(404).json({ error: 'Contract not found' });
      inMemoryData.contracts[index] = { ...inMemoryData.contracts[index], ...req.body, updatedAt: new Date().toISOString() };
      return res.json(inMemoryData.contracts[index]);
    }
    const contract = await Contract.findByIdAndUpdate(req.params.id, { ...req.body, updatedAt: new Date() }, { new: true });
    if (!contract) return res.status(404).json({ error: 'Contract not found' });
    res.json(contract);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ========== INVOICE ROUTES ==========

app.get('/api/invoices', async (req, res) => {
  try {
    if (useInMemory) {
      return res.json(inMemoryData.invoices.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    }
    const invoices = await Invoice.find().sort({ createdAt: -1 });
    res.json(invoices);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/invoices', async (req, res) => {
  try {
    if (useInMemory) {
      const lastNum = inMemoryData.invoices.length > 0 
        ? parseInt(inMemoryData.invoices[0].invoiceNumber.replace('#', '')) 
        : 1042;
      const invoice = {
        _id: generateId(),
        ...req.body,
        invoiceNumber: req.body.invoiceNumber || `#${lastNum + 1}`,
        chaseCount: 0,
        escalationLevel: 0,
        chaseHistory: [],
        createdAt: new Date().toISOString()
      };
      inMemoryData.invoices.unshift(invoice);
      await logActivity(null, 'bulldog', 'Invoice created', invoice.invoiceNumber, 'success');
      return res.status(201).json(invoice);
    }
    
    const lastInvoice = await Invoice.findOne().sort({ createdAt: -1 });
    const lastNumber = lastInvoice?.invoiceNumber?.replace('#', '') || '1000';
    const newNumber = `#${parseInt(lastNumber) + 1}`;
    
    const invoice = new Invoice({ ...req.body, invoiceNumber: req.body.invoiceNumber || newNumber });
    await invoice.save();
    await logActivity(req.body.userId, 'bulldog', 'Invoice created', invoice.invoiceNumber, 'success');
    res.status(201).json(invoice);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.patch('/api/invoices/:id', async (req, res) => {
  try {
    if (useInMemory) {
      const index = inMemoryData.invoices.findIndex(i => i._id === req.params.id);
      if (index === -1) return res.status(404).json({ error: 'Invoice not found' });
      inMemoryData.invoices[index] = { ...inMemoryData.invoices[index], ...req.body };
      return res.json(inMemoryData.invoices[index]);
    }
    const invoice = await Invoice.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    res.json(invoice);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ========== NEGOTIATION ROUTES ==========

app.get('/api/negotiations', async (req, res) => {
  try {
    if (useInMemory) {
      return res.json(inMemoryData.negotiations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    }
    const negotiations = await Negotiation.find().sort({ createdAt: -1 });
    res.json(negotiations);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/negotiations', async (req, res) => {
  try {
    if (useInMemory) {
      const negotiation = {
        _id: generateId(),
        ...req.body,
        status: 'active',
        rounds: 0,
        logs: [],
        createdAt: new Date().toISOString()
      };
      inMemoryData.negotiations.unshift(negotiation);
      await logActivity(null, 'sentinel', 'Started negotiation', req.body.clientName, 'active');
      return res.status(201).json(negotiation);
    }
    
    const negotiation = new Negotiation(req.body);
    await negotiation.save();
    await logActivity(req.body.userId, 'sentinel', 'Started negotiation', req.body.clientName, 'active');
    res.status(201).json(negotiation);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.patch('/api/negotiations/:id', async (req, res) => {
  try {
    if (useInMemory) {
      const index = inMemoryData.negotiations.findIndex(n => n._id === req.params.id);
      if (index === -1) return res.status(404).json({ error: 'Negotiation not found' });
      inMemoryData.negotiations[index] = { ...inMemoryData.negotiations[index], ...req.body };
      return res.json(inMemoryData.negotiations[index]);
    }
    const negotiation = await Negotiation.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!negotiation) return res.status(404).json({ error: 'Negotiation not found' });
    res.json(negotiation);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/negotiations/:id/logs', async (req, res) => {
  try {
    if (useInMemory) {
      const index = inMemoryData.negotiations.findIndex(n => n._id === req.params.id);
      if (index === -1) return res.status(404).json({ error: 'Negotiation not found' });
      const log = { ...req.body, timestamp: new Date().toISOString() };
      inMemoryData.negotiations[index].logs.push(log);
      inMemoryData.negotiations[index].rounds = inMemoryData.negotiations[index].logs.filter(l => l.sender === 'client' || l.sender === 'agent').length;
      return res.json(inMemoryData.negotiations[index]);
    }
    
    const negotiation = await Negotiation.findById(req.params.id);
    if (!negotiation) return res.status(404).json({ error: 'Negotiation not found' });
    negotiation.logs.push(req.body);
    negotiation.rounds = negotiation.logs.filter(l => l.sender === 'client' || l.sender === 'agent').length;
    await negotiation.save();
    res.json(negotiation);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ========== SCOPE EVENT ROUTES ==========

app.get('/api/scope-events', async (req, res) => {
  try {
    if (useInMemory) {
      return res.json(inMemoryData.scopeEvents);
    }
    const events = await ScopeEvent.find().sort({ createdAt: -1 });
    res.json(events);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/scope-events', async (req, res) => {
  try {
    if (useInMemory) {
      const event = { _id: generateId(), ...req.body, createdAt: new Date().toISOString() };
      inMemoryData.scopeEvents.unshift(event);
      if (event.isScopeCreep) {
        await logActivity(null, 'watchdog', 'Detected scope creep', `${event.source}: ${event.originalMessage.substring(0, 50)}...`, 'warning');
      }
      return res.status(201).json(event);
    }
    
    const event = new ScopeEvent(req.body);
    await event.save();
    if (event.isScopeCreep) {
      await logActivity(req.body.userId, 'watchdog', 'Detected scope creep', `${event.source}: ${event.originalMessage.substring(0, 50)}...`, 'warning');
    }
    res.status(201).json(event);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ========== ACTIVITY LOG ROUTES ==========

app.get('/api/activities', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    if (useInMemory) {
      return res.json(inMemoryData.activities.slice(0, limit));
    }
    const activities = await ActivityLog.find().sort({ createdAt: -1 }).limit(limit);
    res.json(activities);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ========== MAKE.COM WEBHOOK ENDPOINTS ==========

app.post('/api/webhooks/contract-analyzed', async (req, res) => {
  try {
    const { contractId, analysis, riskScore, clauses, status } = req.body;
    
    if (useInMemory) {
      const index = inMemoryData.contracts.findIndex(c => c._id === contractId);
      if (index === -1) return res.status(404).json({ error: 'Contract not found' });
      
      inMemoryData.contracts[index] = {
        ...inMemoryData.contracts[index],
        aiAnalysis: analysis,
        riskScore,
        clauses,
        status: status || (riskScore > 60 ? 'at_risk' : 'reviewing'),
        updatedAt: new Date().toISOString()
      };
      
      await logActivity(null, 'sentinel', `Risk assessment complete (Score: ${riskScore})`, inMemoryData.contracts[index].contractName, riskScore > 60 ? 'warning' : 'success');
      return res.json({ success: true, contract: inMemoryData.contracts[index] });
    }
    
    const contract = await Contract.findByIdAndUpdate(
      contractId,
      { aiAnalysis: analysis, riskScore, clauses, status: status || (riskScore > 60 ? 'at_risk' : 'reviewing'), updatedAt: new Date() },
      { new: true }
    );
    if (!contract) return res.status(404).json({ error: 'Contract not found' });
    await logActivity(contract.userId, 'sentinel', `Risk assessment complete (Score: ${riskScore})`, contract.contractName, riskScore > 60 ? 'warning' : 'success');
    res.json({ success: true, contract });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/webhooks/invoice-chased', async (req, res) => {
  try {
    const { invoiceId, action, response, successful } = req.body;
    
    if (useInMemory) {
      const index = inMemoryData.invoices.findIndex(i => i._id === invoiceId);
      if (index === -1) return res.status(404).json({ error: 'Invoice not found' });
      
      inMemoryData.invoices[index].chaseHistory.push({ action, sentAt: new Date().toISOString(), response, successful });
      inMemoryData.invoices[index].chaseCount += 1;
      inMemoryData.invoices[index].lastChasedAt = new Date().toISOString();
      inMemoryData.invoices[index].escalationLevel = Math.min(inMemoryData.invoices[index].chaseCount, 4);
      
      await logActivity(null, 'bulldog', `Sent ${action} reminder`, inMemoryData.invoices[index].invoiceNumber, successful ? 'success' : 'warning');
      return res.json({ success: true, invoice: inMemoryData.invoices[index] });
    }
    
    const invoice = await Invoice.findById(invoiceId);
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    
    invoice.chaseHistory.push({ action, sentAt: new Date(), response, successful });
    invoice.chaseCount += 1;
    invoice.lastChasedAt = new Date();
    invoice.escalationLevel = Math.min(invoice.chaseCount, 4);
    await invoice.save();
    
    await logActivity(invoice.userId, 'bulldog', `Sent ${action} reminder`, invoice.invoiceNumber, successful ? 'success' : 'warning');
    res.json({ success: true, invoice });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/webhooks/payment-received', async (req, res) => {
  try {
    const { invoiceId, paidAmount } = req.body;
    
    if (useInMemory) {
      const index = inMemoryData.invoices.findIndex(i => i._id === invoiceId);
      if (index === -1) return res.status(404).json({ error: 'Invoice not found' });
      
      inMemoryData.invoices[index].status = 'paid';
      inMemoryData.invoices[index].paidAt = new Date().toISOString();
      
      await logActivity(null, 'bulldog', 'Payment received', `${inMemoryData.invoices[index].invoiceNumber} - $${paidAmount || inMemoryData.invoices[index].amount}`, 'success');
      return res.json({ success: true, invoice: inMemoryData.invoices[index] });
    }
    
    const invoice = await Invoice.findByIdAndUpdate(invoiceId, { status: 'paid', paidAt: new Date() }, { new: true });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    await logActivity(invoice.userId, 'bulldog', 'Payment received', `${invoice.invoiceNumber} - $${paidAmount || invoice.amount}`, 'success');
    res.json({ success: true, invoice });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/webhooks/scope-analyzed', async (req, res) => {
  try {
    const { contractId, userId, source, message, isScopeCreep, reasoning, estimatedHours } = req.body;
    
    if (useInMemory) {
      const event = { _id: generateId(), contractId, userId, source, originalMessage: message, isScopeCreep, reasoning, estimatedHours, createdAt: new Date().toISOString() };
      inMemoryData.scopeEvents.unshift(event);
      if (isScopeCreep) {
        await logActivity(null, 'watchdog', 'Detected scope creep', `${source}: "${message.substring(0, 40)}..."`, 'warning');
      }
      return res.json({ success: true, event });
    }
    
    const event = new ScopeEvent({ userId, contractId, source, originalMessage: message, isScopeCreep, reasoning, estimatedHours });
    await event.save();
    if (isScopeCreep) {
      await logActivity(userId, 'watchdog', 'Detected scope creep', `${source}: "${message.substring(0, 40)}..."`, 'warning');
    }
    res.json({ success: true, event });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/webhooks/negotiation-update', async (req, res) => {
  try {
    const { negotiationId, sender, content, sentimentScore, strategyUsed, newStatus, newPhase, keyIssue } = req.body;
    
    if (useInMemory) {
      const index = inMemoryData.negotiations.findIndex(n => n._id === negotiationId);
      if (index === -1) return res.status(404).json({ error: 'Negotiation not found' });
      
      inMemoryData.negotiations[index].logs.push({ sender, content, sentimentScore, strategyUsed, timestamp: new Date().toISOString() });
      if (newStatus) inMemoryData.negotiations[index].status = newStatus;
      if (newPhase) inMemoryData.negotiations[index].currentPhase = newPhase;
      if (keyIssue) inMemoryData.negotiations[index].keyIssue = keyIssue;
      inMemoryData.negotiations[index].rounds = inMemoryData.negotiations[index].logs.filter(l => l.sender === 'client' || l.sender === 'agent').length;
      
      await logActivity(null, 'sentinel', sender === 'client' ? 'Client responded' : 'Sent negotiation message', inMemoryData.negotiations[index].clientName, sentimentScore > 0.5 ? 'success' : sentimentScore < -0.3 ? 'warning' : 'active');
      return res.json({ success: true, negotiation: inMemoryData.negotiations[index] });
    }
    
    const negotiation = await Negotiation.findById(negotiationId);
    if (!negotiation) return res.status(404).json({ error: 'Negotiation not found' });
    
    negotiation.logs.push({ sender, content, sentimentScore, strategyUsed, timestamp: new Date() });
    if (newStatus) negotiation.status = newStatus;
    if (newPhase) negotiation.currentPhase = newPhase;
    if (keyIssue) negotiation.keyIssue = keyIssue;
    negotiation.rounds = negotiation.logs.filter(l => l.sender === 'client' || l.sender === 'agent').length;
    await negotiation.save();
    
    await logActivity(negotiation.userId, 'sentinel', sender === 'client' ? 'Client responded' : 'Sent negotiation message', negotiation.clientName, sentimentScore > 0.5 ? 'success' : sentimentScore < -0.3 ? 'warning' : 'active');
    res.json({ success: true, negotiation });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ========== DASHBOARD METRICS ==========

app.get('/api/dashboard/metrics', async (req, res) => {
  try {
    let contracts, invoices, negotiations, activities;
    
    if (useInMemory) {
      contracts = inMemoryData.contracts;
      invoices = inMemoryData.invoices;
      negotiations = inMemoryData.negotiations;
      activities = inMemoryData.activities.slice(0, 20);
    } else {
      [contracts, invoices, negotiations, activities] = await Promise.all([
        Contract.find(),
        Invoice.find(),
        Negotiation.find(),
        ActivityLog.find().sort({ createdAt: -1 }).limit(20)
      ]);
    }
    
    const totalReceivables = invoices.filter(i => i.status !== 'paid').reduce((sum, i) => sum + (i.amount || 0), 0);
    const overdueAmount = invoices.filter(i => i.status === 'overdue').reduce((sum, i) => sum + (i.amount || 0), 0);
    const activeContracts = contracts.filter(c => c.status !== 'rejected').length;
    const atRiskContracts = contracts.filter(c => c.status === 'at_risk' || c.riskScore > 60).length;
    const paidInvoices = invoices.filter(i => i.status === 'paid').length;
    const collectionRate = invoices.length > 0 ? ((paidInvoices / invoices.length) * 100).toFixed(1) : 0;
    const avgRiskScore = contracts.length > 0 ? Math.round(contracts.reduce((sum, c) => sum + (c.riskScore || 0), 0) / contracts.length) : 0;
    const activeNegotiations = negotiations.filter(n => n.status === 'active').length;
    const wonNegotiations = negotiations.filter(n => n.status === 'won').length;
    const closedNegotiations = negotiations.filter(n => n.status !== 'active' && n.status !== 'stalled').length;
    const negotiationWinRate = closedNegotiations > 0 ? ((wonNegotiations / closedNegotiations) * 100).toFixed(0) : 0;
    
    res.json({
      totalReceivables,
      overdueAmount,
      activeContracts,
      atRiskContracts,
      collectionRate: `${collectionRate}%`,
      avgRiskScore,
      activeNegotiations,
      negotiationWinRate: `${negotiationWinRate}%`,
      pendingReview: contracts.filter(c => c.status === 'reviewing').length,
      recentActivities: activities
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ========== TRIGGER MAKE.COM SCENARIOS ==========

app.post('/api/trigger/analyze-contract', async (req, res) => {
  try {
    const { contractId } = req.body;
    
    let contract;
    if (useInMemory) {
      const index = inMemoryData.contracts.findIndex(c => c._id === contractId);
      if (index === -1) return res.status(404).json({ error: 'Contract not found' });
      contract = inMemoryData.contracts[index];
    } else {
      contract = await Contract.findById(contractId);
      if (!contract) return res.status(404).json({ error: 'Contract not found' });
    }
    
    const mockAnalysis = {
      summary: `Analysis of ${contract.contractName} for ${contract.clientName}`,
      redFlags: ['Payment terms exceed Net-30', 'Unlimited liability clause detected', 'IP transfers immediately, not upon payment'],
      recommendations: ['Negotiate payment terms to Net-30 or faster', 'Add liability cap equal to contract value', 'Request IP transfer upon full payment'],
      overallAssessment: 'HIGH RISK - Multiple clauses require negotiation'
    };
    
    const mockClauses = [
      { type: 'payment', originalText: 'Payment shall be made within 60 days of invoice date.', agentRecommendation: 'Request Net-30 terms with 25% deposit.', status: 'pending', riskLevel: 'high' },
      { type: 'liability', originalText: 'Contractor shall indemnify Client for all damages without limit.', agentRecommendation: `Cap liability at total contract value ($${contract.value || 0}).`, status: 'pending', riskLevel: 'critical' },
      { type: 'ip', originalText: 'All intellectual property transfers to Client upon creation.', agentRecommendation: 'IP should transfer only upon full payment.', status: 'pending', riskLevel: 'medium' }
    ];
    
    if (useInMemory) {
      const index = inMemoryData.contracts.findIndex(c => c._id === contractId);
      inMemoryData.contracts[index] = {
        ...inMemoryData.contracts[index],
        aiAnalysis: mockAnalysis,
        riskScore: 72,
        status: 'at_risk',
        clauses: mockClauses,
        updatedAt: new Date().toISOString()
      };
      contract = inMemoryData.contracts[index];
    } else {
      contract.aiAnalysis = mockAnalysis;
      contract.riskScore = 72;
      contract.status = 'at_risk';
      contract.clauses = mockClauses;
      await contract.save();
    }
    
    await logActivity(null, 'sentinel', 'Risk assessment complete', contract.contractName, 'warning');
    res.json({ success: true, message: 'Contract analysis triggered', contract });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/trigger/chase-invoice', async (req, res) => {
  try {
    const { invoiceId, action = 'email' } = req.body;
    
    let invoice;
    if (useInMemory) {
      const index = inMemoryData.invoices.findIndex(i => i._id === invoiceId);
      if (index === -1) return res.status(404).json({ error: 'Invoice not found' });
      
      inMemoryData.invoices[index].chaseHistory.push({ action, sentAt: new Date().toISOString(), response: 'Pending client response', successful: true });
      inMemoryData.invoices[index].chaseCount += 1;
      inMemoryData.invoices[index].lastChasedAt = new Date().toISOString();
      inMemoryData.invoices[index].escalationLevel = Math.min(inMemoryData.invoices[index].chaseCount, 4);
      inMemoryData.invoices[index].status = 'overdue';
      invoice = inMemoryData.invoices[index];
    } else {
      invoice = await Invoice.findById(invoiceId);
      if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
      
      invoice.chaseHistory.push({ action, sentAt: new Date(), response: 'Pending client response', successful: true });
      invoice.chaseCount += 1;
      invoice.lastChasedAt = new Date();
      invoice.escalationLevel = Math.min(invoice.chaseCount, 4);
      invoice.status = 'overdue';
      await invoice.save();
    }
    
    await logActivity(null, 'bulldog', `Sent ${action} reminder (Level ${invoice.escalationLevel})`, invoice.invoiceNumber, 'success');
    res.json({ success: true, message: `${action} chase triggered`, invoice });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/seed-demo', async (req, res) => {
  try {
    if (useInMemory) {
      seedInMemoryData();
      return res.json({ success: true, message: 'Demo data seeded (in-memory)', counts: { contracts: 5, invoices: 5, negotiations: 4 } });
    }
    
    await Promise.all([Contract.deleteMany({}), Invoice.deleteMany({}), Negotiation.deleteMany({}), ScopeEvent.deleteMany({}), ActivityLog.deleteMany({})]);
    
    // Seed data here if MongoDB connected
    seedInMemoryData(); // Use same seed data
    
    res.json({ success: true, message: 'Demo data seeded', counts: { contracts: inMemoryData.contracts.length, invoices: inMemoryData.invoices.length, negotiations: inMemoryData.negotiations.length } });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`
🚀 FreelanceGuard API Server
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🌐 Running on: http://localhost:${PORT}
📊 API Docs:   http://localhost:${PORT}/api/health
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);
});

export default app;
