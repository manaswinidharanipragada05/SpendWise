import pg from 'pg';

const { Pool } = pg;

function resolveSslConfig(databaseUrl, explicitSsl) {
  if (explicitSsl === 'false' || explicitSsl === false) {
    return false;
  }
  if (explicitSsl === 'true' || explicitSsl === true) {
    return { rejectUnauthorized: false };
  }

  try {
    const parsed = new URL(databaseUrl);
    const sslMode = parsed.searchParams.get('sslmode');
    if (sslMode === 'disable') {
      return false;
    }
    if (sslMode === 'require' || sslMode === 'verify-ca' || sslMode === 'verify-full') {
      return { rejectUnauthorized: false };
    }
    const isLocalHost =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    return isLocalHost ? false : { rejectUnauthorized: false };
  } catch {
    return { rejectUnauthorized: false };
  }
}

export function createPool(databaseUrl, options = {}) {
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is required when STORAGE_DRIVER is set to "postgres"'
    );
  }

  const ssl = resolveSslConfig(databaseUrl, options.ssl ?? process.env.DB_SSL);

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl,
    max: options.max ?? 10,
    idleTimeoutMillis: options.idleTimeoutMillis ?? 30000,
    connectionTimeoutMillis: options.connectionTimeoutMillis ?? 10000,
  });

  pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err.message);
  });

  return pool;
}

export async function verifyDatabaseConnection(pool) {
  await pool.query('SELECT 1');
  return true;
}
