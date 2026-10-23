import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from './postgres';

async function runMigrations(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const migrationsDirectory = path.resolve(process.cwd(), 'migrations');
  const migrationFiles = (await fs.readdir(migrationsDirectory))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const version of migrationFiles) {
    const result = await pool.query(
      'SELECT 1 FROM schema_migrations WHERE version = $1',
      [version],
    );

    if (result.rowCount !== 0) {
      continue;
    }

    const sql = await fs.readFile(path.join(migrationsDirectory, version), 'utf8');
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
      await client.query('COMMIT');
      console.log(`Applied migration ${version}`);
    } catch {
      await client.query('ROLLBACK');
      throw new Error('Migration failed');
    } finally {
      client.release();
    }
  }
}

runMigrations()
  .catch(() => {
    console.error('Database migrations failed');
    process.exitCode = 1;
  })
  .finally(() => pool.end());
