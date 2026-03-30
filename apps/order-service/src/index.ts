import express from 'express';
import { orderRouter } from './controller/order.controller';
import { initKafkaProducer } from './messaging/kafka.producer';
import { startKafkaConsumer } from './messaging/kafka.consumer';
import { initPrisma } from './repository/prisma.client';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3001;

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
  app.use('/api/orders', orderRouter);

  // Init dependencies
  await initPrisma();
  await initKafkaProducer();
  await startKafkaConsumer();

  app.listen(PORT, () => {
    logger.info(`order-service running on port ${PORT}`);
  });
}

main().catch((err) => {
  logger.error(`Failed to start order-service: ${err}`);
  process.exit(1);
});
