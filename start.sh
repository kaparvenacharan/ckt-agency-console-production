#!/bin/bash
# CKT Agency — One-shot local startup
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "  ╔═══════════════════════════════════╗"
echo "  ║     CKT Agency Voice Console      ║"
echo "  ╚═══════════════════════════════════╝"
echo ""

# Check .env
if [ ! -f ".env" ]; then
  echo "  ⚠  No .env found. Copying from .env.example..."
  cp .env.example .env
  echo "  ✓  .env created. Fill in your credentials before proceeding."
  exit 1
fi

# Create data dirs
mkdir -p data/kb

# Check Python venv
if [ ! -d "venv" ]; then
  echo "  Creating Python virtual environment..."
  python3 -m venv venv
fi

echo "  Installing Python dependencies..."
./venv/bin/pip install -r requirements.txt -q

# Start backend in background
echo "  Starting backend API on http://127.0.0.1:8000 ..."
./venv/bin/python start_stack.py &
BACKEND_PID=$!

# Wait for backend
sleep 3
echo "  Checking backend health..."
for i in {1..10}; do
  if curl -sf http://127.0.0.1:8000/health > /dev/null 2>&1; then
    echo "  ✓ Backend is up"
    break
  fi
  sleep 2
done

# Start frontend
echo "  Starting frontend on http://127.0.0.1:5173 ..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "  ✅  CKT Agency Console running:"
echo "     Backend:  http://127.0.0.1:8000"
echo "     Frontend: http://127.0.0.1:5173"
echo ""
echo "  Press Ctrl+C to stop both services."
echo ""

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo '  Stopped.'" EXIT
wait
