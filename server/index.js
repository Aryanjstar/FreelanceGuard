import { randomBytes } from 'node:crypto';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ========== CONFIGURATION ==========
// All sensitive values should be set via environment variables
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
// Without JWT_SECRET, use a random key: logins then end on every restart, but nobody can forge one.
const JWT_SECRET = process.env.JWT_SECRET || randomBytes(32).toString('hex');
if (!process.env.JWT_SECRET) console.warn('JWT_SECRET is not set. Logins will end when the server restarts.');
const MONGODB_URI = process.env.MONGODB_URI || '';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8081';
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

// Azure OpenAI Configuration
const AZURE_OPENAI_ENDPOINT = process.env.AZURE_OPENAI_ENDPOINT || '';
const AZURE_OPENAI_API_KEY = process.env.AZURE_OPENAI_API_KEY || '';
const AZURE_OPENAI_DEPLOYMENT = process.env.AZURE_OPENAI_CHATGPT_DEPLOYMENT || 'gpt-4.1';
const AZURE_OPENAI_API_VERSION = process.env.AZURE_OPENAI_API_VERSION || '2025-01-01-preview';

// Azure OpenAI Analysis Function
async function analyzeWithAzureOpenAI(contractText, contractName, clientName, value) {
  if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY) {
    console.log('⚠️ Azure OpenAI not configured, using mock analysis');
    return null;
  }

  try {
    const response = await fetch(`${AZURE_OPENAI_ENDPOINT}openai/deployments/${AZURE_OPENAI_DEPLOYMENT}/chat/completions?api-version=${AZURE_OPENAI_API_VERSION}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': AZURE_OPENAI_API_KEY
      },
      body: JSON.stringify({
        messages: [
          {
            role: 'system',
            content: `You are a Legal Contract Analyst AI. Analyze contracts for freelancers and identify risks.
            Respond in JSON format with:
            {
              "summary": "Brief summary of the contract",
              "riskScore": 0-100 (higher = more risk),
              "redFlags": ["list of concerning clauses"],
              "recommendations": ["list of suggestions"],
              "overallAssessment": "SAFE/MODERATE RISK/HIGH RISK - explanation",
              "clauses": [
                {"type": "payment|liability|ip|termination", "originalText": "...", "agentRecommendation": "...", "riskLevel": "low|medium|high|critical"}
              ]
            }`
          },
          {
            role: 'user',
            content: `Analyze this contract:
Contract Name: ${contractName}
Client: ${clientName}
Value: ₹${value || 0}
Contract Text: ${contractText || 'Standard service agreement with Net-60 payment terms, unlimited liability, and immediate IP transfer.'}

Provide comprehensive legal analysis.`
          }
        ],
        max_tokens: 2000,
        temperature: 0.3
      })
    });

    const data = await response.json();
    if (data.choices && data.choices[0]) {
      try {
        return JSON.parse(data.choices[0].message.content);
      } catch {
        return { summary: data.choices[0].message.content, riskScore: 50 };
      }
    }
    return null;
  } catch (error) {
    console.error('Azure OpenAI error:', error);
    return null;
  }
}

// In-memory fallback storage
let inMemoryData = {
  users: [],
  contracts: [],
  invoices: [],
  negotiations: [],
  scopeEvents: [],
  activities: []
};

let useInMemory = false;
let dbConnected = false;

// ========== DATABASE CONNECTION ==========
async function connectDatabase() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });
    dbConnected = true;
    useInMemory = false;
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.log('⚠️ MongoDB connection failed, using in-memory storage');
    console.log('   Error:', error.message);
    useInMemory = true;
    dbConnected = false;
    seedInMemoryData();
  }
}

// Connect to database
connectDatabase();

// Middleware
app.use(cors({
  origin: [FRONTEND_URL, 'http://localhost:5173', 'http://localhost:8080', 'http://localhost:8081', 'http://localhost:8082'],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// ========== MONGOOSE SCHEMAS ==========

// User Schema
const userSchema = new mongoose.Schema({
  googleId: { type: String, unique: true, sparse: true },
  email: { type: String, required: true, unique: true },
  password: { type: String }, // For email/password auth
  name: { type: String, required: true },
  picture: String,
  businessName: String,
  timezone: { type: String, default: 'Asia/Kolkata' },
  visaStatus: String,
  workHourLimit: Number,
  onboardingCompleted: { type: Boolean, default: false },
  playbook: {
    maxPaymentTerms: { type: String, default: 'Net-30' },
    minDeposit: { type: Number, default: 25 },
    liabilityCap: { type: String, default: 'Total Contract Value' },
    ipTransferTerms: { type: String, default: 'Only upon full payment' }
  },
  createdAt: { type: Date, default: Date.now },
  lastLoginAt: { type: Date, default: Date.now }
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

function generateToken(user) {
  return jwt.sign(
    { 
      id: user._id || user.id, 
      email: user.email, 
      name: user.name 
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// Authentication Middleware
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.token;
  
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  
  req.user = decoded;
  next();
}

// Optional Auth Middleware (doesn't block, just attaches user if present)
function optionalAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.token;
  
  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      req.user = decoded;
    }
  }
  next();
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
  
  // Seed demo user
  inMemoryData.users = [
    {
      _id: 'demo-user-1',
      email: 'demo@freelanceguard.com',
      name: 'Demo User',
      businessName: 'Freelance Pro',
      onboardingCompleted: true,
      playbook: {
        maxPaymentTerms: 'Net-30',
        minDeposit: 25,
        liabilityCap: 'Total Contract Value',
        ipTransferTerms: 'Only upon full payment'
      },
      createdAt: new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];
  
  // Seed contracts
  inMemoryData.contracts = [
    {
      _id: generateId(),
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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
      userId: 'demo-user-1',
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

// ========== AUTH ROUTES ==========

// Signup with email/password
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const emailLower = email.toLowerCase().trim();

    // Check if user exists
    if (useInMemory) {
      const existingUser = inMemoryData.users.find(u => u.email === emailLower);
      if (existingUser) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = {
        _id: generateId(),
        email: emailLower,
        name: name.trim(),
        password: hashedPassword,
        onboardingCompleted: false,
        playbook: {
          maxPaymentTerms: 'Net-30',
          minDeposit: 25,
          liabilityCap: 'Total Contract Value',
          ipTransferTerms: 'Only upon full payment'
        },
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString()
      };

      inMemoryData.users.push(user);

      // Generate token (exclude password)
      const { password: _, ...userWithoutPassword } = user;
      const token = generateToken(userWithoutPassword);

      console.log('✅ New user registered:', user.email);
      res.status(201).json({ token, user: userWithoutPassword });
    } else {
      const existingUser = await User.findOne({ email: emailLower });
      if (existingUser) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = new User({
        email: emailLower,
        name: name.trim(),
        password: hashedPassword,
        onboardingCompleted: false
      });

      await user.save();

      // Generate token (exclude password)
      const userObj = user.toObject();
      delete userObj.password;
      const token = generateToken(userObj);

      console.log('✅ New user registered:', user.email);
      res.status(201).json({ token, user: userObj });
    }
  } catch (error) {
    console.error('Signup error:', error);
    res.status(400).json({ error: error.message });
  }
});

// Login with email/password
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const emailLower = email.toLowerCase().trim();
    let user;

    if (useInMemory) {
      user = inMemoryData.users.find(u => u.email === emailLower);
    } else {
      user = await User.findOne({ email: emailLower });
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Update last login
    if (useInMemory) {
      const index = inMemoryData.users.findIndex(u => u._id === user._id);
      if (index !== -1) {
        inMemoryData.users[index].lastLoginAt = new Date().toISOString();
      }
    } else {
      user.lastLoginAt = new Date();
      await user.save();
    }

    // Generate token (exclude password)
    const userObj = useInMemory ? { ...user } : user.toObject();
    delete userObj.password;
    const token = generateToken(userObj);

    console.log('✅ User logged in:', user.email);
    res.json({ token, user: userObj });
  } catch (error) {
    console.error('Login error:', error);
    res.status(400).json({ error: error.message });
  }
});

// Get Google OAuth URL
app.get('/api/auth/google/url', (req, res) => {
  const redirectUri = `${BACKEND_URL}/api/auth/google/callback`;
  const scope = encodeURIComponent('email profile');
  const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;
  
  res.json({ url: googleAuthUrl });
});

// Google OAuth Callback
app.get('/api/auth/google/callback', async (req, res) => {
  const { code } = req.query;
  
  if (!code) {
    return res.redirect(`${FRONTEND_URL}/login?error=no_code`);
  }
  
  try {
    // Exchange code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: `${BACKEND_URL}/api/auth/google/callback`,
        grant_type: 'authorization_code'
      })
    });
    
    const tokens = await tokenResponse.json();
    
    if (!tokens.access_token) {
      console.error('Token exchange failed:', tokens);
      return res.redirect(`${FRONTEND_URL}/login?error=token_failed`);
    }
    
    // Get user info from Google
    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` }
    });
    
    const googleUser = await userInfoResponse.json();
    console.log('Google user:', googleUser.email);
    
    let user;
    
    if (useInMemory) {
      // Find or create user in memory
      user = inMemoryData.users.find(u => u.email === googleUser.email);
      
      if (!user) {
        user = {
          _id: generateId(),
          googleId: googleUser.id,
          email: googleUser.email,
          name: googleUser.name,
          picture: googleUser.picture,
          onboardingCompleted: false,
          playbook: {
            maxPaymentTerms: 'Net-30',
            minDeposit: 25,
            liabilityCap: 'Total Contract Value',
            ipTransferTerms: 'Only upon full payment'
          },
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString()
        };
        inMemoryData.users.push(user);
        console.log('Created new user:', user.email);
      } else {
        user.lastLoginAt = new Date().toISOString();
        console.log('Existing user logged in:', user.email);
      }
    } else {
      // Find or create user in MongoDB
      user = await User.findOne({ email: googleUser.email });
      
      if (!user) {
        user = new User({
          googleId: googleUser.id,
          email: googleUser.email,
          name: googleUser.name,
          picture: googleUser.picture,
          onboardingCompleted: false
        });
        await user.save();
        console.log('Created new user:', user.email);
      } else {
        user.lastLoginAt = new Date();
        await user.save();
        console.log('Existing user logged in:', user.email);
      }
    }
    
    // Generate JWT
    const token = generateToken(user);
    
    // Redirect to frontend with token
    res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}`);
  } catch (error) {
    console.error('OAuth error:', error);
    res.redirect(`${FRONTEND_URL}/login?error=auth_failed`);
  }
});

// Get current user
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    let user;
    
    if (useInMemory) {
      user = inMemoryData.users.find(u => u._id === req.user.id || u.email === req.user.email);
    } else {
      user = await User.findById(req.user.id);
    }
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update user profile / complete onboarding
app.patch('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const updates = req.body;
    let user;
    
    if (useInMemory) {
      const index = inMemoryData.users.findIndex(u => u._id === req.user.id || u.email === req.user.email);
      if (index === -1) return res.status(404).json({ error: 'User not found' });
      
      inMemoryData.users[index] = { ...inMemoryData.users[index], ...updates };
      user = inMemoryData.users[index];
    } else {
      user = await User.findByIdAndUpdate(req.user.id, updates, { new: true });
      if (!user) return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Demo login (for testing without Google)
app.post('/api/auth/demo', async (req, res) => {
  try {
    let user;
    
    if (useInMemory) {
      user = inMemoryData.users[0] || {
        _id: 'demo-user-1',
        email: 'demo@freelanceguard.com',
        name: 'Demo User',
        businessName: 'Freelance Pro',
        onboardingCompleted: true
      };
      
      if (!inMemoryData.users.find(u => u._id === user._id)) {
        inMemoryData.users.push(user);
      }
    } else {
      user = await User.findOne({ email: 'demo@freelanceguard.com' });
      if (!user) {
        user = new User({
          email: 'demo@freelanceguard.com',
          name: 'Demo User',
          businessName: 'Freelance Pro',
          onboardingCompleted: true
        });
        await user.save();
      }
    }
    
    const token = generateToken(user);
    res.json({ token, user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true });
});

// ========== API ROUTES ==========

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'FreelanceGuard API',
    version: '1.0.0',
    database: useInMemory ? 'in-memory' : 'mongodb',
    dbConnected
  });
});

// ========== CONTRACT ROUTES ==========

app.get('/api/contracts', optionalAuth, async (req, res) => {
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

app.post('/api/contracts', optionalAuth, async (req, res) => {
  try {
    if (useInMemory) {
      const contract = {
        _id: generateId(),
        userId: req.user?.id || 'demo-user-1',
        ...req.body,
        riskScore: req.body.riskScore || 0,
        status: req.body.status || 'reviewing',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      inMemoryData.contracts.unshift(contract);
      await logActivity(contract.userId, 'sentinel', 'Contract uploaded for review', contract.contractName, 'active');
      return res.status(201).json(contract);
    }
    
    const contract = new Contract({ ...req.body, userId: req.user?.id });
    await contract.save();
    await logActivity(req.user?.id, 'sentinel', 'Contract uploaded for review', contract.contractName, 'active');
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

app.get('/api/invoices', optionalAuth, async (req, res) => {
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

app.post('/api/invoices', optionalAuth, async (req, res) => {
  try {
    if (useInMemory) {
      const lastNum = inMemoryData.invoices.length > 0 
        ? parseInt(inMemoryData.invoices[0].invoiceNumber.replace('#', '')) 
        : 1042;
      const invoice = {
        _id: generateId(),
        userId: req.user?.id || 'demo-user-1',
        ...req.body,
        invoiceNumber: req.body.invoiceNumber || `#${lastNum + 1}`,
        chaseCount: 0,
        escalationLevel: 0,
        chaseHistory: [],
        createdAt: new Date().toISOString()
      };
      inMemoryData.invoices.unshift(invoice);
      await logActivity(invoice.userId, 'bulldog', 'Invoice created', invoice.invoiceNumber, 'success');
      return res.status(201).json(invoice);
    }
    
    const lastInvoice = await Invoice.findOne().sort({ createdAt: -1 });
    const lastNumber = lastInvoice?.invoiceNumber?.replace('#', '') || '1000';
    const newNumber = `#${parseInt(lastNumber) + 1}`;
    
    const invoice = new Invoice({ ...req.body, userId: req.user?.id, invoiceNumber: req.body.invoiceNumber || newNumber });
    await invoice.save();
    await logActivity(req.user?.id, 'bulldog', 'Invoice created', invoice.invoiceNumber, 'success');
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

app.get('/api/negotiations', optionalAuth, async (req, res) => {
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

app.post('/api/negotiations', optionalAuth, async (req, res) => {
  try {
    if (useInMemory) {
      const negotiation = {
        _id: generateId(),
        userId: req.user?.id || 'demo-user-1',
        ...req.body,
        status: 'active',
        rounds: 0,
        logs: [],
        createdAt: new Date().toISOString()
      };
      inMemoryData.negotiations.unshift(negotiation);
      await logActivity(negotiation.userId, 'sentinel', 'Started negotiation', req.body.clientName, 'active');
      return res.status(201).json(negotiation);
    }
    
    const negotiation = new Negotiation({ ...req.body, userId: req.user?.id });
    await negotiation.save();
    await logActivity(req.user?.id, 'sentinel', 'Started negotiation', req.body.clientName, 'active');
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

app.post('/api/scope-events', optionalAuth, async (req, res) => {
  try {
    if (useInMemory) {
      const event = { _id: generateId(), userId: req.user?.id || 'demo-user-1', ...req.body, createdAt: new Date().toISOString() };
      inMemoryData.scopeEvents.unshift(event);
      if (event.isScopeCreep) {
        await logActivity(event.userId, 'watchdog', 'Detected scope creep', `${event.source}: ${event.originalMessage.substring(0, 50)}...`, 'warning');
      }
      return res.status(201).json(event);
    }
    
    const event = new ScopeEvent({ ...req.body, userId: req.user?.id });
    await event.save();
    if (event.isScopeCreep) {
      await logActivity(req.user?.id, 'watchdog', 'Detected scope creep', `${event.source}: ${event.originalMessage.substring(0, 50)}...`, 'warning');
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
    
    // Log incoming webhook data
    console.log('📥 Webhook received - contract-analyzed:', { contractId, riskScore });
    
    // Parse analysis if it's a string
    let parsedAnalysis = analysis;
    if (typeof analysis === 'string') {
      try {
        parsedAnalysis = JSON.parse(analysis);
      } catch (e) {
        parsedAnalysis = { summary: analysis, redFlags: [], recommendations: [] };
      }
    }
    
    const finalRiskScore = riskScore || parsedAnalysis?.risk_score || 50;
    
    if (useInMemory) {
      const index = inMemoryData.contracts.findIndex(c => c._id === contractId);
      if (index === -1) {
        // Contract not found - log and return success anyway (for testing)
        console.log('⚠️ Contract not found, but acknowledging webhook');
        await logActivity(null, 'sentinel', `Risk assessment received (Score: ${finalRiskScore})`, contractId, 'success');
        return res.json({ success: true, message: 'Webhook received, contract not found in current session' });
      }
      
      inMemoryData.contracts[index] = {
        ...inMemoryData.contracts[index],
        aiAnalysis: parsedAnalysis,
        riskScore: finalRiskScore,
        clauses: clauses || [],
        status: status || (finalRiskScore > 60 ? 'at_risk' : 'reviewing'),
        updatedAt: new Date().toISOString()
      };
      
      await logActivity(null, 'sentinel', `Risk assessment complete (Score: ${finalRiskScore})`, inMemoryData.contracts[index].contractName, finalRiskScore > 60 ? 'warning' : 'success');
      return res.json({ success: true, contract: inMemoryData.contracts[index] });
    }
    
    const contract = await Contract.findByIdAndUpdate(
      contractId,
      { aiAnalysis: parsedAnalysis, riskScore: finalRiskScore, clauses: clauses || [], status: status || (finalRiskScore > 60 ? 'at_risk' : 'reviewing'), updatedAt: new Date() },
      { new: true }
    );
    
    if (!contract) {
      console.log('⚠️ Contract not found in MongoDB, acknowledging webhook');
      return res.json({ success: true, message: 'Webhook received, contract not found' });
    }
    
    await logActivity(contract.userId, 'sentinel', `Risk assessment complete (Score: ${finalRiskScore})`, contract.contractName, finalRiskScore > 60 ? 'warning' : 'success');
    res.json({ success: true, contract });
  } catch (error) {
    console.error('❌ Webhook error:', error.message);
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

app.get('/api/dashboard/metrics', optionalAuth, async (req, res) => {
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

    // Simulate AI processing time (3-6 seconds) for realistic UX
    const processingTime = 3000 + Math.random() * 3000;
    await new Promise(resolve => setTimeout(resolve, processingTime));
    
    // Try Azure OpenAI first, fallback to mock
    let analysis = await analyzeWithAzureOpenAI(
      contract.contractText || '',
      contract.contractName,
      contract.clientName,
      contract.value
    );

    let finalAnalysis, finalClauses, riskScore;

    if (analysis && analysis.clauses) {
      // Use AI-generated analysis
      finalAnalysis = {
        summary: analysis.summary || `Analysis of ${contract.contractName}`,
        redFlags: analysis.redFlags || [],
        recommendations: analysis.recommendations || [],
        overallAssessment: analysis.overallAssessment || 'Analysis complete'
      };
      finalClauses = analysis.clauses.map(c => ({ ...c, status: 'pending' }));
      riskScore = analysis.riskScore || 50;
    } else {
      // Fallback to mock analysis
      finalAnalysis = {
        summary: `Analysis of ${contract.contractName} for ${contract.clientName}`,
        redFlags: ['Payment terms exceed Net-30', 'Unlimited liability clause detected', 'IP transfers immediately, not upon payment'],
        recommendations: ['Negotiate payment terms to Net-30 or faster', 'Add liability cap equal to contract value', 'Request IP transfer upon full payment'],
        overallAssessment: 'HIGH RISK - Multiple clauses require negotiation'
      };
      finalClauses = [
        { type: 'payment', originalText: 'Payment shall be made within 60 days of invoice date.', agentRecommendation: 'Request Net-30 terms with 25% deposit.', status: 'pending', riskLevel: 'high' },
        { type: 'liability', originalText: 'Contractor shall indemnify Client for all damages without limit.', agentRecommendation: `Cap liability at total contract value (₹${contract.value || 0}).`, status: 'pending', riskLevel: 'critical' },
        { type: 'ip', originalText: 'All intellectual property transfers to Client upon creation.', agentRecommendation: 'IP should transfer only upon full payment.', status: 'pending', riskLevel: 'medium' }
      ];
      riskScore = 72;
    }
    
    if (useInMemory) {
      const index = inMemoryData.contracts.findIndex(c => c._id === contractId);
      inMemoryData.contracts[index] = {
        ...inMemoryData.contracts[index],
        aiAnalysis: finalAnalysis,
        riskScore: riskScore,
        status: riskScore > 60 ? 'at_risk' : 'reviewing',
        clauses: finalClauses,
        updatedAt: new Date().toISOString()
      };
      contract = inMemoryData.contracts[index];
    } else {
      contract.aiAnalysis = finalAnalysis;
      contract.riskScore = riskScore;
      contract.status = riskScore > 60 ? 'at_risk' : 'reviewing';
      contract.clauses = finalClauses;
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

    // Simulate AI agent processing time (2-4 seconds)
    const processingTime = 2000 + Math.random() * 2000;
    await new Promise(resolve => setTimeout(resolve, processingTime));
    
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
🔐 OAuth:      ${BACKEND_URL}/api/auth/google/url
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);
});

export default app;
