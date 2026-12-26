# Architecture — TokenTrim by Meterline

## System Diagram

```mermaid
flowchart TD
    U[Visitor Browser] -->|1. Plain-English Text| API_IN[POST /api/intake]
    API_IN -->|Rate Limit 10/min + $5/day Cap| LLM[OpenAI / Gemini API]
    LLM -->|JSON + Zod Validation| API_IN
    API_IN -->|Structured Lines or Manual Fallback| U

    U -->|2. Review & Edit Lines| ENG[Deterministic Cost Engine - shared]
    ENG -->|Instant Results + Lever Breakdown| U

    U -->|3. Save Report + Email| API_REP[POST /api/reports]
    API_REP -->|Store Report & Lead| DB[(Supabase PostgreSQL)]
    API_REP -->|Send Link| EMAIL[Resend Email API]
    API_REP -->|Return Public Slug| U

    SHARE[Social Crawler / Visitor] -->|GET /r/:slug| SSR[Express OG Meta Injector]
    SSR -->|Fetch Public Report - PII Stripped| DB
    SSR -->|og:image| OG[GET /api/og/:slug Dynamic SVG]
```

## Data Flow: Plain-English Input to Final Report

1. **Intake (`POST /api/intake`):** The visitor enters a plain-English description (capped at 1,500 characters). Express validates length, checks IP rate limits (`10 req/min`), and checks `DailySpendGuard` (`$5.00/day`). The server calls `gpt-4o-mini` or `gemini-2.5-flash` with JSON mode and a 10-second `AbortController` timeout.
2. **Schema Validation & Review:** The raw JSON response is parsed and validated against `LLMIntakeOutputSchema` (Zod). Any inferred fields are tagged in `inferredFields` so the UI highlights them with `"AI-inferred"` badges. The user reviews and edits the structured workload lines before any savings are claimed.
3. **Deterministic Cost Engine (`@tokentrim/shared`):** Both client and server share the exact same `calculateWorkloadOptimization()` function. For each workload line, it computes current monthly spend from verified per-token rates and applies 5 non-overlapping levers in order:
   - **Model Downgrade** (cheapest model meeting the user's task quality threshold)
   - **Prompt Caching** (applied only to the *recommended* model)
   - **Batch API** (50% off async share on supported providers)
   - **Smart Routing** (35% of remaining *non-batched* requests routed to a small model)
   - **Meterline Committed Capacity** (flat 20% off remaining spend)
4. **Lead Capture & Public Sharing (`POST /api/reports` & `/r/:slug`):** After seeing results, the user can enter their email to save the report to PostgreSQL (`reports` + `leads` tables) and receive a Resend email. The public URL (`/r/:slug`) strips `email` and `companyName` and serves dynamic Open Graph + Twitter/X card tags backed by `/api/og/:slug`.

## Why We Chose This Stack

- **React + TypeScript + Tailwind CSS (Vite):** Fast local iteration, strict end-to-end typing shared with `@tokentrim/shared`, and zero prebuilt dashboard template bloat—keeping bundle size small for Lighthouse Performance >= 85 and Accessibility >= 90.
- **Node.js + Express + TypeScript:** Simple, predictable HTTP server for rate-limiting, timeouts, dynamic SVG OG rendering, and serving the production SPA from a single deployable unit.
- **PostgreSQL (Supabase):** Reliable relational storage with JSONB for flexible workload snapshots and strict relational `leads` tracking.

## Bounding LLM Cost and Latency

- **Latency:** Hard 10-second `AbortController` timeout on upstream LLM calls; `max_tokens: 900` and `temperature: 0.1` keep responses fast and deterministic.
- **Cost Safety:**
  - Maximum input length of `1,500` characters.
  - Per-IP rate limit of `10 requests/minute` on `/api/intake`.
  - `DailySpendGuard` enforces a hard `$5.00/day` cap (UTC midnight reset). Once reached, `/api/intake` cleanly returns a fallback message instructing the user to use the manual form.

## Scaling to 10,000 Reports per Day

To handle 10,000 reports/day (~7 reports/min average, ~50–100/min peak):
1. **Redis-backed Rate Limiting & Spend Guard:** Move `DailySpendGuard` and `express-rate-limit` state from in-memory to Upstash Redis so multiple horizontally scaled server instances share global limits.
2. **CDN Caching for OG Images:** Put Cloudflare in front of `/api/og/:slug` and `/r/:slug` with `Cache-Control: public, max-age=86400` since saved report snapshots are immutable.
3. **Async Email Queue:** Offload Resend email delivery to a lightweight queue (e.g., BullMQ or Supabase Edge Function) so `POST /api/reports` returns in <50ms.
4. **Connection Pooling:** Enable Supabase PgBouncer transaction pooling (`?pgbouncer=true`) for Postgres connections.
