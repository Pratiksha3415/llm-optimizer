# Landing Copy — TokenTrim by Meterline

## Hero Section
- **Hero Headline (6 words):** Stop overpaying for frontier LLMs.
- **Subheadline (20 words):** Audit your AI bill in 60 seconds using verified per-token pricing, prompt caching, batch APIs, and smart routing.
- **Primary CTA:** `Calculate Deterministic Savings` (Secondary: `Parse from Plain English`)

## Social Proof Block *(Mocked — replace with real logos/testimonials after launch)*
> **[MOCKED FOR LAUNCH PREVIEW]**  
> *"TokenTrim showed us our nightly ticket-tagging job was burning $1,400/mo on Sonnet when Haiku + Batch API cost $38. We shipped the switch in one afternoon."*  
> — **A. Sharma**, Staff Engineer at Series A FinTech *(mocked)*  
>  
> **Trusted by 120+ engineering teams auditing $1.8M+ in annualized LLM spend** *(mocked)*

## FAQ (5 Real Questions)

1. **Is my data stored?**  
   Your workload numbers stay in your browser (`localStorage`) while you edit. We only store your workload and email in our database if you click **"Email & Create Shareable Link"**. Even then, your email and company name are **stripped** from the public share URL (`/r/:slug`).

2. **How accurate is this?**  
   Every calculation uses deterministic TypeScript math backed by official provider pricing pages (`PRICING_SOURCES.md`). We apply levers in a strict waterfall (Downgrade -> Caching -> Batch -> Routing -> Committed Capacity) so we never double-count savings.

3. **Do you use AI to guess my savings?**  
   No. AI is used *only* if you choose the optional plain-English intake box to pre-fill the form, and every AI-inferred field is flagged for your review before calculation. All dollar math is 100% deterministic code.

4. **What if my stack is already optimized?**  
   We tell you honestly. If your estimated savings are under $50/month, we won't invent fake savings—we'll confirm your stack is lean and offer optional price-drop alerts.

5. **How does Meterline's 20% committed-capacity discount work?**  
   Meterline pools committed-use capacity across providers and runs a drop-in routing gateway. When your savings exceed $1,000/month, Meterline can layer an additional 20% discount on top of your engineering optimizations.
