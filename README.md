# Auditor Sanji

Auditor Sanji is an AI-guided food-safety compliance auditor. It walks an operator
through a custom inspection checklist, captures a photo for each step, analyzes each
photo with an AI vision model, and produces a professional compliance report with a
score, detailed violations, regulatory citations, and estimated remediation costs.

## Features

- Email-based authentication and per-user inspection history (Supabase)
- AI-generated, business-specific inspection checklists
- Live camera capture with on-image violation bounding boxes
- Automated compliance scoring and cost estimation
- Re-inspection flow to verify fixes on failed steps

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS (via CDN)
- **Backend proxy:** Node.js + Express (`server.js`)
- **Data/Auth:** Supabase
- **AI providers:** Google Gemini and/or NVIDIA (Llama) — switchable in `config.ts`

## Prerequisites

- Node.js 18+
- A Supabase project (see `SUPABASE_SETUP.md`)
- An API key for at least one AI provider (Gemini or NVIDIA)

## Environment variables

Create a `.env.local` file in the project root:

```
# Frontend (Vite) — must be prefixed with VITE_
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_PROXY_BASE_URL=http://localhost:3001  # URL of the Express proxy

# Proxy server (server.js)
GEMINI_API_KEY=your-gemini-key   # required if AI_PROVIDER='gemini'
NVIDIA_API_KEY=your-nvidia-key   # required if AI_PROVIDER='nvidia'
```

The active AI provider is set with `AI_PROVIDER` in `config.ts`.

## Running locally

The app needs two processes: the Vite dev server and the Express proxy.

```
npm install

# Terminal 1 — AI proxy (default http://localhost:3001)
npm run server

# Terminal 2 — frontend (default http://localhost:3000)
npm run dev
```

## Build

```
npm run build
npm run preview
```

When deploying, set `VITE_PROXY_BASE_URL` to the public URL of your deployed proxy so
the frontend does not call `localhost`.

## Project structure

```
App.tsx                 # Phase router (Auth -> Dashboard -> Intake -> Inspection -> Report)
components/             # UI: Auth, Dashboard, IntakeForm, InspectionCamera, ReportView
services/aiService.ts   # AI calls (plan, photo analysis, report)
services/supabaseService.ts  # Auth + inspection persistence
server.js               # Express proxy for Gemini / NVIDIA
config.ts               # Central configuration
```
