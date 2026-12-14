import app from './app.js';
import env from './config/env.js';
import sequelize from './db/sequelize.js';
import { umzug } from './db/migrate.js';
import seed from './seed.js';

// Fail fast with a clear message instead of starting an API that can only return 500s.
try {
  await sequelize.authenticate();
} catch (err) {
  console.error(`Cannot connect to PostgreSQL (${env.db.user}@${env.db.host}:${env.db.port}/${env.db.name}): ${err.message}`);
  console.error('Check DB_* in backend/.env, then run: npm run db:create && npm run migrate');
  process.exit(1);
}

const pending = await umzug.pending();
if (pending.length > 0) {
  console.error(`Database schema is out of date (${pending.length} pending migration(s)). Run: npm run migrate`);
  process.exit(1);
}

await seed();

// Express 5 passes listen errors (e.g. EADDRINUSE) to this callback instead of throwing,
// so they must be handled here or the process would claim to be listening when it is not.
const server = app.listen(env.port, (err) => {
  if (err) {
    console.error(`Failed to start on port ${env.port}:`, err.message);
    process.exit(1);
  }
  console.log(`Backend listening on port ${env.port} (${env.nodeEnv}), database "${env.db.name}"`);
});

// Graceful shutdown: stop accepting requests, then close the DB pool.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await sequelize.close();
      process.exit(0);
    });
  });
}
