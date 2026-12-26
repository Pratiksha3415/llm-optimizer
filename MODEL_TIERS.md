# Model Quality Tiers by Task Type

TokenTrim scores each model from **1 to 5** per task type. The cost engine enforces minimum quality thresholds based on the user's preference:
- `must_stay_frontier`: score >= 4.5
- `good_enough`: score >= 3.5
- `cheapest`: score >= 2.5

## Tier Matrix & Sources

| Model | Chat | Classification | Summarisation | Code | RAG | Agentic | Primary Evidence Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `gpt-4.1` | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | [OpenAI GPT-4.1 Evals](https://openai.com/index/gpt-4-1/) |
| `gpt-4o` | 5.0 | 5.0 | 5.0 | 4.5 | 5.0 | 4.5 | [LMSYS Chatbot Arena](https://lmarena.ai/) |
| `o3-mini` | 4.0 | 4.0 | 4.0 | 4.5 | 4.0 | 4.5 | [OpenAI o3-mini System Card](https://openai.com/index/openai-o3-mini/) |
| `gpt-4o-mini` | 3.5 | 4.0 | 4.0 | 3.5 | 3.5 | 3.0 | [LMSYS Chatbot Arena](https://lmarena.ai/) |
| `claude-opus` | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | [Anthropic Model Cards](https://www.anthropic.com/claude) |
| `claude-sonnet` | 5.0 | 4.5 | 5.0 | 5.0 | 4.5 | 5.0 | [SWE-bench Verified](https://www.swebench.com/) |
| `claude-haiku` | 3.5 | 4.0 | 4.0 | 3.5 | 3.5 | 3.0 | [Anthropic Haiku Benchmarks](https://www.anthropic.com/claude) |
| `gemini-2.5-pro` | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | [LMArena Leaderboard](https://lmarena.ai/) |
| `gemini-2.5-flash` | 4.5 | 4.5 | 4.5 | 4.0 | 4.5 | 4.0 | [Google Gemini 2.5 Docs](https://ai.google.dev/gemini-api/docs/models) |
| `gemini-2.5-flash-lite` | 3.5 | 4.0 | 3.5 | 3.0 | 3.5 | 2.5 | [Google Gemini 2.5 Docs](https://ai.google.dev/gemini-api/docs/models) |
| `mistral-large-4` | 4.5 | 4.5 | 4.5 | 4.5 | 4.5 | 4.0 | [Mistral AI Benchmarks](https://docs.mistral.ai/) |
| `mistral-small-4` | 4.0 | 4.0 | 4.0 | 3.5 | 4.0 | 3.0 | [Mistral AI Benchmarks](https://docs.mistral.ai/) |
| `ministral-3-3b` | 3.0 | 3.5 | 3.0 | 2.5 | 3.0 | 2.0 | [Mistral Edge Models](https://docs.mistral.ai/) |
| `deepseek-v4-pro` | 4.5 | 4.5 | 4.5 | 5.0 | 4.5 | 4.5 | [DeepSeek API Docs](https://api-docs.deepseek.com/) |
| `deepseek-v4-flash` | 4.0 | 4.0 | 4.0 | 4.0 | 4.0 | 3.5 | [DeepSeek API Docs](https://api-docs.deepseek.com/) |
| `llama-3.3-70b-groq` | 4.5 | 4.5 | 4.5 | 4.0 | 4.5 | 3.5 | [Artificial Analysis](https://artificialanalysis.ai/) |
| `llama-4-maverick-groq` | 4.0 | 4.0 | 4.0 | 3.5 | 4.0 | 3.0 | [Meta Llama 4 Release](https://ai.meta.com/blog/llama-4-multimodal-intelligence/) |
| `llama-3.1-8b-groq` | 3.0 | 3.5 | 3.0 | 2.5 | 3.0 | 2.0 | [Artificial Analysis](https://artificialanalysis.ai/) |

## Where Judgment Was Used

1. **Classification vs. Agentic spread:** Small models (`gpt-4o-mini`, `claude-haiku`, `gemini-2.5-flash-lite`) score `4.0` on structured classification/extraction because constrained JSON tagging rarely benefits from frontier reasoning, whereas they drop to `2.5–3.0` on multi-step `agentic` tool-use where error compounding breaks workflows.
2. **Smart Routing Assumed Split (35%):** We assume 35% of real-time, non-batched traffic in `chat`, `classification`, `summarisation`, `rag`, and `code` consists of routine/short queries that can safely route to a small model, while 65% stays on the primary model. This is conservative compared to academic routing papers (often 50–70%) to avoid overpromising savings.
