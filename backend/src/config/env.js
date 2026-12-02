import 'dotenv/config';

function parseCorsOrigins(rawOrigin) {
  const value = rawOrigin || 'http://localhost:3000';
  const origins = value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length <= 1 ? origins[0] || 'http://localhost:3000' : origins;
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN),
  storageDriver: process.env.STORAGE_DRIVER || 'memory',
  databaseUrl: process.env.DATABASE_URL || '',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseJwtSecret: process.env.SUPABASE_JWT_SECRET || '',
};
