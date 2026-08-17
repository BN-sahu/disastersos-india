import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';

import { config } from './config/index.js';
import { authenticate, errorHandler, generalRateLimiter, sosRateLimiter, requireRole } from './middleware/index.js';
import { logger } from './utils/index.js';

import authRoutes from './routes/auth.routes.js';
import sosRoutes from './routes/sos.routes.js';
import shelterRoutes from './routes/shelters.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(generalRateLimiter);
app.use(authenticate);

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'disastersos-india-api', time: new Date().toISOString() }));

app.use('/api/auth', authRoutes);
app.use('/api/sos', sosRateLimiter, sosRoutes);
app.use('/api/shelters', shelterRoutes);
app.use('/api/admin', requireRole('district_officer', 'state_admin', 'super_admin'), adminRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

app.listen(config.port, () => {
  logger.info(`DisasterSOS India API listening on port ${config.port} (${config.nodeEnv})`);
  if (!config.geminiApiKey) logger.warn('GEMINI_API_KEY not set — verification will use the rule-based mock fallback.');
});
