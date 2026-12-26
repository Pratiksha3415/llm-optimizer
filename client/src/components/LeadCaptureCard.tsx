import React, { useState } from 'react';
import { Mail, Share2, Check, Copy, Loader2, ExternalLink } from 'lucide-react';
import { CostEngineResult, WorkloadLine } from '@tokentrim/shared';

interface LeadCaptureCardProps {
  workloads: WorkloadLine[];
  result: CostEngineResult;
}

export const LeadCaptureCard: React.FC<LeadCaptureCardProps> = ({ workloads, result }) => {
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('');
  const [monthlySpendBand, setMonthlySpendBand] = useState('$1k–$5k/mo');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isLowSavings = result.ctaMode === 'honest_low_savings';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          companyName,
          role,
          monthlySpendBand,
          alertOnly: isLowSavings,
          workloads,
        }),
      });
      const data = (await res.json()) as {
        slug?: string;
        publicUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.publicUrl || !data.slug) {
        setError(data.error ?? 'Could not save report. Please check your email.');
        return;
      }
      setSavedUrl(data.publicUrl);
      setSavedSlug(data.slug);
    } catch {
      setError('Network error while saving report.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!savedUrl) return;
    await navigator.clipboard.writeText(savedUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      id="save-report"
      aria-labelledby="save-heading"
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 sm:p-8 shadow-xl"
    >
      {!savedUrl ? (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-start gap-3">
            <Mail className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 id="save-heading" className="text-lg font-bold text-white">
                {isLowSavings
                  ? 'Get notified when model prices drop for your stack'
                  : 'Save & Share Your Report'}
              </h2>
              <p className="text-sm text-slate-400">
                We’ll email your report and generate a public share link. Your email and company
                name are never shown on the public link.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="lead-email" className="mb-1 block text-xs font-medium text-slate-300">
                Work Email *
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lead-company" className="mb-1 block text-xs font-medium text-slate-300">
                Company (optional)
              </label>
              <input
                id="lead-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme AI"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lead-role" className="mb-1 block text-xs font-medium text-slate-300">
                Role (optional)
              </label>
              <input
                id="lead-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="CTO / Staff Engineer"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lead-spend" className="mb-1 block text-xs font-medium text-slate-300">
                Monthly LLM Spend
              </label>
              <select
                id="lead-spend"
                value={monthlySpendBand}
                onChange={(e) => setMonthlySpendBand(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="<$500/mo">&lt;$500/mo</option>
                <option value="$500–$1k/mo">$500–$1k/mo</option>
                <option value="$1k–$5k/mo">$1k–$5k/mo</option>
                <option value="$5k–$25k/mo">$5k–$25k/mo</option>
                <option value="$25k+/mo">$25k+/mo</option>
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-400">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving Report...
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  {isLowSavings ? 'Save Stack & Enable Alerts' : 'Email & Create Shareable Link'}
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold">
            <Check className="h-5 w-5" aria-hidden="true" />
            Report saved! Your PII-free public link is ready to share.
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              readOnly
              aria-label="Shareable report URL"
              value={savedUrl}
              className="flex-1 min-w-[240px] rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-slate-200"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 transition"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>
            <a
              href={`/?report=${savedSlug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              Open Public View
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          {savedSlug && (
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
              <div className="mb-2 text-xs text-slate-400">Open Graph Social Preview Card:</div>
              <img
                src={`/api/og/${savedSlug}`}
                alt="Generated Open Graph preview card showing LLM savings"
                className="w-full max-w-md rounded-lg border border-slate-800"
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
};
