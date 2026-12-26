import { z } from 'zod';

export const ProviderIdSchema = z.enum([
  'openai',
  'anthropic',
  'google',
  'mistral',
  'deepseek',
  'groq',
]);

export const TaskTypeSchema = z.enum([
  'chat',
  'classification',
  'summarisation',
  'code',
  'rag',
  'agentic',
]);

export const QualityPreferenceSchema = z.enum([
  'must_stay_frontier',
  'good_enough',
  'cheapest',
]);

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().min(1).max(120),
  provider: ProviderIdSchema,
  modelId: z.string().min(1).max(64),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(200_000),
  taskType: TaskTypeSchema,
  qualityPreference: QualityPreferenceSchema,
  cachedPrefixPct: z.number().min(0).max(100),
  batchEligiblePct: z.number().min(0).max(100),
  inferredFields: z.array(z.string()).optional(),
});

export const WorkloadRequestSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(20),
});

export const LLMIntakeOutputSchema = z.object({
  lines: z
    .array(
      z.object({
        label: z.string().min(1).max(120),
        provider: ProviderIdSchema,
        modelId: z.string().min(1).max(64),
        requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
        avgInputTokens: z.number().int().min(1).max(2_000_000),
        avgOutputTokens: z.number().int().min(1).max(200_000),
        taskType: TaskTypeSchema,
        qualityPreference: QualityPreferenceSchema,
        cachedPrefixPct: z.number().min(0).max(100),
        batchEligiblePct: z.number().min(0).max(100),
        inferredFields: z.array(z.string()),
      })
    )
    .min(1)
    .max(10),
});

export const LeadCaptureSchema = z.object({
  email: z.string().email().max(254),
  companyName: z.string().max(120).optional().default(''),
  role: z.string().max(80).optional().default(''),
  monthlySpendBand: z.string().max(60).optional().default(''),
  alertOnly: z.boolean().optional().default(false),
  workloads: z.array(WorkloadLineSchema).min(1).max(20),
});
