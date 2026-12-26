import React, { useState } from 'react';
import { Sparkles, AlertTriangle, Loader2, ArrowRight } from 'lucide-react';
import { WorkloadLine } from '@tokentrim/shared';

interface PlainEnglishIntakeProps {
  onApplyLines: (lines: WorkloadLine[]) => void;
}

const EXAMPLES = [
  'We run a support bot on GPT-4-class models, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets.',
  'Coding assistant on Claude Sonnet handling 120k requests/month (~4k input, 800 output tokens, 60% shared repo context) plus a 50k/mo RAG Q&A bot on Gemini 2.5 Pro.',
];

export const PlainEnglishIntake: React.FC<PlainEnglishIntakeProps> = ({ onApplyLines }) => {
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim().length < 5) return;

    setLoading(true);
    setErrorNotice(null);
    setSuccessNotice(null);

    try {
      const res = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: description.trim() }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        lines?: WorkloadLine[];
        providerUsed?: string;
        error?: string;
      };

      if (res.ok && data.ok && data.lines && data.lines.length > 0) {
        onApplyLines(data.lines);
        setSuccessNotice(
          `Extracted ${data.lines.length} workload line${data.lines.length > 1 ? 's' : ''} (${data.providerUsed}). Review any "AI-inferred" fields below before calculating.`
        );
      } else {
        setErrorNotice(data.error ?? 'Failed to parse workload description.');
      }
    } catch {
      setErrorNotice('Network error reaching AI intake.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="intake-heading"
      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          <h2 id="intake-heading" className="text-lg font-semibold text-white">
            Describe your LLM workload in plain English
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-400">
          AI intake • Schema-validated
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="plain-english-input" className="sr-only">
            Describe your LLM workload
          </label>
          <textarea
            id="plain-english-input"
            rows={3}
            maxLength={1500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
            className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span>Try an example:</span>
              {EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setDescription(ex)}
                  className="rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-slate-300 hover:border-emerald-500/50 hover:text-white transition"
                >
                  Example {i + 1}
                </button>
              ))}
            </div>
            <span>{description.length}/1500</span>
          </div>
        </div>

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={loading || description.trim().length < 5}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Extracting workloads...
              </>
            ) : (
              <>
                Parse into Workload Form
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>

      {errorNotice && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
          <p>{errorNotice}</p>
        </div>
      )}

      {successNotice && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-sm text-emerald-200"
        >
          {successNotice}
        </div>
      )}
    </section>
  );
};
