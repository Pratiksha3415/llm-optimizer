import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import { describe, expect, it, vi } from 'vitest';

// Ensure integration tests use the in-memory store rather than any live .env database
vi.hoisted(() => {
  process.env.DATABASE_URL = '';
  process.env.RESEND_API_KEY = '';
});

import { createApp } from '../server/src/app.js';

const app = createApp();

async function requestApp(
  method: string,
  url: string,
  body?: unknown
): Promise<{ status: number; headers: Record<string, string | string[] | undefined>; text: string }> {
  return new Promise((resolve, reject) => {
    const socket = new Socket();
    const req = new IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = {
      host: 'localhost:3001',
      'x-forwarded-for': '127.0.0.1',
    };

    if (body !== undefined) {
      const json = JSON.stringify(body);
      req.headers['content-type'] = 'application/json';
      req.headers['content-length'] = Buffer.byteLength(json).toString();
      req.push(json);
    }
    req.push(null);

    const res = new ServerResponse(req);
    const chunks: Buffer[] = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = ((chunk: unknown, ...args: unknown[]) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      return (origWrite as (...a: unknown[]) => boolean)(chunk, ...args);
    }) as typeof res.write;

    res.end = ((chunk?: unknown, ...args: unknown[]) => {
      if (chunk && typeof chunk !== 'function') {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      const result = (origEnd as (...a: unknown[]) => ServerResponse)(chunk, ...args);
      resolve({
        status: res.statusCode,
        headers: res.getHeaders() as Record<string, string | string[] | undefined>,
        text: Buffer.concat(chunks).toString('utf-8'),
      });
      return result;
    }) as typeof res.end;

    app(req, res, (err: unknown) => {
      if (err) reject(err);
    });
  });
}

describe('API Integration & Security', () => {
  it('12. GET /api/health returns service status and spendGuard cap', async () => {
    const res = await requestApp('GET', '/api/health');
    expect(res.status).toBe(200);
    const body = JSON.parse(res.text) as {
      status: string;
      spendGuard: { capUsd: number };
    };
    expect(body.status).toBe('ok');
    expect(body.spendGuard.capUsd).toBeGreaterThan(0);
  });

  it('13. POST /api/intake rejects oversized input (>1500 chars) with error', async () => {
    const res = await requestApp('POST', '/api/intake', {
      description: 'a'.repeat(1600),
    });
    expect(res.status).toBe(400);
    const body = JSON.parse(res.text) as { ok: boolean; error: string };
    expect(body.ok).toBe(false);
    expect(body.error).toContain('1500');
  });

  it('14. POST /api/reports saves lead, strips PII on GET /api/reports/:slug, and renders OG SVG', async () => {
    const payload = {
      email: 'founder@example.com',
      companyName: 'Secret Startup Inc',
      role: 'CTO',
      monthlySpendBand: '$1k–$5k/mo',
      alertOnly: false,
      workloads: [
        {
          id: 'w-1',
          label: 'Support Bot',
          provider: 'openai',
          modelId: 'gpt-4o',
          requestsPerMonth: 40000,
          avgInputTokens: 1500,
          avgOutputTokens: 400,
          taskType: 'chat',
          qualityPreference: 'good_enough',
          cachedPrefixPct: 50,
          batchEligiblePct: 0,
        },
      ],
    };

    const createRes = await requestApp('POST', '/api/reports', payload);
    expect(createRes.status).toBe(201);
    const created = JSON.parse(createRes.text) as { slug: string; publicUrl: string };
    expect(created.slug).toBeTruthy();

    // Public GET must return report without email or companyName
    const publicRes = await requestApp('GET', `/api/reports/${created.slug}`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.text).not.toContain('founder@example.com');
    expect(publicRes.text).not.toContain('Secret Startup Inc');

    // Dynamic OG image endpoint must return SVG containing TokenTrim branding
    const ogRes = await requestApp('GET', `/api/og/${created.slug}`);
    expect(ogRes.status).toBe(200);
    expect(String(ogRes.headers['content-type'])).toContain('image/svg+xml');
    expect(ogRes.text).toContain('TOKENTRIM BY METERLINE');
  });
});
