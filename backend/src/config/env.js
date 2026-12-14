// Single place where environment variables are read (12-factor config).
// 'dotenv/config' loads .env as a side effect. ES imports are hoisted, so any module that imports
// this file is guaranteed to see the loaded values.
import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV || 'development';

// A missing secret in production must crash at startup, not silently use a weak default.
if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is required in production');
}

const env = {
  nodeEnv,
  port: Number(process.env.PORT) || 3000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:4200',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret',
  // Access token: short-lived, stateless. Refresh token: long-lived, stored (hashed) server-side.
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  refreshTokenTtlMs: (Number(process.env.REFRESH_TOKEN_TTL_DAYS) || 7) * 24 * 60 * 60 * 1000,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
  // PostgreSQL connection. Separate parts (not one URL) so special characters in the password
  // need no escaping, and tests can switch databases by overriding only DB_NAME.
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'ecommerce',
    logging: process.env.DB_LOGGING === 'true',
  },
  // Startup seed: admin account + sample products (inserted only when the tables are empty).
  seed: {
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD,
    sampleProducts: process.env.SEED_SAMPLE_PRODUCTS === 'true',
  },
};

export default env;
