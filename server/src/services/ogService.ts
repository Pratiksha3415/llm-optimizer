import { PublicReport } from '@tokentrim/shared';

function formatMoney(n: number): string {
  return '$' + Math.round(n).toLocaleString('en-US');
}

export function generateOgSvg(report: PublicReport): string {
  const { result, workloads } = report;
  const current = formatMoney(result.totalCurrentMonthlyCost);
  const optimized = formatMoney(result.totalOptimizedMonthlyCost);
  const annual = formatMoney(result.annualSavings);
  const monthly = formatMoney(result.monthlySavings);
  const pct =
    result.totalCurrentMonthlyCost > 0
      ? Math.round((result.monthlySavings / result.totalCurrentMonthlyCost) * 100)
      : 0;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#090d16"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#10b981"/>
      <stop offset="100%" stop-color="#34d399"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="48" y="48" width="1104" height="534" rx="24" fill="#131c2e" stroke="#263248" stroke-width="2"/>

  <text x="96" y="122" fill="#34d399" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="700" letter-spacing="1.5">TOKENTRIM BY METERLINE</text>
  <text x="96" y="166" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="22">LLM Cost Optimization Audit (${workloads.length} workload${workloads.length === 1 ? '' : 's'})</text>

  <text x="96" y="275" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="84" font-weight="800">${annual}/yr</text>
  <text x="96" y="330" fill="#10b981" font-family="system-ui, -apple-system, sans-serif" font-size="32" font-weight="600">Potential savings (${monthly}/mo • ${pct}% reduction)</text>

  <rect x="96" y="395" width="460" height="125" rx="16" fill="#0f172a" stroke="#1e293b"/>
  <text x="128" y="440" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="20">Current Monthly Spend</text>
  <text x="128" y="492" fill="#f1f5f9" font-family="system-ui, -apple-system, sans-serif" font-size="42" font-weight="700">${current}/mo</text>

  <rect x="596" y="395" width="508" height="125" rx="16" fill="#064e3b" fill-opacity="0.35" stroke="#10b981" stroke-opacity="0.5"/>
  <text x="628" y="440" fill="#6ee7b7" font-family="system-ui, -apple-system, sans-serif" font-size="20">Optimized Monthly Spend</text>
  <text x="628" y="492" fill="#ecfdf5" font-family="system-ui, -apple-system, sans-serif" font-size="42" font-weight="700">${optimized}/mo</text>
</svg>`;
}
