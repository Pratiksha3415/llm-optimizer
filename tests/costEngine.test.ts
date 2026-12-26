import { describe, expect, it } from 'vitest';
import {
  calculateWorkloadOptimization,
  computeBaseMonthlyCost,
  getModelById,
  optimizeWorkloadLine,
} from '../shared/src/index.js';
import type { WorkloadLine } from '../shared/src/index.js';

describe('Deterministic Cost Engine', () => {
  it('1. computes exact baseline monthly cost from published per-token prices', () => {
    const gpt4o = getModelById('gpt-4o')!;
    // 100k requests * 1000 input = 100M input tokens ($2.50/1M = $250)
    // 100k requests * 500 output = 50M output tokens ($10.00/1M = $500)
    const cost = computeBaseMonthlyCost(gpt4o, 100_000, 1_000, 500);
    expect(cost).toBeCloseTo(750, 2);
  });

  it('2. prevents double-counting across waterfall levers (exact cost conservation)', () => {
    const line: WorkloadLine = {
      id: 't-waterfall',
      label: 'Support Bot',
      provider: 'openai',
      modelId: 'gpt-4o',
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: 'chat',
      qualityPreference: 'good_enough',
      cachedPrefixPct: 60,
      batchEligiblePct: 40,
    };

    const res = optimizeWorkloadLine(line);
    const sumOfLevers =
      res.leverBreakdown.downgrade +
      res.leverBreakdown.caching +
      res.leverBreakdown.batch +
      res.leverBreakdown.routing +
      res.leverBreakdown.committedCapacity;

    // Sum of all 5 levers must equal currentMonthlyCost - afterMeterlineMonthlyCost (within rounding)
    expect(sumOfLevers).toBeCloseTo(
      res.currentMonthlyCost - res.afterMeterlineMonthlyCost,
      1
    );
    expect(res.afterMeterlineMonthlyCost).toBeGreaterThanOrEqual(0);
  });

  it('3. applies prompt caching to the recommended model, never the replaced model', () => {
    const line: WorkloadLine = {
      id: 't-cache-target',
      label: 'Tagging',
      provider: 'anthropic',
      modelId: 'claude-opus', // $4/$20
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: 'classification',
      qualityPreference: 'cheapest',
      cachedPrefixPct: 80,
      batchEligiblePct: 0,
    };

    const res = optimizeWorkloadLine(line);
    expect(res.recommendedModel.id).not.toBe('claude-opus');
    // Caching savings must be bounded by the recommended model's input cost, not Opus's $4/1M
    const recInputCost = (100_000 * 1_000 / 1_000_000) * res.recommendedModel.inputPer1M;
    expect(res.leverBreakdown.caching).toBeLessThanOrEqual(recInputCost + 0.01);
  });

  it('4. respects must_stay_frontier quality requirement by never downgrading to a small model', () => {
    const line: WorkloadLine = {
      id: 't-frontier',
      label: 'Complex Agent',
      provider: 'anthropic',
      modelId: 'claude-opus',
      requestsPerMonth: 20_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 1_000,
      taskType: 'agentic',
      qualityPreference: 'must_stay_frontier',
      cachedPrefixPct: 50,
      batchEligiblePct: 0,
    };

    const res = optimizeWorkloadLine(line);
    expect(res.recommendedModel.qualityByTask.agentic).toBeGreaterThanOrEqual(4.5);
    expect(res.leverBreakdown.routing).toBe(0); // Routing disabled for must_stay_frontier
  });

  it('5. does not double-count routing on 100% batched traffic', () => {
    const line: WorkloadLine = {
      id: 't-batch-only',
      label: 'Nightly Batch',
      provider: 'openai',
      modelId: 'gpt-4o',
      requestsPerMonth: 50_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 300,
      taskType: 'summarisation',
      qualityPreference: 'good_enough',
      cachedPrefixPct: 0,
      batchEligiblePct: 100,
    };

    const res = optimizeWorkloadLine(line);
    expect(res.leverBreakdown.routing).toBe(0);
  });

  it('6. triggers meterline_high_savings CTA when total monthly savings >= $1,000', () => {
    const result = calculateWorkloadOptimization([
      {
        id: 't-high',
        label: 'High Volume Chat',
        provider: 'openai',
        modelId: 'gpt-4o',
        requestsPerMonth: 500_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        taskType: 'chat',
        qualityPreference: 'good_enough',
        cachedPrefixPct: 50,
        batchEligiblePct: 20,
      },
    ]);

    expect(result.monthlySavingsWithMeterline).toBeGreaterThanOrEqual(1000);
    expect(result.ctaMode).toBe('meterline_high_savings');
  });

  it('7. triggers honest_low_savings CTA when savings are under $50/mo', () => {
    const result = calculateWorkloadOptimization([
      {
        id: 't-low',
        label: 'Tiny Internal Bot',
        provider: 'groq',
        modelId: 'llama-3.1-8b-groq',
        requestsPerMonth: 5_000,
        avgInputTokens: 500,
        avgOutputTokens: 150,
        taskType: 'classification',
        qualityPreference: 'cheapest',
        cachedPrefixPct: 0,
        batchEligiblePct: 0,
      },
    ]);

    expect(result.monthlySavings).toBeLessThan(50);
    expect(result.ctaMode).toBe('honest_low_savings');
  });
});
