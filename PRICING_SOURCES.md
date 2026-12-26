# Pricing Sources

All prices in `@tokentrim/shared` (`shared/src/models.ts`) are in USD per 1M tokens and were verified on **2026-12-23**.

## OpenAI
- `gpt-4.1`: input $2.00 / output $8.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-23
- `gpt-4o`: input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-23
- `o3-mini`: input $1.10 / output $4.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-23
- `gpt-4o-mini`: input $0.15 / output $0.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-23
- Prompt caching: cached input $0.50 (`gpt-4.1`), $1.25 (`gpt-4o`), $0.55 (`o3-mini`), $0.075 (`gpt-4o-mini`) per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-23
- Batch API: 50% discount off standard input & output — https://openai.com/api/pricing/ — checked 2026-12-23

## Anthropic
- `claude-opus`: input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-23
- `claude-sonnet`: input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-23
- `claude-haiku`: input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-23
- Prompt caching: read $0.20 (`claude-opus`), $0.10 (`claude-sonnet`), $0.01 (`claude-haiku`) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-23
- Batch API: 50% discount off standard & cached rates — https://www.anthropic.com/pricing — checked 2026-12-23

## Google (Gemini)
- `gemini-2.5-pro`: input $1.25 / output $10.00 per 1M tokens (<=200K context) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
- `gemini-2.5-flash`: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
- `gemini-2.5-flash-lite`: input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
- Context caching: read $0.125 (`gemini-2.5-pro`), $0.03 (`gemini-2.5-flash`), $0.01 (`gemini-2.5-flash-lite`) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23
- Batch API: 50% discount off standard input & output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-23

## Mistral
- `mistral-large-4`: input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing/ — checked 2026-12-23
- `mistral-small-4`: input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing/ — checked 2026-12-23
- `ministral-3-3b`: input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/inference/pricing/ — checked 2026-12-23
- Prompt caching: cached input $0.07 (`mistral-large-4`), $0.015 (`mistral-small-4`) per 1M tokens — https://docs.mistral.ai/inference/pricing/ — checked 2026-12-23

## DeepSeek
- `deepseek-v4-pro`: input $0.435 / output $0.87 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
- `deepseek-v4-flash`: input $0.14 / output $0.28 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23
- Prompt caching: cache hit $0.003625 (`deepseek-v4-pro`), $0.0028 (`deepseek-v4-flash`) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-23

## Groq (Hosted Open-Weight Llama)
- `llama-3.3-70b-groq`: input $0.59 / output $0.79 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-23
- `llama-4-maverick-groq`: input $0.20 / output $0.60 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-23
- `llama-3.1-8b-groq`: input $0.05 / output $0.08 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-23
