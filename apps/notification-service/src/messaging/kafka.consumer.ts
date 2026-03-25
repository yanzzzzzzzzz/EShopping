import { Kafka } from 'kafkajs';
import { PlatformEvent, PLATFORM_EVENTS_TOPIC } from '@eshopping/shared-events';
import { handleEvent } from '../service/notification.service';
import { logger } from '../utils/logger';

const kafka = new Kafka({
  clientId: 'notification-service',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
});

export async function startKafkaConsumer(): Promise<void> {
  const consumer = kafka.consumer({ groupId: 'notification-service-group' });
  await consumer.connect();
  logger.info('[Kafka] Consumer connected');

  const topic = process.env.KAFKA_TOPIC || PLATFORM_EVENTS_TOPIC;
  await consumer.subscribe({ topic, fromBeginning: false });
  logger.info(`[Kafka] Subscribed to topic: ${topic}`);

  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        const value = message.value?.toString();
        if (!value) return;

        const event: PlatformEvent = JSON.parse(value);
        logger.info(`[Kafka] Received event: ${event.eventType} (${event.eventId})`);

        await handleEvent(event);
      } catch (err) {
        logger.error('[Kafka] Error processing message', err);
      }
    },
  });
}
