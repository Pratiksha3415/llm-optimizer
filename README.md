# TokenTrim by Meterline — LLM Cost Optimizer

TokenTrim is a free, zero-login LLM cost audit tool built for engineering leads and founders running production AI workloads. It combines an optional plain-English AI intake parser with a 100% deterministic cost engine across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq) to uncover real monthly and annual savings from model right-sizing, prompt caching, batching, routing, and Meterline committed capacity.

**Live Deployed URL:** `[TODO: Add deployed Render / Vercel / Fly.io URL after deployment]`  
**Demo Video:** `[TODO: Add 2-minute Loom / YouTube demo link]`

## Screenshots

> `[TODO: Add 3+ screenshots from the live deployed URL before submission]`
> 1. `docs/screenshots/intake-and-builder.png` — Plain-English intake + multi-line workload builder
> 2. `docs/screenshots/results-dashboard.png` — Headline savings, lever waterfall chart & model comparison
> 3. `docs/screenshots/public-share-og.png` — Shareable PII-free report URL & dynamic Open Graph card

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in your keys as needed:
```bash
cp .env.example .env
```

| Variable | Required? | Purpose |
| --- | --- | --- |
| `PORT` | No (default `3001`) | Express server port |
| `APP_BASE_URL` | Yes in prod | Public base URL for shareable links & OG images |
| `DATABASE_URL` | No in dev | PostgreSQL / Supabase connection string (falls back to in-memory store if blank) |
| `OPENAI_API_KEY` | Optional | Server-side key for plain-English intake (`gpt-4o-mini`) |
| `GEMINI_API_KEY` | Optional | Alternative server-side key for plain-English intake (`gemini-2.5-flash`) |
| `DAILY_LLM_SPEND_CAP_USD` | No (default `5.00`) | Hard daily spend cap on server LLM intake key |
| `RESEND_API_KEY` | Optional | Transactional email delivery for saved reports |

### 3. Run locally
```bash
npm run dev
```
- Frontend (Vite): `http://localhost:5173`
- Backend API: `http://localhost:3001`

### 4. Build, lint, type-check, and test
```bash
npm run build
npm run typecheck
npm run lint
npm test
```

### 5. Deploy
1. Create a Supabase Postgres database and run `server/schema.sql` (or let the server auto-create tables on first write).
2. Deploy to **Render**, **Fly.io**, or **Railway** with `npm install --include=dev && npm run build` as the build command and `npm start` as the start command.
3. Set `NODE_ENV=production`, `APP_BASE_URL`, `DATABASE_URL`, and optionally `OPENAI_API_KEY` / `GEMINI_API_KEY` and `RESEND_API_KEY`.

## Decisions (5 Key Trade-offs)

1. **Zero AI in cost math (deterministic shared TypeScript engine):** We strictly isolated the LLM to plain-English intake parsing and wrote the entire cost engine in `@tokentrim/shared`. *Trade-off:* Adding a new pricing rule requires a code change rather than a prompt tweak, but engineers can trust every dollar figure, inspect the exact waterfall, and run unit tests on every lever.
2. **Sequential waterfall instead of independent lever percentages:** Applying caching, batching, and routing independently to the baseline price would double-count savings (often claiming >100% savings). We apply levers sequentially (Downgrade → Caching → Batch → Routing → Meterline 20% Committed Capacity) so the sum of levers equals exact net savings.
3. **Vite + React + Express monolith over Next.js:** Keeping a clean Express backend with a Vite SPA makes rate-limiting, daily spend-cap state, dynamic SVG OG generation, and Supabase Postgres pooling straightforward to deploy on any Node host without serverless cold-start state resets on the spend guard.
4. **In-memory Postgres fallback in local/CI environments:** If `DATABASE_URL` is unset, `server/src/db.ts` falls back to an in-memory map so reviewers and CI can run the full app immediately, while production uses Supabase PostgreSQL.
5. **Graceful manual fallback on AI intake:** If `OPENAI_API_KEY`/`GEMINI_API_KEY` is missing, times out, or hits the $5/day cap, `/api/intake` returns a structured fallback notice and keeps the manual multi-line form 100% functional.
