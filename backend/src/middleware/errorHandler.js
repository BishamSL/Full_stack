import env from '../config/env.js';

// Must be registered last. Express 5 forwards rejected async handlers here automatically.
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }

  const status = err.statusCode || 500;
  if (status >= 500) {
    console.error(err);
  }

  const body = { error: status >= 500 ? 'Internal server error' : err.message };
  if (err.details) body.details = err.details;
  if (status >= 500 && env.nodeEnv !== 'production') body.debug = err.message;

  res.status(status).json(body);
}
