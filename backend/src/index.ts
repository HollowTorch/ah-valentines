
import fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { setupSocketIO } from './socket/index.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/user.js';
import { matchingRoutes } from './routes/matching.js';
import { chatRoutes } from './routes/chat.js';
import { messageRoutes } from './routes/message.js';
import { safetyRoutes } from './routes/safety.js';
import { adminRoutes } from './routes/admin.js';
import { notificationRoutes } from './routes/notifications.js';
import { expireOldRequests } from './services/chat.js';
import { prisma } from './utils/prisma.js';

const app = fastify({
  logger: process.env.NODE_ENV !== 'production'
    ? { transport: { target: 'pino-pretty' } }
    : true,
});

// Register plugins
await app.register(cookie, {
  secret: process.env.COOKIE_SECRET || 'cookie-secret-change-in-production',
  parseOptions: {},
});

await app.register(cors, {
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
});

await app.register(rateLimit, {
  global: true,
  max: 100,
  timeWindow: '1 minute',
});

// Health check
app.get('/health', async () => ({
  status: 'ok',
  timestamp: new Date().toISOString(),
}));

// API routes
await app.register(authRoutes, { prefix: '/api/auth' });
await app.register(userRoutes, { prefix: '/api/users' });
await app.register(matchingRoutes, { prefix: '/api/matching' });
await app.register(notificationRoutes, { prefix: '/api/notifications' });
await app.register(chatRoutes, { prefix: '/api/chat' });
await app.register(messageRoutes, { prefix: '/api/messages' });
await app.register(safetyRoutes, { prefix: '/api/safety' });
await app.register(adminRoutes, { prefix: '/api/admin' });

// Error handler
app.setErrorHandler((error, request, reply) => {
  app.log.error(error);

  if (error.validation) {
    return reply.status(400).send({
      error: 'Validation error',
      details: error.validation,
    });
  }

  return reply.status(500).send({
    error: 'Internal server error',
  });
});

// Setup Socket.io
setupSocketIO(app);

// Periodic cleanup of expired chat requests
setInterval(async () => {
  try {
    await expireOldRequests(24);
  } catch (error) {
    app.log.error({ err: error }, 'Failed to expire old requests');
  }
}, 60 * 60 * 1000);

// Graceful shutdown
const shutdown = async () => {
  app.log.info('Shutting down...');
  await app.close();
  await prisma.$disconnect();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Start server
const PORT = parseInt(process.env.PORT || '3000');
const HOST = process.env.HOST || '0.0.0.0';

try {
  await app.listen({ port: PORT, host: HOST });
  console.log(`Server running on http://${HOST}:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
