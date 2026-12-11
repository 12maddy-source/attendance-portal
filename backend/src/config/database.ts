import { Pool, types } from 'pg';
import { dbConfig } from './env';

// Return DATE columns as plain 'YYYY-MM-DD' strings instead of JS Dates,
// so a calendar day is never shifted by the server's timezone.
types.setTypeParser(types.builtins.DATE, (value: string) => value);

const pool = new Pool({
  host: dbConfig.host,
  port: dbConfig.port,
  database: dbConfig.database,
  user: dbConfig.user,
  password: dbConfig.password,
  ssl: dbConfig.ssl ? { rejectUnauthorized: false } : undefined,
  max: 10,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

export const connectDB = async () => {
  try {
    const { rows } = await pool.query('SELECT version()');
    console.log(`PostgreSQL connected: ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`);
    console.log(rows[0].version);
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};

export default pool;
