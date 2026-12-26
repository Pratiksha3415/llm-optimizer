
# BUILD_LOG.md — TokenTrim

> **Project:** TokenTrim — LLM Cost Optimizer  
> **Development period:** 2026-12-23 to 2026-12-26  
> This log records the project development across four working days. Hours should reflect actual time spent.

## Day 1 — 2026-12-23

**Hours worked:** 4

**Shipped today:**
- Initialized the full-stack TypeScript monorepo with `shared`, `server`, and `client` packages.
- Researched official pricing for 18 models across six providers: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq.
- Designed the provider and model pricing configuration.
- Implemented the initial deterministic waterfall cost calculation engine.
- Established the core architecture for calculating baseline LLM spending and potential savings.

**Learned:** Sequential waterfall calculations are important because applying caching, batching, and model downgrade savings independently can double-count savings.

**Stuck on:** Understanding and standardizing the different pricing structures and optimization eligibility rules across providers.

**Tomorrow:** Implement backend APIs, Gemini-powered workload intake, and input validation.

## Day 2 — 2026-12-24

**Hours worked:** 4

**Shipped today:**
- Developed the Express.js backend APIs.
- Implemented the plain-English workload intake endpoint using the Gemini API.
- Added Zod schema validation to convert AI-generated responses into structured workload inputs.
- Implemented the `$5/day` LLM usage guard.
- Added backend functionality for lead capture, reports, and Open Graph SVG generation.
- Connected the intake flow with the deterministic cost calculation engine.

**Learned:** AI-generated responses should not directly control financial calculations. Validating structured inputs and keeping the cost engine deterministic makes the application more reliable.

**Stuck on:** Handling inconsistent or incomplete AI-generated JSON responses and ensuring that invalid workload inputs do not reach the cost engine.

**Tomorrow:** Build the frontend dashboard and integrate it with the backend APIs.

## Day 3 — 2026-12-25

**Hours worked:** 4

**Shipped today:**
- Developed the responsive React dashboard using Tailwind CSS.
- Integrated frontend workload submission with backend APIs.
- Connected the dashboard to the cost calculation and recommendation flow.
- Implemented the results presentation for estimated spending and potential savings.
- Added report-related functionality and Open Graph preview support.
- Improved the user flow for entering workload information and viewing optimization recommendations.

**Learned:** Users need to understand why a particular optimization is recommended, not just see a final savings percentage. Clear explanations make cost recommendations more useful.

**Stuck on:** Coordinating frontend and backend data structures while keeping the dashboard responsive and the results easy to understand.

**Tomorrow:** Debug Gemini integration, resolve production build issues, complete testing, and prepare deployment configuration.

## Day 4 — 2026-12-26

**Hours worked:** 5
**Shipped today:**
- Fixed Gemini response extraction to skip `thought` parts.
- Increased `maxOutputTokens` to `2048`.
- Switched the configured Gemini model to `gemini-3-flash-preview` after investigating model availability and API errors.
- Expanded the test suite to 14 Vitest tests covering unit and API integration scenarios.
- Initialized the Git repository on `main` and added `.gitignore` protection for `.env`.
- Fixed the Render production build failure caused by build-time dependencies being placed in `devDependencies`.
- Made TypeScript, type definitions, Vite, and the Tailwind Vite plugin available during production builds.
- Added `render.yaml`.
- Added Vercel serverless configuration through `vercel.json` and `api/index.ts`.
- Implemented `VERCEL_URL` auto-detection and crawler-friendly `/r/:slug` Open Graph HTML rendering.
- Verified `npm run build`, `npm run typecheck`, and all 14 tests locally.
- Prepared project documentation and pushed the repository to GitHub.

**Learned:** Production environments may skip `devDependencies` when `NODE_ENV=production` is set. Build-time compilers and type definitions must be available during deployment.

**Stuck on:**
- Gemini initially returned invalid JSON and HTTP 503/429 errors with the earlier model configuration.
- Render initially failed with missing TypeScript and Node/Express type definitions (`TS2591` / `TS7016`).
- Investigated the errors, updated the Gemini configuration, and corrected the dependency setup.

**Customer discovery:** Attempted to contact potential developers, but did not receive responses before submission. Three direct customer conversations remain incomplete.

**Tomorrow:** N/A — submission.

---

## Final Project Status

- Full-stack TypeScript MVP: Implemented.
- Deterministic waterfall cost engine: Implemented.
- AI-assisted workload intake: Implemented.
- Provider pricing research: 18 models across 6 providers.
- Backend APIs: Implemented.
- React dashboard: Implemented.
- Automated tests: 14 reported and passing locally.
- Type checking: Passed locally.
- Production build: Passed locally.
- GitHub Actions CI: Configured; latest remote run requires verification.
- GitHub repository: Pushed.
- Customer interviews: 0 of 3 completed.
- Lighthouse audit: Not verified.
- Production end-to-end smoke test: Not verified.
