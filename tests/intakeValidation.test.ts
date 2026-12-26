import { describe, expect, it } from 'vitest';
import { validateAndNormalizeIntakeJson } from '../server/src/services/intakeService.js';
import { DailySpendGuard } from '../server/src/services/spendGuard.js';

describe('LLM Intake Schema Validation & Guardrails', () => {
  it('8. accepts valid JSON wrapped in markdown fences and preserves inferredFields', () => {
    const raw = `\`\`\`json
    {
      "lines": [
        {
          "label": "Support Chat Bot",
          "provider": "openai",
          "modelId": "gpt-4o",
          "requestsPerMonth": 40000,
          "avgInputTokens": 1500,
          "avgOutputTokens": 400,
          "taskType": "chat",
          "qualityPreference": "good_enough",
          "cachedPrefixPct": 60,
          "batchEligiblePct": 0,
          "inferredFields": ["avgInputTokens", "avgOutputTokens"]
        }
      ]
    }
    \`\`\``;

    const res = validateAndNormalizeIntakeJson(raw);
    expect(res.valid).toBe(true);
    expect(res.lines).toHaveLength(1);
    expect(res.lines![0].modelId).toBe('gpt-4o');
    expect(res.lines![0].inferredFields).toContain('avgInputTokens');
  });

  it('9. rejects malformed non-JSON LLM output so caller falls back to manual form', () => {
    const res = validateAndNormalizeIntakeJson('Sure! Here is your workload: GPT-4o 40k/mo');
    expect(res.valid).toBe(false);
    expect(res.error).toContain('not valid JSON');
  });

  it('10. rejects schema-violating values (negative requests or invalid taskType)', () => {
    const badJson = JSON.stringify({
      lines: [
        {
          label: 'Broken Line',
          provider: 'openai',
          modelId: 'gpt-4o',
          requestsPerMonth: -50,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: 'invalid_task',
          qualityPreference: 'good_enough',
          cachedPrefixPct: 10,
          batchEligiblePct: 0,
          inferredFields: [],
        },
      ],
    });

    const res = validateAndNormalizeIntakeJson(badJson);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('Schema validation failed');
  });

  it('11. enforces the $5/day hard spend cap in DailySpendGuard', () => {
    const guard = new DailySpendGuard(5.0);
    expect(guard.canSpend(2.5)).toBe(true);
    guard.recordSpend(4.99);
    expect(guard.canSpend(0.02)).toBe(false);
    expect(guard.getStatus().remainingUsd).toBeCloseTo(0.01, 4);
  });
});
