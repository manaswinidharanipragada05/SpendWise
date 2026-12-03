import 'dotenv/config';

function parseCorsOrigins(rawOrigin) {
  const value = rawOrigin || 'http://localhost:3000';
  const origins = value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length <= 1 ? origins[0] || 'http://localhost:3000' : origins;
}

const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const supabaseJwksUrl =
  (process.env.SUPABASE_JWKS_URL || '').trim() ||
  (supabaseUrl ? `${supabaseUrl}/auth/v1/.well-known/jwks.json` : '');
const supabaseJwtIssuer =
  (process.env.SUPABASE_JWT_ISSUER || '').trim() ||
  (supabaseUrl ? `${supabaseUrl}/auth/v1` : '');

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN),
  storageDriver: (process.env.STORAGE_DRIVER || 'memory').trim().toLowerCase(),
  databaseUrl: process.env.DATABASE_URL || '',
  dbSsl: process.env.DB_SSL,
  supabaseUrl,
  supabaseJwksUrl,
  supabaseJwtIssuer,
  supabaseJwtAudience: (process.env.SUPABASE_JWT_AUDIENCE || 'authenticated').trim(),
  supabaseJwtSecret: process.env.SUPABASE_JWT_SECRET || '',
};
