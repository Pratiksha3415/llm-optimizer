import { MODEL_CATALOG, getModelById } from './models.js';
import {
  CostEngineResult,
  CtaMode,
  LeverBreakdown,
  LineOptimizationResult,
  ModelOptionComparison,
  ModelSpec,
  QualityPreference,
  TaskType,
  WorkloadLine,
} from './types.js';

const QUALITY_THRESHOLDS: Record<QualityPreference, number> = {
  must_stay_frontier: 4.5,
  good_enough: 3.5,
  cheapest: 2.5,
};

const ROUTING_ELIGIBLE_TASKS = new Set<TaskType>([
  'chat',
  'classification',
  'summarisation',
  'rag',
  'code',
]);

/**
 * Assumed share of real-time (non-batched) requests simple enough
 * to route to a small model without hurting output quality.
 */
export const ROUTING_EASY_SHARE = 0.35;
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeBaseMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputM * model.inputPer1M + outputM * model.outputPer1M;
}

function qualityLabel(score: number): string {
  if (score >= 4.5) return 'Frontier';
  if (score >= 3.5) return 'Strong Mid-Tier';
  return 'Capable Small';
}

function buildTradeOffNote(candidate: ModelSpec, current: ModelSpec, task: TaskType): string {
  if (candidate.id === current.id) {
    return 'Your current baseline model; no migration effort required.';
  }
  const candQ = candidate.qualityByTask[task];
  const currQ = current.qualityByTask[task];
  if (candQ >= currQ) {
    return `Matches or exceeds quality (${candQ}/5) at lower per-token cost.`;
  }
  return `Slight quality step-down (${candQ}/5 vs ${currQ}/5) for major token savings.`;
}

function pickRoutingTarget(task: TaskType): ModelSpec {
  const eligible = MODEL_CATALOG.filter(
    (m) => m.tier === 'small' && m.qualityByTask[task] >= 2.5
  );
  // Pick the cheapest small model on a balanced 1:1 token weighting
  eligible.sort((a, b) => a.inputPer1M + a.outputPer1M - (b.inputPer1M + b.outputPer1M));
  return eligible[0] ?? MODEL_CATALOG[MODEL_CATALOG.length - 1];
}

/**
 * Deterministic cost optimization engine.
 *
 * Waterfall order (prevents double-counting):
 * 1. Model downgrade (cheapest model meeting quality threshold for taskType)
 * 2. Prompt caching (applied to the selected target model, never the replaced model)
 * 3. Batch pricing (applied to the post-cache cost for batchEligiblePct of traffic)
 * 4. Smart routing (35% of remaining non-batched traffic routed to a small model)
 * 5. Meterline committed capacity (20% flat off the remaining optimized spend)
 */
export function optimizeWorkloadLine(line: WorkloadLine): LineOptimizationResult {
  const currentModel = getModelById(line.modelId) ?? MODEL_CATALOG[0];
  const currentMonthlyCost = computeBaseMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  const minQuality = QUALITY_THRESHOLDS[line.qualityPreference];
  const eligibleModels = MODEL_CATALOG.filter(
    (m) => m.qualityByTask[line.taskType] >= minQuality
  );

  // Rank eligible models by base monthly cost
  const ranked = [...eligibleModels].sort((a, b) => {
    const costA = computeBaseMonthlyCost(
      a,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const costB = computeBaseMonthlyCost(
      b,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    return costA - costB;
  });

  const cheapestEligible = ranked[0] ?? currentModel;
  const cheapestBaseCost = computeBaseMonthlyCost(
    cheapestEligible,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Step 1: Model downgrade (only if strictly cheaper than current)
  const recommendedModel =
    cheapestBaseCost < currentMonthlyCost ? cheapestEligible : currentModel;
  const costAfterDowngrade =
    recommendedModel.id === currentModel.id ? currentMonthlyCost : cheapestBaseCost;
  const downgradeSavings = Math.max(0, currentMonthlyCost - costAfterDowngrade);

  let runningCost = costAfterDowngrade;

  // Step 2: Prompt caching on recommendedModel
  let cachingSavings = 0;
  if (recommendedModel.cachedInputPer1M !== null && line.cachedPrefixPct > 0) {
    const inputM = (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
    const outputM = (line.requestsPerMonth * line.avgOutputTokens) / 1_000_000;
    const cacheShare = Math.min(100, Math.max(0, line.cachedPrefixPct)) / 100;
    const cachedInputM = inputM * cacheShare;
    const uncachedInputM = inputM - cachedInputM;
    const costWithCache =
      uncachedInputM * recommendedModel.inputPer1M +
      cachedInputM * recommendedModel.cachedInputPer1M +
      outputM * recommendedModel.outputPer1M;
    cachingSavings = Math.max(0, runningCost - costWithCache);
    runningCost = costWithCache;
  }

  // Step 3: Batch pricing on remaining post-cache cost
  let batchSavings = 0;
  const batchShare = Math.min(100, Math.max(0, line.batchEligiblePct)) / 100;
  if (recommendedModel.supportsBatch && batchShare > 0) {
    batchSavings = runningCost * batchShare * recommendedModel.batchDiscount;
    runningCost = Math.max(0, runningCost - batchSavings);
  }

  // Step 4: Smart routing on non-batched portion only (no double-counting with batch)
  let routingSavings = 0;
  const nonBatchedShare = 1 - batchShare;
  if (
    recommendedModel.tier !== 'small' &&
    line.qualityPreference !== 'must_stay_frontier' &&
    ROUTING_ELIGIBLE_TASKS.has(line.taskType) &&
    nonBatchedShare > 0
  ) {
    const smallTarget = pickRoutingTarget(line.taskType);
    const smallBaseCost = computeBaseMonthlyCost(
      smallTarget,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const recBaseCost = computeBaseMonthlyCost(
      recommendedModel,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    if (smallBaseCost < recBaseCost && recBaseCost > 0) {
      const ratio = smallBaseCost / recBaseCost;
      const nonBatchedCost = runningCost * nonBatchedShare;
      routingSavings = Math.max(0, nonBatchedCost * ROUTING_EASY_SHARE * (1 - ratio));
      runningCost = Math.max(0, runningCost - routingSavings);
    }
  }

  const optimizedMonthlyCost = runningCost;
  const directSavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);

  // Step 5: Meterline 20% committed capacity discount on top
  const committedCapacitySavings = optimizedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const afterMeterlineMonthlyCost = Math.max(
    0,
    optimizedMonthlyCost - committedCapacitySavings
  );

  // Top 3 model options for comparison table
  const topThreeModels = ranked.slice(0, 3);
  if (!topThreeModels.some((m) => m.id === currentModel.id) && topThreeModels.length < 3) {
    topThreeModels.push(currentModel);
  }

  const topThreeOptions: ModelOptionComparison[] = topThreeModels.map((m) => {
    const mCost = computeBaseMonthlyCost(
      m,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const q = m.qualityByTask[line.taskType];
    return {
      model: m,
      monthlyCost: round2(mCost),
      qualityScore: q,
      qualityTierLabel: qualityLabel(q),
      tradeOff: buildTradeOffNote(m, currentModel, line.taskType),
      savingsVsCurrent: round2(Math.max(0, currentMonthlyCost - mCost)),
    };
  });

  // One-sentence defensible reason
  const parts: string[] = [];
  if (recommendedModel.id !== currentModel.id) {
    parts.push(
      `Switch from ${currentModel.name} to ${recommendedModel.name} (${recommendedModel.qualityByTask[line.taskType]}/5 ${line.taskType} quality)`
    );
  }
  if (cachingSavings > 0.5) {
    parts.push(`cache the ${line.cachedPrefixPct}% repeated prefix`);
  }
  if (batchSavings > 0.5) {
    parts.push(`move ${line.batchEligiblePct}% of volume to Batch API`);
  }
  if (routingSavings > 0.5) {
    parts.push(`route 35% of simple real-time queries to a small model`);
  }

  const alreadyOptimal = directSavings < 1;
  const reason = alreadyOptimal
    ? `${currentModel.name} is already near-optimal for this ${line.taskType} workload and quality tier.`
    : `${parts.join(', ')}.`;

  return {
    lineId: line.id,
    label: line.label,
    currentModel,
    recommendedModel,
    currentMonthlyCost: round2(currentMonthlyCost),
    optimizedMonthlyCost: round2(optimizedMonthlyCost),
    afterMeterlineMonthlyCost: round2(afterMeterlineMonthlyCost),
    monthlySavings: round2(directSavings),
    totalMonthlySavingsWithMeterline: round2(currentMonthlyCost - afterMeterlineMonthlyCost),
    leverBreakdown: {
      downgrade: round2(downgradeSavings),
      caching: round2(cachingSavings),
      batch: round2(batchSavings),
      routing: round2(routingSavings),
      committedCapacity: round2(committedCapacitySavings),
    },
    reason,
    alreadyOptimal,
    topThreeOptions,
  };
}

export function calculateWorkloadOptimization(lines: WorkloadLine[]): CostEngineResult {
  const lineResults = lines.map(optimizeWorkloadLine);

  const totalCurrentMonthlyCost = round2(
    lineResults.reduce((sum, l) => sum + l.currentMonthlyCost, 0)
  );
  const totalOptimizedMonthlyCost = round2(
    lineResults.reduce((sum, l) => sum + l.optimizedMonthlyCost, 0)
  );
  const totalAfterMeterlineMonthlyCost = round2(
    lineResults.reduce((sum, l) => sum + l.afterMeterlineMonthlyCost, 0)
  );

  const monthlySavings = round2(Math.max(0, totalCurrentMonthlyCost - totalOptimizedMonthlyCost));
  const annualSavings = round2(monthlySavings * 12);

  const monthlySavingsWithMeterline = round2(
    Math.max(0, totalCurrentMonthlyCost - totalAfterMeterlineMonthlyCost)
  );
  const annualSavingsWithMeterline = round2(monthlySavingsWithMeterline * 12);

  const leverTotals: LeverBreakdown = lineResults.reduce(
    (acc, l) => ({
      downgrade: round2(acc.downgrade + l.leverBreakdown.downgrade),
      caching: round2(acc.caching + l.leverBreakdown.caching),
      batch: round2(acc.batch + l.leverBreakdown.batch),
      routing: round2(acc.routing + l.leverBreakdown.routing),
      committedCapacity: round2(acc.committedCapacity + l.leverBreakdown.committedCapacity),
    }),
    { downgrade: 0, caching: 0, batch: 0, routing: 0, committedCapacity: 0 }
  );

  let ctaMode: CtaMode = 'standard';
  if (monthlySavingsWithMeterline >= 1000) {
    ctaMode = 'meterline_high_savings';
  } else if (monthlySavings < 50) {
    ctaMode = 'honest_low_savings';
  }

  return {
    totalCurrentMonthlyCost,
    totalOptimizedMonthlyCost,
    totalAfterMeterlineMonthlyCost,
    monthlySavings,
    annualSavings,
    monthlySavingsWithMeterline,
    annualSavingsWithMeterline,
    leverTotals,
    lines: lineResults,
    ctaMode,
  };
}
