import {
  LLMIntakeOutputSchema,
  MODEL_CATALOG,
  WorkloadLine,
  getModelById,
} from '@tokentrim/shared';
import { config } from '../config.js';
import { DailySpendGuard } from './spendGuard.js';

export const spendGuard = new DailySpendGuard(config.dailyLlmSpendCapUsd);

export const INTAKE_SYSTEM_PROMPT = `You are a structured workload extraction assistant for TokenTrim, an LLM cost optimizer.
Convert the user's plain-English description of their LLM usage into a JSON object with a "lines" array.

Available modelIds by provider:
- openai: "gpt-4.1", "gpt-4o", "o3-mini", "gpt-4o-mini"
- anthropic: "claude-opus", "claude-sonnet", "claude-haiku"
- google: "gemini-2.5-pro", "gemini-2.5-flash", "gemini-2.5-flash-lite"
- mistral: "mistral-large-4", "mistral-small-4", "ministral-3-3b"
- deepseek: "deepseek-v4-pro", "deepseek-v4-flash"
- groq: "llama-3.3-70b-groq", "llama-4-maverick-groq", "llama-3.1-8b-groq"

Task types: "chat", "classification", "summarisation", "code", "rag", "agentic"
Quality preferences: "must_stay_frontier", "good_enough", "cheapest"

Rules:
1. Extract 1 to 10 workload lines.
2. Only use modelIds from the list above. If the user says "GPT-4" or "GPT-4-class", map to "gpt-4o" and provider "openai". If they say "Claude Sonnet", map to "claude-sonnet" and provider "anthropic".
3. Estimate reasonable defaults for any missing numbers (e.g., avgInputTokens: 1200, avgOutputTokens: 350, cachedPrefixPct: 0, batchEligiblePct: 0), and list every field name you had to infer or estimate in "inferredFields" (e.g., ["avgInputTokens", "avgOutputTokens", "qualityPreference"]).
4. If they mention "system prompt" or "shared context", infer cachedPrefixPct (e.g., 40-70).
5. If they mention "nightly", "batch", "offline", or "async", infer batchEligiblePct (e.g., 80-100).
6. Return ONLY valid JSON matching:
{
  "lines": [
    {
      "label": "string",
      "provider": "openai|anthropic|google|mistral|deepseek|groq",
      "modelId": "string",
      "requestsPerMonth": integer,
      "avgInputTokens": integer,
      "avgOutputTokens": integer,
      "taskType": "chat|classification|summarisation|code|rag|agentic",
      "qualityPreference": "must_stay_frontier|good_enough|cheapest",
      "cachedPrefixPct": number (0-100),
      "batchEligiblePct": number (0-100),
      "inferredFields": ["fieldName"]
    }
  ]
}`;

export interface IntakeResult {
  ok: boolean;
  lines?: WorkloadLine[];
  providerUsed?: 'openai' | 'gemini';
  error?: string;
}

/**
 * Validates raw LLM JSON text against LLMIntakeOutputSchema and verifies
 * every modelId exists in MODEL_CATALOG. Pure function for deterministic testing.
 */
export function validateAndNormalizeIntakeJson(rawJsonText: string): {
  valid: boolean;
  lines?: WorkloadLine[];
  error?: string;
} {
  let parsed: unknown;
  try {
    const cleaned = rawJsonText
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    const jsonSlice =
      firstBrace !== -1 && lastBrace > firstBrace
        ? cleaned.slice(firstBrace, lastBrace + 1)
        : cleaned;
    parsed = JSON.parse(jsonSlice);
  } catch {
    return { valid: false, error: 'LLM output was not valid JSON.' };
  }

  const result = LLMIntakeOutputSchema.safeParse(parsed);
  if (!result.success) {
    return {
      valid: false,
      error: `Schema validation failed: ${result.error.issues[0]?.message ?? 'invalid shape'}`,
    };
  }

  const normalized: WorkloadLine[] = result.data.lines.map((item, idx) => {
    const model = getModelById(item.modelId);
    const fallbackModel =
      MODEL_CATALOG.find((m) => m.provider === item.provider) ?? MODEL_CATALOG[0];
    const resolvedModel = model ?? fallbackModel;

    const inferred = [...item.inferredFields];
    if (!model && !inferred.includes('modelId')) {
      inferred.push('modelId');
    }

    return {
      id: `line-${Date.now()}-${idx + 1}`,
      label: item.label,
      provider: resolvedModel.provider,
      modelId: resolvedModel.id,
      requestsPerMonth: item.requestsPerMonth,
      avgInputTokens: item.avgInputTokens,
      avgOutputTokens: item.avgOutputTokens,
      taskType: item.taskType,
      qualityPreference: item.qualityPreference,
      cachedPrefixPct: item.cachedPrefixPct,
      batchEligiblePct: item.batchEligiblePct,
      inferredFields: inferred,
    };
  });

  return { valid: true, lines: normalized };
}

async function callOpenAIIntake(description: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: config.openaiModel,
        temperature: 0.1,
        max_tokens: 900,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: INTAKE_SYSTEM_PROMPT },
          { role: 'user', content: description },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`OpenAI API HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? '';
  } finally {
    clearTimeout(timeout);
  }
}

async function callGeminiIntake(description: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      config.geminiModel
    )}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INTAKE_SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: description }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
        },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Gemini API HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
    };
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const textPart = parts.find((p) => !p.thought && typeof p.text === 'string') ?? parts[0];
    return textPart?.text ?? '';
  } finally {
    clearTimeout(timeout);
  }
}

export async function parsePlainEnglishWorkload(description: string): Promise<IntakeResult> {
  if (!config.openaiApiKey && !config.geminiApiKey) {
    return {
      ok: false,
      error: 'AI intake is not configured (missing server API key).',
    };
  }

  // Worst-case cost estimate per intake call (~1500 input + 900 output tokens on mini/flash)
  const estimatedCostUsd = 0.003;
  if (!spendGuard.canSpend(estimatedCostUsd)) {
    return {
      ok: false,
      error: 'Daily AI intake budget reached ($5.00/day safety cap).',
    };
  }

  try {
    let rawOutput = '';
    let providerUsed: 'openai' | 'gemini' = 'openai';

    if (config.openaiApiKey) {
      providerUsed = 'openai';
      rawOutput = await callOpenAIIntake(description);
    } else {
      providerUsed = 'gemini';
      rawOutput = await callGeminiIntake(description);
    }

    spendGuard.recordSpend(estimatedCostUsd);

    const validated = validateAndNormalizeIntakeJson(rawOutput);
    if (!validated.valid || !validated.lines) {
      return {
        ok: false,
        error: `AI output could not be verified (${validated.error}).`,
      };
    }

    return {
      ok: true,
      lines: validated.lines,
      providerUsed,
    };
  } catch (err) {
    const msg =
      err instanceof Error && err.name === 'AbortError'
        ? 'AI intake timed out after 20 seconds.'
        : err instanceof Error && err.message.includes('API HTTP')
          ? `AI intake upstream error (${err.message}).`
          : 'AI intake service is temporarily unavailable.';
    return {
      ok: false,
      error: msg,
    };
  }
}
