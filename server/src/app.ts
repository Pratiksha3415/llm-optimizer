import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import {
  LeadCaptureSchema,
  WorkloadRequestSchema,
  calculateWorkloadOptimization,
} from '@tokentrim/shared';
import { config } from './config.js';
import { getPublicReportBySlug, saveReportWithLead } from './db.js';
import { sendReportEmail } from './services/emailService.js';
import { parsePlainEnglishWorkload, spendGuard } from './services/intakeService.js';
import { generateOgSvg } from './services/ogService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistDir = path.resolve(__dirname, '../../client/dist');

const IntakeBodySchema = z.object({
  description: z.string().trim().min(5).max(config.maxIntakeChars),
});

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use(
    cors({
      origin: config.nodeEnv === 'production' ? true : config.clientOrigin,
    })
  );
  app.use(express.json({ limit: '100kb' }));

  const intakeLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: config.rateLimitIntakePerMin,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      ok: false,
      error: 'Rate limit reached on AI intake (10 requests/min).',
    },
  });

  const leadLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: config.rateLimitLeadsPerMin,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many report submissions. Please wait a minute and try again.' },
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiIntakeConfigured: Boolean(config.openaiApiKey || config.geminiApiKey),
      databaseConfigured: Boolean(config.databaseUrl),
      spendGuard: spendGuard.getStatus(),
    });
  });

  app.post('/api/intake', intakeLimiter, async (req, res) => {
    const parsed = IntakeBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: `Please enter between 5 and ${config.maxIntakeChars} characters.`,
      });
      return;
    }

    const result = await parsePlainEnglishWorkload(parsed.data.description);
    if (!result.ok) {
      res.status(422).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/calculate', (req, res) => {
    const parsed = WorkloadRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid workload payload',
        details: parsed.error.flatten(),
      });
      return;
    }
    const result = calculateWorkloadOptimization(parsed.data.lines);
    res.json(result);
  });

  app.post('/api/reports', leadLimiter, async (req, res) => {
    const parsed = LeadCaptureSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid lead or workload input',
        details: parsed.error.flatten(),
      });
      return;
    }

    const { email, companyName, role, monthlySpendBand, alertOnly, workloads } = parsed.data;
    const result = calculateWorkloadOptimization(workloads);
    const slug = crypto.randomBytes(5).toString('hex');

    try {
      const saved = await saveReportWithLead({
        slug,
        workloads,
        result,
        lead: { email, companyName, role, monthlySpendBand, alertOnly },
      });

      const publicUrl = `${config.appBaseUrl}/r/${slug}`;
      const emailResult = await sendReportEmail({
        to: email,
        reportUrl: publicUrl,
        annualSavings: result.annualSavings,
        monthlySavings: result.monthlySavings,
        alertOnly,
      });

      res.status(201).json({
        slug,
        publicUrl,
        storedIn: saved.storedIn,
        emailSent: emailResult.sent,
        report: saved.report,
      });
    } catch (err) {
      console.error('Failed to save report:', err);
      res.status(500).json({ error: 'Failed to save report' });
    }
  });

  app.get('/api/reports/:slug', async (req, res) => {
    const slug = req.params.slug;
    if (!/^[a-zA-Z0-9_-]{4,32}$/.test(slug)) {
      res.status(400).json({ error: 'Invalid report slug' });
      return;
    }
    const report = await getPublicReportBySlug(slug);
    if (!report) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }
    res.json(report);
  });

  app.get('/api/og/:slug', async (req, res) => {
    const report = await getPublicReportBySlug(req.params.slug);
    if (!report) {
      res.status(404).send('Not found');
      return;
    }
    const svg = generateOgSvg(report);
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(svg);
  });

  // Public share route with dynamic Open Graph & Twitter/X Card meta tags
  app.get('/r/:slug', async (req, res) => {
    const slug = req.params.slug;
    const report = await getPublicReportBySlug(slug);
    const title = report
      ? `Save $${Math.round(report.result.annualSavings).toLocaleString()}/yr on LLM APIs — TokenTrim Report`
      : 'TokenTrim by Meterline — LLM Cost Optimization Report';
    const description = report
      ? `Current spend: $${Math.round(report.result.totalCurrentMonthlyCost).toLocaleString()}/mo -> Optimized: $${Math.round(report.result.totalOptimizedMonthlyCost).toLocaleString()}/mo.`
      : 'Deterministic LLM cost audit across OpenAI, Anthropic, Gemini, Mistral, DeepSeek & Groq.';
    const ogImage = `${config.appBaseUrl}/api/og/${encodeURIComponent(slug)}`;
    const shareUrl = `${config.appBaseUrl}/r/${encodeURIComponent(slug)}`;

    const indexPath = path.join(clientDistDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      let html = fs.readFileSync(indexPath, 'utf-8');
      const metaTags = `
        <meta property="og:type" content="website" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}" />
        <meta property="og:image" content="${ogImage}" />
        <meta property="og:url" content="${shareUrl}" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="${title}" />
        <meta name="twitter:description" content="${description}" />
        <meta name="twitter:image" content="${ogImage}" />
      `;
      html = html.replace('</head>', `${metaTags}</head>`);
      res.send(html);
      return;
    }

    // Dev fallback redirect to Vite client if client/dist isn't built
    res.redirect(`${config.clientOrigin}/?report=${encodeURIComponent(slug)}`);
  });

  if (fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  return app;
}
