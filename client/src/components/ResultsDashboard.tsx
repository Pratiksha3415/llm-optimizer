import React from 'react';
import {
  TrendingDown,
  CheckCircle2,
  ArrowRight,
  Layers,
  Zap,
  ShieldCheck,
} from 'lucide-react';
import { CostEngineResult, PROVIDER_NAMES } from '@tokentrim/shared';

interface ResultsDashboardProps {
  result: CostEngineResult;
  isPublicView?: boolean;
}

function fmtUsd(amount: number): string {
  return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function fmtUsdExact(amount: number): string {
  return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const ResultsDashboard: React.FC<ResultsDashboardProps> = ({
  result,
  isPublicView = false,
}) => {
  const { leverTotals } = result;
  const maxLever = Math.max(
    1,
    leverTotals.downgrade,
    leverTotals.caching,
    leverTotals.batch,
    leverTotals.routing,
    leverTotals.committedCapacity
  );

  const levers = [
    {
      name: 'Model Downgrade',
      amount: leverTotals.downgrade,
      color: 'bg-emerald-500',
      note: 'Cheaper model meeting your task quality tier',
    },
    {
      name: 'Prompt Caching',
      amount: leverTotals.caching,
      color: 'bg-cyan-500',
      note: 'Applied to the recommended model only (no double-counting)',
    },
    {
      name: 'Batch API (24h)',
      amount: leverTotals.batch,
      color: 'bg-indigo-500',
      note: '50% off async traffic where supported by provider',
    },
    {
      name: 'Smart Routing (35% split)',
      amount: leverTotals.routing,
      color: 'bg-violet-500',
      note: 'Simple non-batched queries routed to a small model',
    },
    {
      name: 'Meterline Committed (20%)',
      amount: leverTotals.committedCapacity,
      color: 'bg-amber-400',
      note: 'Flat 20% committed-capacity discount on remaining spend',
    },
  ];

  const pctReduction =
    result.totalCurrentMonthlyCost > 0
      ? Math.round((result.monthlySavings / result.totalCurrentMonthlyCost) * 100)
      : 0;

  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      {/* Headline Numbers */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <h2 id="results-heading" className="text-xl font-bold text-white">
              {isPublicView ? 'Shared Optimization Audit' : 'Your Cost Optimization Breakdown'}
            </h2>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            100% Deterministic Math • {pctReduction}% Direct Reduction
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Current Monthly Spend
            </div>
            <div className="mt-2 text-3xl sm:text-4xl font-extrabold text-white">
              {fmtUsdExact(result.totalCurrentMonthlyCost)}
              <span className="text-base font-normal text-slate-400">/mo</span>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-5">
            <div className="text-xs font-medium uppercase tracking-wider text-emerald-300">
              Optimized Monthly Spend
            </div>
            <div className="mt-2 text-3xl sm:text-4xl font-extrabold text-emerald-300">
              {fmtUsdExact(result.totalOptimizedMonthlyCost)}
              <span className="text-base font-normal text-emerald-400/70">/mo</span>
            </div>
            <div className="mt-1 text-xs text-emerald-200/80">
              With Meterline 20% committed: {fmtUsdExact(result.totalAfterMeterlineMonthlyCost)}/mo
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Projected Annual Savings
            </div>
            <div className="mt-2 text-3xl sm:text-4xl font-extrabold text-white">
              {fmtUsd(result.annualSavings)}
              <span className="text-base font-normal text-slate-400">/yr</span>
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Up to {fmtUsd(result.annualSavingsWithMeterline)}/yr with Meterline
            </div>
          </div>
        </div>

        {/* Conditional High-Savings or Low-Savings Callout */}
        {result.ctaMode === 'meterline_high_savings' && (
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                <Zap className="h-4 w-4" aria-hidden="true" />
                High-Volume Savings Opportunity ({fmtUsd(result.monthlySavingsWithMeterline)}/mo)
              </div>
              <p className="text-sm text-amber-100/90">
                Meterline’s routing gateway + 20% committed-capacity pool captures an extra{' '}
                <strong>{fmtUsdExact(result.leverTotals.committedCapacity)}/mo</strong> on top of
                your engineering optimizations with zero code changes.
              </p>
            </div>
            <a
              href="#save-report"
              className="shrink-0 rounded-xl bg-amber-400 px-5 py-2.5 text-center text-sm font-bold text-slate-950 hover:bg-amber-300 transition"
            >
              Book a Meterline Call
            </a>
          </div>
        )}

        {result.ctaMode === 'honest_low_savings' && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-5">
            <ShieldCheck className="h-5 w-5 shrink-0 text-cyan-300 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-cyan-200">
                Your stack is already lean — we won’t invent savings.
              </h3>
              <p className="mt-1 text-sm text-cyan-100/80">
                Estimated direct savings are under $50/month. Save your stack below to get notified
                automatically whenever OpenAI, Anthropic, or Google drop prices for your models.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Lever Contribution Chart */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          <h3 className="text-lg font-semibold text-white">
            Savings by Optimization Lever (Waterfall — No Double-Counting)
          </h3>
        </div>
        <div className="space-y-3.5">
          {levers.map((lever) => {
            const widthPct = Math.min(100, Math.round((lever.amount / maxLever) * 100));
            return (
              <div key={lever.name} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium text-slate-200">{lever.name}</span>
                    <span className="ml-2 hidden sm:inline text-xs text-slate-400">
                      — {lever.note}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-white">
                    {fmtUsdExact(lever.amount)}/mo
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${lever.color} transition-all duration-500`}
                    style={{ width: `${lever.amount > 0 ? Math.max(3, widthPct) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Line Breakdown & Top 3 Model Comparisons */}
      <div className="space-y-5">
        {result.lines.map((line) => (
          <article
            key={line.lineId}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-white">{line.label}</h3>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-300">
                  <span className="font-medium text-slate-200">
                    {line.currentModel.name} ({fmtUsdExact(line.currentMonthlyCost)}/mo)
                  </span>
                  <ArrowRight className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span className="font-semibold text-emerald-300">
                    {line.recommendedModel.name} ({fmtUsdExact(line.optimizedMonthlyCost)}/mo)
                  </span>
                </p>
                <p className="mt-2 text-sm text-slate-400">{line.reason}</p>
              </div>
              <div className="text-right">
                <div className="text-xs uppercase tracking-wider text-slate-400">
                  Line Savings
                </div>
                <div className="text-2xl font-bold text-emerald-400">
                  {line.alreadyOptimal ? (
                    <span className="inline-flex items-center gap-1 text-base text-cyan-300">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Already Optimal
                    </span>
                  ) : (
                    `${fmtUsdExact(line.monthlySavings)}/mo`
                  )}
                </div>
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Top 3 Model Options for This Workload
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs text-slate-400">
                      <th className="pb-2 pr-4 font-medium">Model</th>
                      <th className="pb-2 pr-4 font-medium">Base Cost / mo</th>
                      <th className="pb-2 pr-4 font-medium">Quality Tier</th>
                      <th className="pb-2 font-medium">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {line.topThreeOptions.map((opt) => (
                      <tr key={opt.model.id}>
                        <td className="py-2.5 pr-4 font-medium text-white">
                          {opt.model.name}{' '}
                          <span className="text-xs text-slate-400">
                            ({PROVIDER_NAMES[opt.model.provider]})
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-emerald-300">
                          {fmtUsdExact(opt.monthlyCost)}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-200">
                            {opt.qualityTierLabel} ({opt.qualityScore}/5)
                          </span>
                        </td>
                        <td className="py-2.5 text-slate-300">{opt.tradeOff}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
