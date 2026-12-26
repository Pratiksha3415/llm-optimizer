export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'mistral'
  | 'deepseek'
  | 'groq';

export type ModelTier = 'flagship' | 'mid' | 'small';

export type TaskType =
  | 'chat'
  | 'classification'
  | 'summarisation'
  | 'code'
  | 'rag'
  | 'agentic';

export type QualityPreference =
  | 'must_stay_frontier'
  | 'good_enough'
  | 'cheapest';

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  name: string;
  tier: ModelTier;
  inputPer1M: number;
  outputPer1M: number;
  cachedInputPer1M: number | null;
  supportsBatch: boolean;
  batchDiscount: number; // e.g., 0.50 for 50% off
  contextWindow: number;
  /** Quality score 1-5 per task type, grounded in MODEL_TIERS.md */
  qualityByTask: Record<TaskType, number>;
  benchmarkNote: string;
  sourceUrl: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityPreference: QualityPreference;
  cachedPrefixPct: number; // 0-100
  batchEligiblePct: number; // 0-100
  inferredFields?: string[];
}

export interface ModelOptionComparison {
  model: ModelSpec;
  monthlyCost: number;
  qualityScore: number;
  qualityTierLabel: string;
  tradeOff: string;
  savingsVsCurrent: number;
}

export interface LeverBreakdown {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  committedCapacity: number;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number; // after downgrade + caching + batch + routing
  afterMeterlineMonthlyCost: number; // after additional 20% committed capacity
  monthlySavings: number; // current - optimized (direct engineering levers)
  totalMonthlySavingsWithMeterline: number; // current - afterMeterline
  leverBreakdown: LeverBreakdown;
  reason: string;
  alreadyOptimal: boolean;
  topThreeOptions: ModelOptionComparison[];
}

export type CtaMode = 'meterline_high_savings' | 'honest_low_savings' | 'standard';

export interface CostEngineResult {
  totalCurrentMonthlyCost: number;
  totalOptimizedMonthlyCost: number;
  totalAfterMeterlineMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  monthlySavingsWithMeterline: number;
  annualSavingsWithMeterline: number;
  leverTotals: LeverBreakdown;
  lines: LineOptimizationResult[];
  ctaMode: CtaMode;
}

export interface PublicReport {
  slug: string;
  createdAt: string;
  workloads: WorkloadLine[];
  result: CostEngineResult;
}
