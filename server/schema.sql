-- Supabase / PostgreSQL Schema for TokenTrim by Meterline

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

CREATE INDEX IF NOT EXISTS idx_reports_slug ON reports (slug);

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

CREATE INDEX IF NOT EXISTS idx_leads_email ON leads (email);
