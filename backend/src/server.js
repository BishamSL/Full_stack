import app from './app.js';
import env from './config/env.js';
import seed from './seed.js';

await seed();

// Express 5 passes listen errors (e.g. EADDRINUSE) to this callback instead of throwing,
// so they must be handled here or the process would claim to be listening when it is not.
app.listen(env.port, (err) => {
  if (err) {
    console.error(`Failed to start on port ${env.port}:`, err.message);
    process.exit(1);
  }
  console.log(`Backend listening on port ${env.port} (${env.nodeEnv})`);
});
