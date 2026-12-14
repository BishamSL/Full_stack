// Creates the application database if it does not exist yet.
//   npm run db:create             -> uses DB_NAME from .env (default "ecommerce")
//   npm run db:create ecommerce_test
// Connects to the built-in "postgres" maintenance database, because you cannot be connected to a
// database that does not exist yet.
import pg from 'pg';
import env from '../config/env.js';

const target = process.argv[2] || env.db.name;
if (!/^[a-z_][a-z0-9_]*$/.test(target)) {
  console.error(`Refusing odd database name "${target}" (use lowercase letters, digits, underscore).`);
  process.exit(1);
}

const client = new pg.Client({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: 'postgres',
});

try {
  await client.connect();
  const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [target]);
  if (rowCount > 0) {
    console.log(`Database "${target}" already exists`);
  } else {
    // Identifiers cannot be parameterized; the name was validated against a strict pattern above.
    await client.query(`CREATE DATABASE ${target}`);
    console.log(`Created database "${target}"`);
  }
} catch (err) {
  console.error(`Could not create database: ${err.message}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
