
# Customer Conversations

> **Research status:** 0 of 3 direct customer conversations completed.
>
> I attempted to contact developers and founders but did not receive responses before the submission deadline. Rather than invent interviews, names, spending figures, or direct quotes, I reviewed publicly available first-person engineering write-ups and discussions. The entries below are desk research, not customer interviews, and should not be counted as completed calls.

---

## Conversation 1 — Martin Kostov (Public developer write-up; not an interview)

- **Role & Company Stage:** Author describing experience operating a production LLM-powered product. Company details not independently verified.
- **Approximate Monthly LLM Spend:** Not disclosed.
- **Direct Quotes:**
  1. No interview quote collected. Public write-up describes a 67% reduction in API costs.
  2. The author identifies caching, prompt compression, and model routing as optimization methods.
  3. The author highlights per-feature token and cost tracking as important for finding expensive workflows.
- **Most surprising thing they said:** One feature was responsible for 38% of total token spend because it included excessive retrieved context.
- **What it changed in the product:** Reinforced the importance of showing cost by workload and feature, not only a total estimated monthly bill.

**Source:** https://martinkostov.me/blog/how-to-reduce-llm-api-costs-in-production

---

## Conversation 2 — Tars Engineering Team (Public engineering case study; not an interview)

- **Role & Company Stage:** Engineering team at Tars. Individual interviewee and company stage not specified in the article.
- **Approximate Monthly LLM Spend:** Not disclosed.
- **Direct Quotes:**
  1. No direct interview quotes collected; this entry summarizes a published engineering case study.
  2. The article reports that cached input-token share increased from 26.4% to 74.5%.
  3. It reports that the observed cost per million input tokens decreased from $0.86 to $0.32 across the providers discussed.
- **Most surprising thing they said:** Prompt caching benefits depend on provider behavior and prompt structure; some requests are too short to benefit.
- **What it changed in the product:** Made me recognize that caching savings should be calculated only for eligible tokens and should not be applied to the entire workload automatically.

**Source:** https://hellotars.com/blog/engineering/cutting-llm-costs-with-prompt-caching

---

## Conversation 3 — Harrison Chase, LangChain CEO (Public podcast interview; not an interview conducted by me)

- **Role & Company Stage:** CEO of LangChain. Public podcast interview.
- **Approximate Monthly LLM Spend:** Not disclosed in the source.
- **Direct Quotes:**
  1. No direct customer interview conducted.
  2. The discussion describes controlling agent costs through prompt caching and model routing.
  3. The discussion emphasizes visibility into usage before applying cost controls.
- **Most surprising thing they said:** Higher spending by an engineer does not necessarily mean waste; it can reflect more productive work.
- **What it changed in the product:** Cost recommendations should not optimize only for the lowest bill. Users need visibility into cost alongside workload quality and successful task completion.

**Source:** https://20vc.podhood.com/5ba14aec-cb14-4aa2-97df-bbd4724add7f

---

## Research limitation and next step

These three public sources helped validate the problem and inform product decisions, but they do not satisfy the assignment's requirement for three real 10–15 minute conversations with people who pay for LLM APIs.

I was unable to complete those conversations before submission. I have kept this limitation explicit rather than fabricating customer feedback.
