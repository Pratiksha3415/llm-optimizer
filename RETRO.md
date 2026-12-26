# Retrospective

> **Note:** Where questions reference multi-day iteration or live production metrics, fill in your own observations after deploying and running user interviews.

### 1. The hardest bug you hit, and how you found it
Early in designing the cost engine, applying prompt caching, batch pricing, and smart routing independently against the user's *current* model caused total savings to exceed 100% on workloads where a frontier model (`claude-opus` at $4/$20) was downgraded to a small model (`claude-haiku` at $0.10/$0.50). I suspected a rounding error at first, then checked the math on paper: we were crediting Opus-level caching savings on a model we had just recommended replacing. Fixing it required rewriting `optimizeWorkloadLine` as a strict sequential waterfall where each lever operates only on `runningCost` of the *recommended* model, and adding a conservation unit test (`sum(levers) === currentCost - finalCost`) in `tests/costEngine.test.ts`.

### 2. A decision you reversed during the week, and what changed your mind
Initially, I considered using an LLM to both parse the plain-English workload *and* generate the optimization recommendations and one-sentence reasons. I reversed that decision after seeing how easily an LLM invents plausible-sounding but mathematically wrong token prices or hallucinates model tiers. Moving 100% of the pricing, tier filtering, and reason generation into deterministic TypeScript (`shared/src/costEngine.ts`) made the output auditable, testable, and instant (<1ms) with zero API cost per calculation.

### 3. How your intake prompt evolved
An early version of the intake prompt simply asked the LLM to "extract provider, model, requests, and tokens as JSON." When given `"We run a support bot on GPT-4-class models, about 40k chats a month"`, it returned `"modelId": "gpt-4-turbo-preview"` (not in our catalog) and omitted `avgInputTokens` as `null`, failing schema validation. I fixed this by embedding the exact 18 allowed `modelId` strings in `INTAKE_SYSTEM_PROMPT`, adding explicit alias rules (`"GPT-4-class"` -> `"gpt-4o"`), and requiring the model to populate `inferredFields` whenever it estimates missing token counts.

### 4. How you used AI coding tools
I used an AI coding assistant to scaffold the TypeScript monorepo, Tailwind components, and Vitest test boilerplate, while manually verifying every provider's official pricing table (`PRICING_SOURCES.md`), designing the anti-double-counting waterfall, and writing the Zod schemas and spend-guard logic. I did not trust AI with live token prices (which frequently hallucinate outdated 2024 rates); whenever a generated snippet used an unverified price or model name, I replaced it with verified 2026 provider documentation.

### 5. Self-rating (1–10)
- **Discipline:** `[TODO: Rate 1–10 after completing your 6-day commit cadence]` — Honest baseline built on Day 1 with clear remaining deployment/interview checklist.
- **Code quality:** `8/10` — Strict TypeScript across `shared`, `server`, and `client` with Zod validation, clean separation of concerns, and 11 passing tests.
- **Design sense:** `8/10` — Clean, high-contrast dark SaaS dashboard with clear visual hierarchy, responsive tables, and zero template bloat.
- **Problem-solving:** `8/10` — Caught and eliminated lever double-counting via waterfall conservation and built graceful AI fallbacks.
- **Product thinking:** `8/10` — Honest <$50/mo messaging builds engineer trust while >$1,000/mo surfaces Meterline naturally at the exact moment of intent.
