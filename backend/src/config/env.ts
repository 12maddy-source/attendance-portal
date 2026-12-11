import dotenv from 'dotenv';

dotenv.config();

// Database settings. Used by both the API server and the migration script.
export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'attendance_db',
  user: process.env.DB_USER || 'attendance_app',
  password: process.env.DB_PASSWORD || '',
  // Set DB_SSL=true for Amazon RDS, which enforces TLS by default.
  ssl: process.env.DB_SSL === 'true',
};

interface AppConfig {
  port: number;
  jwtSecret: string;
  corsOrigins: string[];
}

const fail = (message: string): never => {
  console.error(`FATAL: ${message}`);
  process.exit(1);
};

const loadAppConfig = (): AppConfig => {
  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret) fail('JWT_SECRET is not set. Refusing to start without it.');
  if (jwtSecret!.length < 32) fail('JWT_SECRET must be at least 32 characters long.');

  return {
    port: Number(process.env.PORT) || 5001,
    jwtSecret: jwtSecret!,
    corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
  };
};

let cached: AppConfig | undefined;

// API server settings. Validated on first use; the server calls this at startup
// so a missing or weak JWT_SECRET stops the process immediately.
export const appConfig = (): AppConfig => (cached ??= loadAppConfig());
