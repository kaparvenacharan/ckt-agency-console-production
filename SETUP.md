# CKT Agency Console — Setup Guide

## What's inside
- **Backend**: FastAPI + LiveKit voice agent (Gemini-powered), calendar booking, KB, Supabase
- **Frontend**: Vite + React + TypeScript console at http://localhost:5173
- **Agent**: Aria from CKT Agency — greets callers, qualifies leads, books appointments automatically

---

## 1. Fill in your credentials

Edit `.env` in the project root:

```bash
# Required — LiveKit
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=APIxxxxxxxx
LIVEKIT_API_SECRET=your_secret
SIP_TRUNK_ID=ST_xxxxxxxx

# Required — Gemini (AI Studio)
GOOGLE_API_KEY=your_google_api_key

# Required — Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_supabase_anon_key

# Optional — Supabase S3 (for KB file storage)
SUPABASE_S3_ACCESS_KEY=
SUPABASE_S3_SECRET_KEY=
SUPABASE_S3_ENDPOINT=https://your-project.supabase.co/storage/v1/s3

# Optional — Telegram notifications
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```

---

## 2. Run Supabase SQL

In your Supabase project → SQL Editor → paste and run:

```
sql/supabase/setup.sql
```

This creates all tables: call_logs, appointments, contacts, KB tables, storage buckets.

---

## 3. Install & Start

### Option A — One command (Linux/Mac)
```bash
chmod +x start.sh
./start.sh
```

### Option B — Manual

**Backend:**
```bash
python3 -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
mkdir -p data/kb
python start_stack.py
```

**Frontend (separate terminal):**
```bash
cd frontend
npm install
npm run dev
```

---

## 4. Verify

- Backend health: http://127.0.0.1:8000/health
- Setup status: http://127.0.0.1:8000/api/setup/status
- Console: http://127.0.0.1:5173

---

## 5. How automatic booking works

When a caller says they want to book a call/appointment:

1. Aria (the voice agent) asks for their preferred date and time
2. `calendar_tools.py` checks available slots via Supabase
3. If slot is free → `create_appointment()` creates the record
4. Notification fires via `backend_events.py` (Telegram if configured)
5. Call log is updated with `booked: true`

Business hours: Mon–Sat, 10:00 AM – 7:00 PM IST (Sat closes at 5 PM). Closed Sundays.
Slot size: 30 minutes.

---

## 6. Console Pages

| Page | What it does |
|---|---|
| Overview | Live stats, health indicators, recent calls & appointments |
| Call Logs | Full call history with transcript viewer & download |
| Contacts | Derived contact list from calls |
| Appointments | Create / edit / cancel appointments |
| Knowledge Base | Upload PDFs, add URLs, search playground |
| Outbound | Dispatch single or bulk AI calls |
| Configuration | Edit all backend settings via UI |

---

## Credentials Reference

| Credential | Where to get it |
|---|---|
| LiveKit URL/Keys | https://cloud.livekit.io |
| SIP Trunk ID | LiveKit dashboard → SIP |
| Google API Key | https://aistudio.google.com/apikey |
| Supabase URL/Key | Supabase project → Settings → API |
| Supabase S3 | Supabase → Storage → S3 Access |
| Telegram Bot | @BotFather on Telegram |
