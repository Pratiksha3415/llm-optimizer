# Unit Economics — TokenTrim by Meterline

## Value of a Converted Customer to Meterline
Assume Meterline targets teams spending **$5,000/month** on LLM APIs on average:
- **Gross API Spend Managed:** $5,000/mo ($60,000/year)
- **Meterline Revenue Model:** Meterline sells committed-use capacity at a 20% discount off list price while procuring wholesale committed capacity at ~35% below list, yielding a **15% gross margin spread** on managed spend (plus routing gateway SaaS/platform fee, or conservatively just the 15% net margin).
- **Monthly Gross Profit per Customer:** `$5,000 * 15% = $750/mo`
- **Annual Gross Profit per Customer:** `$750 * 12 = $9,000/year`
- **Assumed 18-Month Net Retention / Lifetime:** `18 months` -> **Gross LTV = $13,500** per converted customer (conservative; assumes zero expansion).

## Customer Acquisition Cost (CAC) by Channel
1. **Organic (`Show HN`, X teardowns, SEO/OG share loop):**
   - Direct media spend: `$0`
   - Loaded engineering + founder content time: ~15 hrs/month @ $100/hr = `$1,500/mo`
   - If organic yields 150 reports/mo -> 15 calls -> 3 customers/mo: **Organic CAC = `$500`**.
2. **Direct Founder Outreach (pre-filled `/r/:slug` audits):**
   - ~10 hrs/month @ $100/hr = `$1,000/mo`
   - Yields 2 customers/mo: **Outbound CAC = `$500`**.
3. **Meterline Benchmark Report (owned channel):**
   - Quarterly asset amortized to `$800/mo`, yielding 2 customers/mo: **Owned CAC = `$400`**.
4. **Blended CAC:** **~$470** against a **$13,500 LTV** (**LTV:CAC = 28.7x**, payback < 1 month).

## Required Funnel Conversion Rates
For a healthy, profitable funnel:
- **Visitor -> Completed Calculation:** `35%`
- **Calculation -> Email Saved Report:** `22%`
- **Saved Report -> Qualified Call Booked** (among >$1k/mo savings leads, ~40% of reports): `25%` of high-savings leads (`10%` of all saved reports)
- **Call Booked -> Paying Customer:** `25%`
- **End-to-End Report -> Paying Customer:** `10% * 25% = 2.5%` (40 saved reports = 1 paying customer).
- At $470 CAC and $9,000 Year-1 gross profit, even a **1% report-to-customer rate** remains highly profitable ($470 vs $9,000).

## Path to $1M ARR in 18 Months
- At **$9,000 annual gross profit** (or ~$10,000 ARR equivalent net revenue per customer), $1M ARR requires **~100 net paying customers** (or ~112 customers at $9,000/yr).
- With a **2.5% saved-report-to-customer** conversion rate, TokenTrim needs **4,000 saved reports** over 18 months (~222 saved reports/month, or ~1,000 calculations/month).
- **What must be true:**
  1. The `/r/:slug` OG share loop drives at least **1.25x viral multiplier** (engineers sharing reports in Slack/X with peers).
  2. Meterline's gateway onboarding takes **< 15 minutes** (drop-in OpenAI/Anthropic base-URL swap) so 25% of booked calls convert without stalling in procurement.
