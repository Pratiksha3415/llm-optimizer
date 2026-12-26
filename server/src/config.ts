import dotenv from 'dotenv';

dotenv.config({ path: '../.env' });
dotenv.config();

export const config = {
  port: Number(process.env.PORT ?? 3001),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  appBaseUrl: (
    process.env.APP_BASE_URL ??
    process.env.RENDER_EXTERNAL_URL ??
    'http://localhost:3001'
  ).replace(/\/$/, ''),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL ?? '',
  openaiApiKey: process.env.OPENAI_API_KEY ?? '',
  openaiModel: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-3-flash-preview',
  dailyLlmSpendCapUsd: Number(process.env.DAILY_LLM_SPEND_CAP_USD ?? 5.0),
  maxIntakeChars: Number(process.env.MAX_INTAKE_CHARS ?? 1500),
  rateLimitIntakePerMin: Number(process.env.RATE_LIMIT_INTAKE_PER_MIN ?? 10),
  rateLimitLeadsPerMin: Number(process.env.RATE_LIMIT_LEADS_PER_MIN ?? 15),
  resendApiKey: process.env.RESEND_API_KEY ?? '',
  emailFrom: process.env.EMAIL_FROM ?? 'TokenTrim by Meterline <reports@tokentrim.dev>',
};
