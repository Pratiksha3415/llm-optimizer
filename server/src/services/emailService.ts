import { config } from '../config.js';

export interface EmailSendResult {
  sent: boolean;
  reason?: string;
}

export async function sendReportEmail(params: {
  to: string;
  reportUrl: string;
  annualSavings: number;
  monthlySavings: number;
  alertOnly: boolean;
}): Promise<EmailSendResult> {
  const { to, reportUrl, annualSavings, monthlySavings, alertOnly } = params;

  if (!config.resendApiKey) {
    console.info(
      `[email:dev-fallback] Would send report email to ${to} | URL: ${reportUrl} | Annual savings: $${annualSavings.toFixed(0)}`
    );
    return { sent: false, reason: 'RESEND_API_KEY not configured (logged in server).' };
  }

  const subject = alertOnly
    ? 'Your TokenTrim stack is saved — we will alert you on price drops'
    : `Your LLM Cost Report: Save $${Math.round(annualSavings).toLocaleString()}/year`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <h2 style="margin-bottom: 8px;">TokenTrim by Meterline</h2>
      <p style="color: #475569;">Here is your saved LLM workload optimization report.</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 20px 0;">
        <div style="font-size: 13px; color: #64748b; text-transform: uppercase;">Estimated Savings</div>
        <div style="font-size: 28px; font-weight: 700; color: #059669; margin-top: 4px;">
          $${Math.round(monthlySavings).toLocaleString()}/mo ($${Math.round(annualSavings).toLocaleString()}/yr)
        </div>
      </div>
      <p>
        <a href="${reportUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">
          View &amp; Share Public Report
        </a>
      </p>
      <p style="font-size: 12px; color: #64748b; margin-top: 24px;">
        Note: Your email and company name are never shown on the public share link.
      </p>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.resendApiKey}`,
      },
      body: JSON.stringify({
        from: config.emailFrom,
        to: [to],
        subject,
        html,
      }),
    });
    if (!res.ok) {
      return { sent: false, reason: `Resend HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Email send failed',
    };
  }
}
