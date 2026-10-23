import { Pool } from 'pg';
import { env } from '../config/env';

export const pool = new Pool({
  host: env.postgres.host,
  port: env.postgres.port,
  database: env.postgres.database,
  user: env.postgres.user,
  password: env.postgres.password,
  connectionTimeoutMillis: 2000,
});

pool.on('error', () => {
  // La petición de healthcheck comunica el estado al cliente.
});

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}
