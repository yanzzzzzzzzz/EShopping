import { Kafka } from 'kafkajs';
import { PlatformEvent, PLATFORM_EVENTS_TOPIC, EventTypes } from '@eshopping/shared-events';
import { handleEvent } from '../service/inventory.service';
import { isEventProcessed, markEventProcessed } from '../repository/processed-event.repository';
import { logger } from '../utils/logger';

const RELEVANT_EVENT_TYPES = new Set<string>([
  EventTypes.ORDER_CREATED,
  EventTypes.PAYMENT_COMPLETED,
  EventTypes.PAYMENT_FAILED,
]);

const kafka = new Kafka({
  clientId: 'inventory-service',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
});

export async function startKafkaConsumer(): Promise<void> {
  const consumer = kafka.consumer({ groupId: 'inventory-service-group' });
  await consumer.connect();
  logger.info('[Kafka] Consumer connected');

  const topic = process.env.KAFKA_TOPIC || PLATFORM_EVENTS_TOPIC;
  await consumer.subscribe({ topic, fromBeginning: false });
  logger.info(`[Kafka] Subscribed to topic: ${topic}`);

  await consumer.run({
    autoCommit: false,
    eachMessage: async ({ topic: msgTopic, partition, message }) => {
      const value = message.value?.toString();
      if (!value) return;

      let event: PlatformEvent;
      try {
        event = JSON.parse(value);
      } catch {
        logger.error(`[Kafka] Failed to parse message: ${value}`);
        await consumer.commitOffsets([{ topic: msgTopic, partition, offset: (Number(message.offset) + 1).toString() }]);
        return;
      }

      // Only handle relevant events
      if (!RELEVANT_EVENT_TYPES.has(event.eventType)) {
        await consumer.commitOffsets([{ topic: msgTopic, partition, offset: (Number(message.offset) + 1).toString() }]);
        return;
      }

      const correlationId =
        (message.headers?.correlationId?.toString()) ||
        event.correlationId;

      const logCtx = {
        eventId: event.eventId,
        eventType: event.eventType,
        correlationId,
      };
      const log = logger.withContext(logCtx);

      log.info(`[Kafka] Received event: ${event.eventType}`);

      // Idempotency check
      try {
        const alreadyProcessed = await isEventProcessed(event.eventId);
        if (alreadyProcessed) {
          log.info('[Kafka] Duplicate event skipped');
          await consumer.commitOffsets([{ topic: msgTopic, partition, offset: (Number(message.offset) + 1).toString() }]);
          return;
        }
      } catch (err) {
        log.error(`[Kafka] Idempotency check failed: ${err}`);
        return;
      }

      try {
        await handleEvent(event);
        await markEventProcessed(event.eventId);
        log.info('[Kafka] Event processed successfully');
      } catch (err) {
        log.error(`[Kafka] Failed to process event: ${err}`);
      }

      await consumer.commitOffsets([{ topic: msgTopic, partition, offset: (Number(message.offset) + 1).toString() }]);
    },
  });
}
