import express from 'express';
import { paymentRouter } from './controller/payment.controller';
import { initKafkaProducer } from './messaging/kafka.producer';
import { initPrisma } from './repository/prisma.client';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3002;

async function main() {
  const app = express();
  app.use(express.json());

  // Request logging middleware
  app.use((req, _res, next) => {
    logger.info(`[HTTP] ${req.method} ${req.url}`);
    next();
  });

  // Health check
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  // Routes
  app.use('/api/payments', paymentRouter);

  // Init dependencies
  await initPrisma();
  await initKafkaProducer();

  app.listen(PORT, () => {
    logger.info(`payment-service running on port ${PORT}`);
  });
}

main().catch((err) => {
  logger.error(`Failed to start payment-service: ${err}`);
  process.exit(1);
});
