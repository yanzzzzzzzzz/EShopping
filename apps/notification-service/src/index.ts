import express from 'express';
import { startKafkaConsumer } from './messaging/kafka.consumer';
import { initDlqProducer } from './messaging/dlq.producer';
import { initPrisma } from './repository/prisma.client';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3003;

async function main() {
  const app = express();
  app.use(express.json());

  // Health check
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  // Init dependencies
  await initPrisma();
  await initDlqProducer();

  // Start Kafka consumer
  await startKafkaConsumer();

  app.listen(PORT, () => {
    logger.info(`notification-service running on port ${PORT}`);
  });
}

main().catch((err) => {
  logger.error(`Failed to start notification-service: ${err}`);
  process.exit(1);
});
