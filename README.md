# 🛡️ FreelanceGuard

**Autonomous Revenue Operations System for Freelancers**

AI Agents that run your business while you focus on your craft.

![FreelanceGuard Dashboard](https://img.shields.io/badge/Status-Active-success)
![License](https://img.shields.io/badge/License-MIT-blue)
![Node](https://img.shields.io/badge/Node-18+-green)

## 🎯 Problem Statement

Freelancers face the "Department of One" paradox - they must be expert-level in their craft while simultaneously managing:
- 📜 Legal contracts (no lawyer)
- 💰 Accounts receivable (no finance team)
- 📋 Project scope (no PM)
- ✅ Compliance (no HR)

**Statistics:**
- 63% of freelancers experience payment delays >30 days
- 18% carry completely unpaid invoices (~$3,000 average)
- 85% cannot afford legal counsel for contract review

## 🚀 Solution

FreelanceGuard provides three AI agents that autonomously handle business operations:

### 🛡️ Legal Sentinel
- AI-powered contract analysis
- Risk scoring (0-100)
- Clause-by-clause recommendations
- Autonomous negotiation

### 👁️ Scope Watchdog
- Real-time message monitoring
- Scope creep detection
- Automatic change order drafting

### 💰 Finance Bulldog
- Automated invoice chasing
- Multi-channel escalation (Email → SMS → Voice)
- Payment tracking & collection optimization

## 🛠️ Tech Stack

- **Frontend:** React 18 + TypeScript + Tailwind CSS + shadcn/ui
- **Backend:** Express.js + Node.js
- **Database:** MongoDB / In-memory
- **Orchestration:** Make.com
- **AI:** Azure OpenAI GPT-4o
- **Build:** Vite

## 📦 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/FreelanceGuard.git
cd FreelanceGuard

# Run the startup script
./start.sh
```

Or manually:

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd server && npm install && cd ..

# Start backend (in one terminal)
cd server && node index.js

# Start frontend (in another terminal)
npm run dev
```

### Access the Application

- **Frontend:** http://localhost:5173 (or next available port)
- **Backend API:** http://localhost:3001
- **Health Check:** http://localhost:3001/api/health

## 📡 API Endpoints

### Core Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/dashboard/metrics` | Dashboard metrics |
| GET | `/api/contracts` | List all contracts |
| POST | `/api/contracts` | Create contract |
| GET | `/api/invoices` | List all invoices |
| POST | `/api/invoices` | Create invoice |
| GET | `/api/negotiations` | List negotiations |
| GET | `/api/activities` | Activity log |

### Make.com Webhook Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/webhooks/contract-analyzed` | Receive AI analysis results |
| POST | `/api/webhooks/invoice-chased` | Update chase status |
| POST | `/api/webhooks/payment-received` | Mark invoice paid |
| POST | `/api/webhooks/scope-analyzed` | Log scope events |
| POST | `/api/webhooks/negotiation-update` | Update negotiation |

### Trigger Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/trigger/analyze-contract` | Trigger AI analysis |
| POST | `/api/trigger/chase-invoice` | Trigger invoice chase |
| POST | `/api/seed-demo` | Load demo data |

## 🔧 Make.com Integration

See [MAKE_INTEGRATION.md](./MAKE_INTEGRATION.md) for detailed setup instructions.

### Quick Setup
1. Create scenarios in Make.com
2. Configure webhook URLs pointing to your backend
3. Set up Azure OpenAI connection
4. Configure email/SMS integrations

## 📊 Features

### Dashboard (Mission Control)
- Real-time metrics
- Revenue & collections chart
- Risk gauge visualization
- Live agent activity feed

### Contract Vault
- Upload and analyze contracts
- View risk scores and red flags
- Clause-by-clause recommendations
- Track contract status

### Invoice Tracker
- Create and manage invoices
- Automated chase sequences
- Escalation level tracking
- Payment recording

### Negotiation War Room
- AI-powered negotiations
- Strategy recommendations
- Conversation logging
- Win/loss tracking

## 🚢 Deployment

### Using ngrok (for local demo)
```bash
ngrok http 3001  # Backend
ngrok http 5173  # Frontend
```

### Using Railway
```bash
railway login
railway init
railway up
```

### Environment Variables
```env
PORT=3001
MONGODB_URI=your_mongodb_uri (optional)
```

## 📝 License

MIT License - see [LICENSE](./LICENSE) for details.

## 🙏 Acknowledgments

Built for **Bangalore AI Hack Day** using:
- Cursor Pro
- Lovable Pro
- Make.com Pro
- Azure OpenAI
- Morphic Pro

---

**Stop being a department of one. Let AI agents handle the business while you focus on your craft.**
