import { Pool } from 'pg';
import { CostEngineResult, PublicReport, WorkloadLine } from '@tokentrim/shared';
import { config } from './config.js';

export interface LeadRecord {
  reportSlug: string;
  email: string;
  companyName: string;
  role: string;
  monthlySpendBand: string;
  alertOnly: boolean;
}

interface MemoryReport extends PublicReport {
  id: number;
}

const memoryReports = new Map<string, MemoryReport>();
const memoryLeads: LeadRecord[] = [];
let pool: Pool | null = null;
let schemaReady = false;

async function getPool(): Promise<Pool | null> {
  if (!config.databaseUrl) {
    return null;
  }
  if (!pool) {
    pool = new Pool({
      connectionString: config.databaseUrl,
      ssl: config.databaseUrl.includes('supabase') ? { rejectUnauthorized: false } : undefined,
      max: 10,
    });
  }
  if (!schemaReady) {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS reports (
        id BIGSERIAL PRIMARY KEY,
        slug VARCHAR(32) UNIQUE NOT NULL,
        workloads_json JSONB NOT NULL,
        result_json JSONB NOT NULL,
        total_current_monthly NUMERIC(12, 2) NOT NULL,
        total_optimized_monthly NUMERIC(12, 2) NOT NULL,
        annual_savings NUMERIC(12, 2) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS leads (
        id BIGSERIAL PRIMARY KEY,
        report_slug VARCHAR(32) NOT NULL REFERENCES reports(slug) ON DELETE CASCADE,
        email VARCHAR(254) NOT NULL,
        company_name VARCHAR(120) DEFAULT '',
        role VARCHAR(80) DEFAULT '',
        monthly_spend_band VARCHAR(60) DEFAULT '',
        alert_only BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    schemaReady = true;
  }
  return pool;
}

export async function saveReportWithLead(params: {
  slug: string;
  workloads: WorkloadLine[];
  result: CostEngineResult;
  lead: Omit<LeadRecord, 'reportSlug'>;
}): Promise<{ storedIn: 'postgres' | 'memory'; report: PublicReport }> {
  const { slug, workloads, result, lead } = params;
  const createdAt = new Date().toISOString();
  const db = await getPool();

  if (db) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO reports (slug, workloads_json, result_json, total_current_monthly, total_optimized_monthly, annual_savings)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          slug,
          JSON.stringify(workloads),
          JSON.stringify(result),
          result.totalCurrentMonthlyCost,
          result.totalOptimizedMonthlyCost,
          result.annualSavings,
        ]
      );
      await client.query(
        `INSERT INTO leads (report_slug, email, company_name, role, monthly_spend_band, alert_only)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          slug,
          lead.email,
          lead.companyName,
          lead.role,
          lead.monthlySpendBand,
          lead.alertOnly,
        ]
      );
      await client.query('COMMIT');
      return {
        storedIn: 'postgres',
        report: { slug, createdAt, workloads, result },
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  const report: MemoryReport = {
    id: memoryReports.size + 1,
    slug,
    createdAt,
    workloads,
    result,
  };
  memoryReports.set(slug, report);
  memoryLeads.push({ reportSlug: slug, ...lead });
  return {
    storedIn: 'memory',
    report: { slug, createdAt, workloads, result },
  };
}

export async function getPublicReportBySlug(slug: string): Promise<PublicReport | null> {
  const db = await getPool();
  if (db) {
    const res = await db.query(
      `SELECT slug, workloads_json, result_json, created_at
       FROM reports
       WHERE slug = $1
       LIMIT 1`,
      [slug]
    );
    if (res.rowCount === 0) return null;
    const row = res.rows[0];
    return {
      slug: row.slug,
      createdAt: new Date(row.created_at).toISOString(),
      workloads: row.workloads_json as WorkloadLine[],
      result: row.result_json as CostEngineResult,
    };
  }

  const mem = memoryReports.get(slug);
  if (!mem) return null;
  return {
    slug: mem.slug,
    createdAt: mem.createdAt,
    workloads: mem.workloads,
    result: mem.result,
  };
}
