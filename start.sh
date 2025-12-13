#!/bin/bash

# FreelanceGuard Startup Script
# This script starts both frontend and backend servers

echo "🚀 FreelanceGuard - Autonomous RevOps System"
echo "============================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Function to check if a port is in use
check_port() {
    lsof -i :$1 > /dev/null 2>&1
    return $?
}

# Function to kill process on port
kill_port() {
    local port=$1
    local pid=$(lsof -ti :$port 2>/dev/null)
    if [ ! -z "$pid" ]; then
        echo -e "${YELLOW}Killing existing process on port $port (PID: $pid)${NC}"
        kill -9 $pid 2>/dev/null
        sleep 1
    fi
}

# Get the directory where script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo -e "${CYAN}Step 1: Installing dependencies...${NC}"

# Install frontend dependencies
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
fi

# Install backend dependencies
if [ ! -d "server/node_modules" ]; then
    echo "Installing backend dependencies..."
    cd server && npm install && cd ..
fi

echo -e "${GREEN}✓ Dependencies installed${NC}"
echo ""

echo -e "${CYAN}Step 2: Starting Backend Server...${NC}"

# Kill any existing process on port 3001
kill_port 3001

# Start backend server
cd server
node index.js &
BACKEND_PID=$!
cd ..

# Wait for backend to start
sleep 3

# Check if backend is running
if check_port 3001; then
    echo -e "${GREEN}✓ Backend server running on http://localhost:3001${NC}"
else
    echo -e "${RED}✗ Backend failed to start${NC}"
    exit 1
fi

echo ""
echo -e "${CYAN}Step 3: Starting Frontend Server...${NC}"

# Kill any existing process on common frontend ports
kill_port 5173
kill_port 8080
kill_port 8081
kill_port 8082

# Start frontend server
npm run dev &
FRONTEND_PID=$!

# Wait for frontend to start
sleep 5

# Find which port frontend is running on
FRONTEND_PORT=""
for port in 5173 8080 8081 8082 8083; do
    if check_port $port; then
        FRONTEND_PORT=$port
        break
    fi
done

if [ ! -z "$FRONTEND_PORT" ]; then
    echo -e "${GREEN}✓ Frontend server running on http://localhost:$FRONTEND_PORT${NC}"
else
    echo -e "${RED}✗ Frontend failed to start${NC}"
    exit 1
fi

echo ""
echo -e "${CYAN}Step 4: Running Health Checks...${NC}"

# Test backend health
HEALTH_RESPONSE=$(curl -s http://localhost:3001/api/health 2>/dev/null)
if echo "$HEALTH_RESPONSE" | grep -q "healthy"; then
    echo -e "${GREEN}✓ Backend API is healthy${NC}"
else
    echo -e "${RED}✗ Backend API health check failed${NC}"
fi

# Test dashboard metrics
METRICS_RESPONSE=$(curl -s http://localhost:3001/api/dashboard/metrics 2>/dev/null)
if echo "$METRICS_RESPONSE" | grep -q "totalReceivables"; then
    echo -e "${GREEN}✓ Dashboard metrics endpoint working${NC}"
else
    echo -e "${RED}✗ Dashboard metrics endpoint failed${NC}"
fi

# Test contracts endpoint
CONTRACTS_RESPONSE=$(curl -s http://localhost:3001/api/contracts 2>/dev/null)
if echo "$CONTRACTS_RESPONSE" | grep -q "contractName\|^\[\]"; then
    echo -e "${GREEN}✓ Contracts API endpoint working${NC}"
else
    echo -e "${RED}✗ Contracts API endpoint failed${NC}"
fi

# Test invoices endpoint
INVOICES_RESPONSE=$(curl -s http://localhost:3001/api/invoices 2>/dev/null)
if echo "$INVOICES_RESPONSE" | grep -q "invoiceNumber\|^\[\]"; then
    echo -e "${GREEN}✓ Invoices API endpoint working${NC}"
else
    echo -e "${RED}✗ Invoices API endpoint failed${NC}"
fi

echo ""
echo "============================================="
echo -e "${GREEN}🎉 FreelanceGuard is running!${NC}"
echo "============================================="
echo ""
echo -e "Frontend: ${CYAN}http://localhost:$FRONTEND_PORT${NC}"
echo -e "Backend:  ${CYAN}http://localhost:3001${NC}"
echo -e "API Docs: ${CYAN}http://localhost:3001/api/health${NC}"
echo ""
echo -e "${YELLOW}Webhook Endpoints for Make.com:${NC}"
echo "  POST http://localhost:3001/api/webhooks/contract-analyzed"
echo "  POST http://localhost:3001/api/webhooks/invoice-chased"
echo "  POST http://localhost:3001/api/webhooks/scope-analyzed"
echo "  POST http://localhost:3001/api/webhooks/negotiation-update"
echo "  POST http://localhost:3001/api/webhooks/payment-received"
echo ""
echo -e "${YELLOW}Press Ctrl+C to stop all servers${NC}"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo -e "${YELLOW}Stopping servers...${NC}"
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    kill_port 3001
    kill_port $FRONTEND_PORT
    echo -e "${GREEN}Servers stopped.${NC}"
    exit 0
}

# Trap Ctrl+C
trap cleanup SIGINT SIGTERM

# Keep script running
wait

