# CKT Agency Console — Frontend

Production-grade voice agent operations console for CKT Agency.

## Stack
- Vite + React + TypeScript + Tailwind CSS
- Runs on port 5173

## Local Setup

```bash
cd frontend
cp .env.example .env          # already set to http://127.0.0.1:8000
npm install
npm run dev
```

Open http://localhost:5173

## Connect to Backend

Set `VITE_API_BASE_URL` in `.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

The backend must be running first. From the project root:
```bash
python start_stack.py
```

## Build for Production

```bash
npm run build     # outputs to dist/
npm run preview   # serve the production build
```

## Pages
| Route | Page |
|---|---|
| `/` | Overview — stats, health, recent activity |
| `/logs` | Call Logs — transcripts, duration, booking status |
| `/contacts` | Contacts — derived from calls and appointments |
| `/appointments` | Appointments — create/edit/cancel |
| `/kb` | Knowledge Base — sources, upload, search playground |
| `/outbound` | Outbound Calls — single and bulk dispatch |
| `/config` | Configuration — all backend settings |
