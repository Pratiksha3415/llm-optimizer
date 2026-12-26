import React from 'react';
import { Plus, Trash2, Calculator, RotateCcw } from 'lucide-react';
import {
  MODEL_CATALOG,
  PROVIDER_NAMES,
  ProviderId,
  QualityPreference,
  TaskType,
  WorkloadLine,
  getModelsByProvider,
} from '@tokentrim/shared';

interface WorkloadBuilderProps {
  lines: WorkloadLine[];
  onChange: (lines: WorkloadLine[]) => void;
  onCalculate: () => void;
  onReset: () => void;
}

const TASK_LABELS: Record<TaskType, string> = {
  chat: 'Chat Assistant',
  classification: 'Classification / Extraction',
  summarisation: 'Summarisation',
  code: 'Code Generation',
  rag: 'RAG / Q&A',
  agentic: 'Agentic / Multi-step',
};

const QUALITY_LABELS: Record<QualityPreference, string> = {
  must_stay_frontier: 'Must stay frontier',
  good_enough: 'Good enough is fine',
  cheapest: 'Cheapest that works',
};

export const WorkloadBuilder: React.FC<WorkloadBuilderProps> = ({
  lines,
  onChange,
  onCalculate,
  onReset,
}) => {
  const updateLine = (id: string, patch: Partial<WorkloadLine>) => {
    onChange(
      lines.map((line) => {
        if (line.id !== id) return line;
        const updated = { ...line, ...patch };
        if (patch.provider && patch.provider !== line.provider) {
          const models = getModelsByProvider(patch.provider);
          updated.modelId = models[0]?.id ?? MODEL_CATALOG[0].id;
        }
        // Clear inferred badge for manually edited fields
        if (line.inferredFields?.length) {
          const editedKeys = Object.keys(patch);
          updated.inferredFields = line.inferredFields.filter(
            (f) => !editedKeys.includes(f)
          );
        }
        return updated;
      })
    );
  };

  const addLine = () => {
    const newLine: WorkloadLine = {
      id: `line-${Date.now()}-${lines.length + 1}`,
      label: `Workload #${lines.length + 1}`,
      provider: 'openai',
      modelId: 'gpt-4o',
      requestsPerMonth: 50000,
      avgInputTokens: 1200,
      avgOutputTokens: 350,
      taskType: 'chat',
      qualityPreference: 'good_enough',
      cachedPrefixPct: 30,
      batchEligiblePct: 0,
    };
    onChange([...lines, newLine]);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 1) return;
    onChange(lines.filter((l) => l.id !== id));
  };

  const isInferred = (line: WorkloadLine, field: string) =>
    Boolean(line.inferredFields?.includes(field));

  return (
    <section
      aria-labelledby="builder-heading"
      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 id="builder-heading" className="text-lg font-semibold text-white">
            Workload Configuration
          </h2>
          <p className="text-sm text-slate-400">
            Add each LLM workflow separately. Form state auto-saves locally across reloads.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Demo
          </button>
          <button
            type="button"
            onClick={addLine}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Workload Line
          </button>
        </div>
      </div>

      <div className="space-y-5">
        {lines.map((line, index) => {
          const providerModels = getModelsByProvider(line.provider);
          return (
            <div
              key={line.id}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-300">
                    {index + 1}
                  </span>
                  <input
                    type="text"
                    aria-label={`Workload ${index + 1} name`}
                    value={line.label}
                    onChange={(e) => updateLine(line.id, { label: e.target.value })}
                    className="w-full max-w-sm rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLine(line.id)}
                    aria-label={`Remove ${line.label}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10 transition"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Provider</span>
                    {isInferred(line, 'provider') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        AI-inferred
                      </span>
                    )}
                  </label>
                  <select
                    value={line.provider}
                    onChange={(e) =>
                      updateLine(line.id, { provider: e.target.value as ProviderId })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {(Object.keys(PROVIDER_NAMES) as ProviderId[]).map((pid) => (
                      <option key={pid} value={pid}>
                        {PROVIDER_NAMES[pid]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Current Model</span>
                    {isInferred(line, 'modelId') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        AI-inferred
                      </span>
                    )}
                  </label>
                  <select
                    value={line.modelId}
                    onChange={(e) => updateLine(line.id, { modelId: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {providerModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Task Type</span>
                    {isInferred(line, 'taskType') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        AI-inferred
                      </span>
                    )}
                  </label>
                  <select
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(line.id, { taskType: e.target.value as TaskType })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {(Object.keys(TASK_LABELS) as TaskType[]).map((t) => (
                      <option key={t} value={t}>
                        {TASK_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Quality Requirement</span>
                    {isInferred(line, 'qualityPreference') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        AI-inferred
                      </span>
                    )}
                  </label>
                  <select
                    value={line.qualityPreference}
                    onChange={(e) =>
                      updateLine(line.id, {
                        qualityPreference: e.target.value as QualityPreference,
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {(Object.keys(QUALITY_LABELS) as QualityPreference[]).map((q) => (
                      <option key={q} value={q}>
                        {QUALITY_LABELS[q]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Requests / month</span>
                    {isInferred(line, 'requestsPerMonth') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        AI-inferred
                      </span>
                    )}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000000000}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      updateLine(line.id, {
                        requestsPerMonth: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Avg Input Tokens</span>
                    {isInferred(line, 'avgInputTokens') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        AI-inferred
                      </span>
                    )}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={2000000}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      updateLine(line.id, {
                        avgInputTokens: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Avg Output Tokens</span>
                    {isInferred(line, 'avgOutputTokens') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        AI-inferred
                      </span>
                    )}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200000}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      updateLine(line.id, {
                        avgOutputTokens: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Repeated Prefix: {line.cachedPrefixPct}%</span>
                    {isInferred(line, 'cachedPrefixPct') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        AI-inferred
                      </span>
                    )}
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={95}
                    step={5}
                    value={line.cachedPrefixPct}
                    onChange={(e) =>
                      updateLine(line.id, { cachedPrefixPct: Number(e.target.value) })
                    }
                    className="mt-2 w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Batchable (24h): {line.batchEligiblePct}%</span>
                    {isInferred(line, 'batchEligiblePct') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        AI-inferred
                      </span>
                    )}
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={line.batchEligiblePct}
                    onChange={(e) =>
                      updateLine(line.id, { batchEligiblePct: Number(e.target.value) })
                    }
                    className="mt-2 w-full accent-emerald-500"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onCalculate}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-slate-950 shadow-lg hover:bg-slate-200 transition"
        >
          <Calculator className="h-4 w-4" aria-hidden="true" />
          Calculate Deterministic Savings
        </button>
      </div>
    </section>
  );
};
