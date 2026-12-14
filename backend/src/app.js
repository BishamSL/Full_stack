// Builds the Express app (no listen) so it can be imported by tests later.
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import env from './config/env.js';
import healthRoutes from './routes/health.js';
import userRoutes from './modules/users/user.routes.js';
import productRoutes from './modules/products/product.routes.js';
import orderRoutes from './modules/orders/order.routes.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
// credentials: true lets the browser send/receive the refresh cookie cross-origin (4200 -> 3000).
// It requires an exact origin (not '*'), which corsOrigin already is.
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

app.use('/health', healthRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Must stay last so it catches errors from everything above.
app.use(errorHandler);

export default app;
