import React, { useEffect, useMemo, useState } from 'react';
import { Terminal, ArrowLeft } from 'lucide-react';
import {
  CostEngineResult,
  PublicReport,
  WorkloadLine,
  calculateWorkloadOptimization,
} from '@tokentrim/shared';
import { PlainEnglishIntake } from './components/PlainEnglishIntake.tsx';
import { WorkloadBuilder } from './components/WorkloadBuilder.tsx';
import { ResultsDashboard } from './components/ResultsDashboard.tsx';
import { LeadCaptureCard } from './components/LeadCaptureCard.tsx';

const STORAGE_KEY = 'tokentrim_workloads_v1';

const DEFAULT_WORKLOADS: WorkloadLine[] = [
  {
    id: 'line-default-1',
    label: 'Customer Support Chat Bot',
    provider: 'openai',
    modelId: 'gpt-4o',
    requestsPerMonth: 40000,
    avgInputTokens: 2200,
    avgOutputTokens: 450,
    taskType: 'chat',
    qualityPreference: 'good_enough',
    cachedPrefixPct: 60,
    batchEligiblePct: 0,
  },
  {
    id: 'line-default-2',
    label: 'Nightly Ticket Tagging Job',
    provider: 'anthropic',
    modelId: 'claude-sonnet',
    requestsPerMonth: 200000,
    avgInputTokens: 800,
    avgOutputTokens: 120,
    taskType: 'classification',
    qualityPreference: 'cheapest',
    cachedPrefixPct: 35,
    batchEligiblePct: 100,
  },
];

function loadSavedWorkloads(): WorkloadLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WORKLOADS;
    const parsed = JSON.parse(raw) as WorkloadLine[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore corrupted storage
  }
  return DEFAULT_WORKLOADS;
}

function getReportSlugFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const querySlug = params.get('report');
  if (querySlug) return querySlug;
  const match = window.location.pathname.match(/^\/r\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export default function App() {
  const [workloads, setWorkloads] = useState<WorkloadLine[]>(loadSavedWorkloads);
  const [hasCalculated, setHasCalculated] = useState(true);
  const [publicReport, setPublicReport] = useState<PublicReport | null>(null);
  const [publicError, setPublicError] = useState<string | null>(null);
  const reportSlug = useMemo(() => getReportSlugFromUrl(), []);

  useEffect(() => {
    if (!reportSlug) return;
    fetch(`/api/reports/${encodeURIComponent(reportSlug)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Report not found');
        return (await res.json()) as PublicReport;
      })
      .then((data) => setPublicReport(data))
      .catch(() => setPublicError('This shared report could not be found or has expired.'));
  }, [reportSlug]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    } catch {
      // ignore quota errors
    }
  }, [workloads]);

  const liveResult: CostEngineResult = useMemo(
    () => calculateWorkloadOptimization(workloads),
    [workloads]
  );

  const handleApplyAiLines = (lines: WorkloadLine[]) => {
    setWorkloads(lines);
    setHasCalculated(false);
  };

  const handleReset = () => {
    setWorkloads(DEFAULT_WORKLOADS);
    setHasCalculated(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="/" className="flex items-center gap-2.5 text-white font-bold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950">
              <Terminal className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-lg">TokenTrim</span>
            <span className="hidden sm:inline rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-xs font-medium text-slate-400">
              by Meterline
            </span>
          </a>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="hidden md:inline">
              6 Providers • 18 Models • Zero AI in Cost Math
            </span>
            <span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 text-emerald-300 font-medium">
              No Login Required
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-8">
        {reportSlug ? (
          <div className="space-y-6">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400 hover:text-emerald-300"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Run your own LLM cost audit
            </a>

            {publicError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-6 text-rose-200">
                {publicError}
              </div>
            )}

            {publicReport && (
              <>
                <ResultsDashboard result={publicReport.result} isPublicView />
              </>
            )}
          </div>
        ) : (
          <>
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                Stop overpaying for frontier LLMs.
              </h1>
              <p className="text-base sm:text-lg text-slate-400">
                Audit your AI bill in 60 seconds using verified per-token pricing, prompt caching,
                batch APIs, and smart routing.
              </p>
            </div>

            <PlainEnglishIntake onApplyLines={handleApplyAiLines} />

            <WorkloadBuilder
              lines={workloads}
              onChange={(next) => {
                setWorkloads(next);
                setHasCalculated(true);
              }}
              onCalculate={() => setHasCalculated(true)}
              onReset={handleReset}
            />

            {hasCalculated && (
              <>
                <ResultsDashboard result={liveResult} />
                <LeadCaptureCard workloads={workloads} result={liveResult} />
              </>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-6xl px-4">
          TokenTrim by Meterline • Deterministic cost engine backed by official provider pricing
          pages • Email &amp; company name are stripped from public share links.
        </div>
      </footer>
    </div>
  );
}
