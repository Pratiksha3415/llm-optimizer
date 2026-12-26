# Automated Tests

All tests run via **Vitest** (`npm test`). Minimum required: 8 tests (5+ cost engine, 2+ LLM intake validation). Current suite: **14 tests**.

## How to Run

```bash
npm test
```

## Test Inventory

### 1. `tests/costEngine.test.ts` (7 tests)
Covers the deterministic cost optimization engine in `shared/src/costEngine.ts`:
1. **Baseline per-token calculation:** Verifies exact monthly spend math from published input/output rates (`gpt-4o`, 100k requests).
2. **Anti-double-counting waterfall conservation:** Proves that `downgrade + caching + batch + routing + committedCapacity` equals `currentMonthlyCost - afterMeterlineMonthlyCost` with zero overlap.
3. **Caching applied to recommended model:** Ensures prompt caching savings are calculated on the *downgraded* model (`claude-haiku`), never the replaced flagship (`claude-opus`).
4. **Frontier quality enforcement:** Verifies `must_stay_frontier` blocks downgrades to small models and disables smart routing.
5. **Batch + routing non-overlap:** Proves 100% batch-eligible workloads receive `0` routing savings so the same tokens aren't discounted twice.
6. **High-savings CTA trigger (>=$1,000/mo):** Confirms `ctaMode === 'meterline_high_savings'` when monthly savings with Meterline exceed $1,000.
7. **Honest low-savings CTA trigger (<$50/mo):** Confirms `ctaMode === 'honest_low_savings'` when an already-lean Groq 8B workload has under $50/mo in savings.

### 2. `tests/intakeValidation.test.ts` (4 tests)
Covers `validateAndNormalizeIntakeJson` (`server/src/services/intakeService.ts`) and `DailySpendGuard` (`server/src/services/spendGuard.ts`):
8. **Valid JSON + markdown fence stripping:** Parses valid LLM output wrapped in ```` ```json ```` fences and preserves `inferredFields`.
9. **Malformed JSON rejection:** Rejects plain-text or broken JSON so the backend triggers manual form fallback.
10. **Schema violation rejection:** Rejects negative `requestsPerMonth` and invalid `taskType` enums via Zod.
11. **Daily spend cap ($5.00/day):** Verifies `DailySpendGuard` blocks further LLM calls once cumulative daily spend hits the configured $5.00 cap.

### 3. `tests/apiIntegration.test.ts` (3 tests)
Covers the Express HTTP API in `server/src/app.ts` using an ephemeral local server:
12. **Health check (`GET /api/health`):** Confirms server status and `spendGuard` configuration.
13. **Intake input length guard (`POST /api/intake`):** Verifies descriptions exceeding 1,500 characters return HTTP 400 with `fallbackReason`.
14. **Lead capture, PII stripping, & OG SVG (`POST /api/reports`, `GET /api/reports/:slug`, `GET /api/og/:slug`):** Verifies report creation, confirms `email` and `companyName` are stripped from the public report JSON, and verifies dynamic `image/svg+xml` OG image generation.
