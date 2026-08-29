import express from 'express';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';

import { config } from './config/index.js';
import { authenticate, errorHandler, generalRateLimiter, sosRateLimiter, requireRole } from './middleware/index.js';
import { logger } from './utils/index.js';
import { initializeSocketHandlers } from './sockets/index.js';
import { initRedis } from './services/redis.service.js';

import authRoutes from './routes/auth.routes.js';
import sosRoutes from './routes/sos.routes.js';
import shelterRoutes from './routes/shelters.routes.js';
import adminRoutes from './routes/admin.routes.js';
import disasterRoutes from './routes/disasters.routes.js';
import incidentRoutes from './routes/incidents.routes.js';
import requestRoutes from './routes/requests.routes.js';
import resourceRoutes from './routes/resources.routes.js';
import teamRoutes from './routes/teams.routes.js';
import alertRoutes from './routes/alerts.routes.js';
import aiRoutes from './routes/ai.routes.js';
import reportRoutes from './routes/reports.routes.js';
import userRoutes from './routes/users.routes.js';

const app = express();
const httpServer = createServer(app);

// Socket.IO setup
const io = new SocketServer(httpServer, {
  cors: {
    origin: config.corsOrigin,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Make io accessible in routes via req.app
app.set('io', io);

app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(generalRateLimiter);
app.use(authenticate);

app.get('/health', (req, res) => res.json({
  status: 'ok',
  service: 'disastersos-india-api',
  time: new Date().toISOString(),
  socketClients: io.engine.clientsCount,
  redis: config.redisUrl ? 'configured' : 'not configured',
}));

// Original routes
app.use('/api/auth', authRoutes);
app.use('/api/sos', sosRateLimiter, sosRoutes);
app.use('/api/shelters', shelterRoutes);
app.use('/api/admin', requireRole('district_officer', 'state_admin', 'super_admin'), adminRoutes);

// New disaster management routes
app.use('/api/disasters', disasterRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

// Initialize Redis + Socket.IO Redis adapter (if available)
async function initServices() {
  const redisClient = await initRedis();

  // If Redis is available, attach the Socket.IO Redis adapter for horizontal scaling
  if (redisClient) {
    try {
      const { createAdapter } = await import('@socket.io/redis-adapter');
      const pubClient = redisClient;
      const subClient = pubClient.duplicate();
      await subClient.connect();
      io.adapter(createAdapter(pubClient, subClient));
      logger.info('[socket.io] Redis adapter attached — horizontal scaling enabled');
    } catch (err) {
      logger.warn('[socket.io] Redis adapter not available:', err.message, '— running in single-instance mode');
    }
  }

  // Initialize Socket.IO event handlers
  initializeSocketHandlers(io);
}

initServices().then(() => {
  httpServer.listen(config.port, () => {
    logger.info(`DisasterSOS India API listening on port ${config.port} (${config.nodeEnv})`);
    logger.info(`Socket.IO ready for connections`);
    if (!config.geminiApiKey) logger.warn('GEMINI_API_KEY not set — verification will use the rule-based mock fallback.');
    if (!config.mapboxToken) logger.warn('MAPBOX_TOKEN not set — map routing features will use straight-line fallback.');
    if (!config.redisUrl) logger.warn('REDIS_URL not set — running without Redis caching/presence.');
  });
}).catch(err => {
  logger.error('Failed to initialize services:', err);
  process.exit(1);
});
