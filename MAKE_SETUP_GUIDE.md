# 🔧 Make.com Setup Guide - Step by Step

## Overview
FreelanceGuard uses Make.com to orchestrate AI agents. This guide will walk you through setting up 3 scenarios:

1. **Contract Analyzer** - Analyzes uploaded contracts using AI
2. **Invoice Chaser** - Automatically sends payment reminders
3. **Scope Monitor** - Detects scope creep in messages

---

## Prerequisites

1. Make.com Pro account (you have this)
2. Your backend running with a public URL (ngrok or deployed)
3. Azure OpenAI API key (optional, can use OpenAI)

---

## 🚀 Quick Setup (5 Minutes)

### Step 1: Login to Make.com
1. Go to https://www.make.com/en/login
2. Click "Continue with Google" and sign in

### Step 2: Create Your First Scenario - Contract Analyzer

1. Click **"Create a new scenario"**
2. Click the **"+"** button to add a module

#### Module 1: Webhook (Trigger)
1. Search for **"Webhooks"**
2. Select **"Custom webhook"**
3. Click **"Add"** to create a new webhook
4. Name it: `FreelanceGuard Contract Analyzer`
5. Click **"Save"**
6. **COPY THE WEBHOOK URL** - You'll need this!

#### Module 2: HTTP Request to AI (OpenAI)
1. Click **"+"** after the webhook module
2. Search for **"OpenAI"** or **"HTTP"**
3. If using OpenAI module:
   - Select **"Create a Completion (GPT)"**
   - Connect your OpenAI account
   - Model: `gpt-4` or `gpt-4o`
   - System Prompt:
   ```
   You are a legal contract analyzer for freelancers. Analyze the contract and return JSON with:
   - riskScore (0-100)
   - redFlags (array of concerns)
   - recommendations (array of suggestions)
   - keyTerms (payment terms, IP rights, termination)
   ```
   - User Message: `{{1.contractText}}`

4. If using HTTP module:
   - URL: `https://api.openai.com/v1/chat/completions`
   - Method: POST
   - Headers: 
     - `Authorization`: `Bearer YOUR_OPENAI_API_KEY`
     - `Content-Type`: `application/json`
   - Body:
   ```json
   {
     "model": "gpt-4",
     "messages": [
       {"role": "system", "content": "You are a legal contract analyzer for freelancers. Return JSON with: riskScore (0-100), redFlags (array), recommendations (array), keyTerms (object)"},
       {"role": "user", "content": "{{1.contractText}}"}
     ]
   }
   ```

#### Module 3: Send Results Back to FreelanceGuard
1. Click **"+"** after the AI module
2. Select **"HTTP"** > **"Make a request"**
3. Configure:
   - URL: `YOUR_BACKEND_URL/api/webhooks/contract-analyzed`
   - Method: **POST**
   - Headers: `Content-Type: application/json`
   - Body:
   ```json
   {
     "contractId": "{{1.contractId}}",
     "riskScore": {{2.choices[0].message.content.riskScore}},
     "analysis": {{2.choices[0].message.content}},
     "status": "analyzed"
   }
   ```

4. Click **"OK"** and then **"Save"** the scenario
5. Turn on **Scheduling** (toggle at bottom left) - set to "On"

---

### Step 3: Create Invoice Chaser Scenario

1. Click **"Create a new scenario"**

#### Module 1: Scheduled Trigger
1. Search for **"Schedule"**
2. Select **"Basic scheduler"**
3. Set to run: Every day at 9:00 AM

#### Module 2: HTTP - Get Overdue Invoices
1. Click **"+"** 
2. Select **"HTTP"** > **"Make a request"**
3. Configure:
   - URL: `YOUR_BACKEND_URL/api/invoices?status=overdue`
   - Method: GET

#### Module 3: Iterator
1. Click **"+"**
2. Select **"Flow Control"** > **"Iterator"**
3. Array: `{{2.body}}`

#### Module 4: Router (for escalation levels)
1. Click **"+"**
2. Select **"Flow Control"** > **"Router"**
3. Create routes for different chase levels

#### Route 1: Email Reminder (Chase Count < 3)
1. Filter: `{{3.chaseCount}} < 3`
2. Add **"Email"** or **"Gmail"** module
3. To: `{{3.clientEmail}}`
4. Subject: `Payment Reminder: Invoice #{{3.invoiceNumber}}`
5. Body: 
```
Hi,

This is a friendly reminder that Invoice #{{3.invoiceNumber}} for ${{3.amount}} is overdue.

Payment was due on {{3.dueDate}}.

Please process at your earliest convenience.

Best regards,
FreelanceGuard AI Assistant
```

#### Route 2: Escalation (Chase Count >= 3)
1. Filter: `{{3.chaseCount}} >= 3`
2. Add **"HTTP"** module to notify user

#### Module 5: Update Chase Count
1. Click **"+"** after each route
2. Select **"HTTP"** > **"Make a request"**
3. Configure:
   - URL: `YOUR_BACKEND_URL/api/webhooks/invoice-chased`
   - Method: POST
   - Body:
   ```json
   {
     "invoiceId": "{{3.id}}",
     "chaseCount": {{3.chaseCount + 1}},
     "lastChasedAt": "{{now}}"
   }
   ```

4. **Save** and **Activate** the scenario

---

### Step 4: Create Scope Monitor Scenario (Optional)

1. Click **"Create a new scenario"**

#### Module 1: Webhook Trigger
1. Add **"Webhooks"** > **"Custom webhook"**
2. Name: `FreelanceGuard Scope Monitor`
3. Copy webhook URL

#### Module 2: AI Analysis
1. Add **"OpenAI"** or **"HTTP"**
2. System prompt:
```
Analyze this message for potential scope creep. Compare against the original project scope.
Return JSON: {isCreep: boolean, confidence: 0-100, reason: string, suggestedResponse: string}
```
3. User message: `{{1.message}}`

#### Module 3: Send Results
1. Add **"HTTP"** > **"Make a request"**
2. URL: `YOUR_BACKEND_URL/api/webhooks/scope-analyzed`
3. Body: The AI response

---

## 📋 Webhook URLs Summary

After creating scenarios, you'll have these webhook URLs. Update the frontend to use them:

| Scenario | Webhook URL |
|----------|-------------|
| Contract Analyzer | `https://hook.eu2.make.com/xxxxx` |
| Invoice Chaser | (Scheduled - no webhook) |
| Scope Monitor | `https://hook.eu2.make.com/xxxxx` |

---

## 🔗 Connect to FreelanceGuard

### Option A: Using ngrok (for local development)

1. Install ngrok if not installed:
```bash
brew install ngrok
```

2. Sign up at https://dashboard.ngrok.com/signup

3. Get your authtoken from https://dashboard.ngrok.com/get-started/your-authtoken

4. Add authtoken:
```bash
ngrok config add-authtoken YOUR_TOKEN
```

5. Start ngrok:
```bash
ngrok http 3001
```

6. Copy the `https://xxxx.ngrok.io` URL

7. Use this URL in Make.com HTTP modules:
   - `https://xxxx.ngrok.io/api/webhooks/contract-analyzed`
   - `https://xxxx.ngrok.io/api/webhooks/invoice-chased`
   - etc.

### Option B: Deploy Backend (for production)

Deploy to Railway, Vercel, or any Node.js hosting:

```bash
# Railway
railway login
railway init
railway up
```

---

## 🎯 Testing the Integration

### Test Contract Analyzer:

1. Copy your Make.com Contract Analyzer webhook URL
2. Send a test request:
```bash
curl -X POST YOUR_MAKE_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "contractId": "test-123",
    "contractText": "This Service Agreement is entered between Client Inc and Freelancer. Payment terms: Net-90 days. IP Rights: All work becomes property of Client upon creation. Indemnification: Freelancer shall indemnify Client for any claims."
  }'
```

3. Check FreelanceGuard dashboard - the contract should update with risk analysis!

### Test Invoice Chaser:

1. Add an overdue invoice in FreelanceGuard
2. Manually run the Make.com scenario
3. Check if email was sent and chase count updated

---

## 🛠️ Troubleshooting

### Webhook not receiving data?
- Check the scenario is **activated** (toggle on)
- Verify the webhook URL is correct
- Check Make.com logs for errors

### AI response malformed?
- Ensure system prompt asks for JSON output
- Add a JSON parser module after AI response

### Backend not responding?
- Verify backend is running: `curl http://localhost:3001/api/health`
- If using ngrok, verify the tunnel is active

---

## 🎉 You're Done!

Your FreelanceGuard is now connected to Make.com AI agents:
- 📜 **Legal Sentinel** analyzes contracts automatically
- 💰 **Finance Bulldog** chases overdue invoices
- 👁️ **Scope Watchdog** monitors for scope creep

The agents work autonomously while you focus on your craft!

