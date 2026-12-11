/*
 * Applies the SQL files in db/migrations in filename order, once each.
 * Applied files are recorded in the schema_migrations table.
 * An advisory lock means it is safe to run from several instances at once:
 * only one applies migrations, and the others wait and then find nothing to do.
 *
 * Usage: npm run migrate   (after npm run build)
 */
import fs from 'fs';
import path from 'path';
import pool from '../config/database';

const MIGRATIONS_DIR = path.resolve(__dirname, '../../db/migrations');
const LOCK_ID = 727274; // arbitrary, constant for this app

const migrate = async () => {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [LOCK_ID]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename   VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const { rows } = await client.query('SELECT filename FROM schema_migrations');
    const applied = new Set(rows.map((r) => r.filename));
    const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();

    let count = 0;
    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      console.log(`Applying ${file} ...`);
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
      count++;
    }
    console.log(count ? `Applied ${count} migration(s).` : 'Database is up to date.');
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]).catch(() => {});
    client.release();
    await pool.end();
  }
};

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
