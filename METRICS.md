# Product & Growth Metrics — TokenTrim by Meterline

## North Star Metric
**Qualified High-Savings Reports Shared or Booked per Week** *(specifically: saved reports with >= $1,000/mo projected savings where the user either enters a work email or shares the `/r/:slug` URL).*

**Why this metric (and not DAU):**  
An LLM cost auditor is a periodic diagnostic tool—an engineering lead runs it 2–4 times a year when invoices spike or new models launch. Measuring Daily Active Users would reward vanity reloads. Our North Star directly measures whether TokenTrim delivers credible, high-value audits to Meterline's exact ICP.

## 3 Input Metrics That Drive It
1. **Calculation Completion Rate (`Completed Calculations / Landing Visitors`):** Measures whether the plain-English intake + manual builder removes the friction of estimating token counts. Target: `>= 35%`.
2. **Email / Share Conversion Rate (`Saved Reports / Completed Calculations`):** Measures trust in the results page—engineers only attach their work email or share a link in Slack if the waterfall math looks defensible. Target: `>= 20%`.
3. **High-Savings ICP Share (`Reports >= $1,000/mo Savings / Total Saved Reports`):** Measures whether our GTM channels are reaching production teams with real AI spend rather than hobbyists. Target: `>= 35%`.

## What We Would Instrument First
Before adding complex analytics, we would instrument **4 server/client funnel events** tied to an anonymous session ID:
1. `intake_submitted` (with `mode: 'ai' | 'manual'` and `fallback_triggered: boolean`)
2. `calculation_viewed` (with `total_current_spend`, `monthly_savings`, `cta_mode`)
3. `report_saved` (with `monthly_savings_band`, `alert_only`)
4. `public_report_viewed` (with `slug`, `referrer`)

## What Number Would Make Us Change Direction
If **Calculation Completion Rate < 15%** after 200+ visitors, users are bouncing on token-count friction—we would simplify intake to a 3-question estimator (monthly bill + primary model + use case).  
If **Email / Share Conversion Rate < 8%** despite >35% calculation completion, engineers don't trust the recommendations—we would surface inline benchmark citations and a live side-by-side prompt spot-check.
