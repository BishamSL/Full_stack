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
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
};

export default env;
