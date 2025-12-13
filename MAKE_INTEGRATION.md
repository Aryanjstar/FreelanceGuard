# FreelanceGuard - Make.com Integration Guide

## Overview

FreelanceGuard uses Make.com as the orchestration layer for AI agents. This guide explains how to set up Make.com scenarios to connect with the FreelanceGuard backend.

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   FreelanceGuard│     │    Make.com     │     │   Azure OpenAI  │
│   Frontend      │◄───►│   Orchestrator  │◄───►│   GPT-4o        │
│   (React)       │     │   (Scenarios)   │     │   Document AI   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Backend API   │     │   Webhooks      │     │   Email/SMS     │
│   (Express.js)  │◄───►│   HTTP Module   │◄───►│   Integration   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

## Backend API Endpoints

### Base URL
```
http://localhost:3001/api (Development)
https://your-domain.com/api (Production)
```

### Available Webhook Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/webhooks/contract-analyzed` | POST | Receives AI contract analysis results |
| `/api/webhooks/invoice-chased` | POST | Updates invoice after chase action |
| `/api/webhooks/payment-received` | POST | Marks invoice as paid |
| `/api/webhooks/scope-analyzed` | POST | Logs scope creep detection events |
| `/api/webhooks/negotiation-update` | POST | Updates negotiation progress |

---

## Make.com Scenario 1: Contract Analysis (Legal Sentinel)

### Trigger
Watch for new contracts uploaded to FreelanceGuard

### Flow
1. **Webhook Trigger** - Receives contract upload notification
2. **HTTP Request** - Fetch contract details from `/api/contracts/:id`
3. **Azure Document Intelligence** - Extract contract text
4. **Azure OpenAI** - Analyze contract with system prompt
5. **HTTP Request** - POST results to `/api/webhooks/contract-analyzed`

### Webhook Payload (to FreelanceGuard)
```json
{
  "contractId": "contract_id_here",
  "analysis": {
    "summary": "Standard MSA with concerning clauses",
    "redFlags": [
      "Net-60 payment terms",
      "Unlimited liability clause",
      "IP transfers immediately"
    ],
    "recommendations": [
      "Negotiate to Net-30",
      "Cap liability at contract value",
      "IP upon full payment"
    ],
    "overallAssessment": "HIGH RISK - Requires negotiation"
  },
  "riskScore": 72,
  "clauses": [
    {
      "type": "payment",
      "originalText": "Payment within 60 days",
      "agentRecommendation": "Request Net-30",
      "status": "pending",
      "riskLevel": "high"
    }
  ],
  "status": "at_risk"
}
```

### System Prompt for Azure OpenAI
```
You are a Legal Sentinel AI agent analyzing freelance contracts. 
Your task is to identify risks and provide recommendations.

Freelancer Playbook Rules:
1. Payment terms must be Net-30 or faster
2. Liability must be capped at total contract value
3. IP transfers only upon full payment
4. No unlimited indemnification clauses

For each clause, assign a risk level: low, medium, high, or critical.
Calculate overall risk score (0-100) based on clause severity.
```

---

## Make.com Scenario 2: Invoice Collections (Finance Bulldog)

### Trigger
- Schedule: Daily at 9 AM
- Or: Manual trigger from dashboard

### Flow
1. **HTTP Request** - GET `/api/invoices?status=overdue`
2. **Iterator** - Loop through overdue invoices
3. **Router** - Based on escalation level:
   - Level 0-1: Send Email (Gmail)
   - Level 2: Send SMS (Twilio)
   - Level 3-4: Make Voice Call (Retell AI)
4. **HTTP Request** - POST to `/api/webhooks/invoice-chased`

### Webhook Payload (to FreelanceGuard)
```json
{
  "invoiceId": "invoice_id_here",
  "action": "email", // or "sms", "call", "letter"
  "response": "Reminder sent successfully",
  "successful": true
}
```

### Email Template (for Gmail Module)
```
Subject: Payment Reminder - Invoice {{invoice.number}}

Hi {{client.name}},

This is a friendly reminder that invoice {{invoice.number}} 
for {{invoice.amount}} was due on {{invoice.dueDate}}.

Please process payment at your earliest convenience.

If you have any questions, please don't hesitate to reach out.

Best regards,
{{freelancer.name}}
```

---

## Make.com Scenario 3: Scope Monitoring (Scope Watchdog)

### Trigger
- Slack Webhook - Watch for messages in project channels
- Gmail Watch - Monitor client emails

### Flow
1. **Trigger** - New message received
2. **Text Parser** - Extract message content
3. **Azure OpenAI** - Analyze for scope creep
4. **Filter** - Only proceed if scope creep detected
5. **HTTP Request** - POST to `/api/webhooks/scope-analyzed`
6. **Optional** - Draft change order response

### Webhook Payload (to FreelanceGuard)
```json
{
  "contractId": "contract_id",
  "userId": "user_id",
  "source": "slack", // or "email", "whatsapp"
  "message": "Can you also add dark mode?",
  "isScopeCreep": true,
  "reasoning": "Dark mode requires new design system, not in SOW",
  "estimatedHours": 8
}
```

### System Prompt for Scope Detection
```
You are a Scope Watchdog AI analyzing client messages.
Compare the request against the original SOW deliverables.

Determine if the request is:
1. Within scope (maintenance, bug fix)
2. Out of scope (new feature, additional work)

If out of scope:
- Set isScopeCreep: true
- Provide reasoning
- Estimate additional hours required

Be conservative - when in doubt, flag for review.
```

---

## Make.com Scenario 4: Negotiation Agent (Legal Sentinel)

### Trigger
- Email received from client during active negotiation
- Webhook from FreelanceGuard when user initiates negotiation

### Flow
1. **Trigger** - Client email or user request
2. **HTTP Request** - GET negotiation context from API
3. **Azure OpenAI** - Generate response using BATNA/ZOPA strategy
4. **Human Approval** - Wait for user to approve (optional)
5. **Gmail** - Send negotiation email
6. **HTTP Request** - POST to `/api/webhooks/negotiation-update`

### Webhook Payload (to FreelanceGuard)
```json
{
  "negotiationId": "negotiation_id",
  "sender": "agent", // or "client"
  "content": "We can accept Net-45 if deposit is increased to 40%",
  "sentimentScore": 0.5,
  "strategyUsed": "trade-off",
  "newStatus": "active",
  "newPhase": "Payment Terms",
  "keyIssue": "Net-60 → Net-30"
}
```

### Negotiation Strategy Prompt
```
You are a Legal Sentinel conducting contract negotiation.

Current Context:
- User's BATNA: Walk away if terms unacceptable
- ZOPA: Net-30 to Net-45, 25-40% deposit
- Client's last response: {{lastResponse}}
- Sentiment: {{sentiment}}

Select strategy based on context:
1. Collaborative - Client is cooperative
2. Trade-off - Propose mutual concessions
3. Hardball - Firm on critical terms
4. BATNA Check - Assess if deal is worth pursuing

Draft a professional response that advances negotiation
while protecting freelancer interests.
```

---

## Setting Up Make.com

### Step 1: Create Account
1. Go to [make.com](https://make.com)
2. Sign up for Pro plan (required for webhooks)

### Step 2: Create Scenarios
1. Click "Create a new scenario"
2. Choose modules: HTTP, Gmail, OpenAI, Slack
3. Configure triggers and actions as per flows above

### Step 3: Configure Webhooks
1. In each scenario, add HTTP module
2. Set method to POST
3. Set URL to your FreelanceGuard API endpoint
4. Add headers: `Content-Type: application/json`
5. Set body to JSON format

### Step 4: Test Integration
```bash
# Test webhook directly
curl -X POST http://localhost:3001/api/webhooks/contract-analyzed \
  -H "Content-Type: application/json" \
  -d '{
    "contractId": "YOUR_CONTRACT_ID",
    "analysis": {
      "summary": "Test analysis",
      "redFlags": ["Test flag"],
      "recommendations": ["Test recommendation"]
    },
    "riskScore": 50,
    "clauses": [],
    "status": "reviewing"
  }'
```

---

## Environment Variables

For production deployment, set these in your environment:

```env
# FreelanceGuard Backend
PORT=3001
MONGODB_URI=your_mongodb_connection_string

# Make.com (not needed in backend, configured in Make.com UI)
MAKE_WEBHOOK_SECRET=your_webhook_secret

# Azure OpenAI (configured in Make.com)
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com
AZURE_OPENAI_KEY=your_api_key
AZURE_OPENAI_DEPLOYMENT=gpt-4o

# Gmail (configured in Make.com OAuth)
# Slack (configured in Make.com OAuth)
# Twilio (configured in Make.com)
```

---

## Troubleshooting

### Webhook Not Receiving Data
1. Check CORS settings in backend
2. Verify URL is accessible from Make.com
3. Check firewall/network settings
4. Use ngrok for local testing: `ngrok http 3001`

### Rate Limiting
- Make.com has execution limits per plan
- Implement queuing for high-volume scenarios

### Error Handling
- All webhooks return success/error JSON
- Check Make.com scenario logs for details
- Backend logs available in terminal

---

## Support

For hackathon support:
- Backend issues: Check terminal logs
- Make.com issues: Check scenario execution history
- Frontend issues: Check browser console

