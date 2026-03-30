import { Kafka } from 'kafkajs';
import { PlatformEvent, PLATFORM_EVENTS_TOPIC, EventTypes } from '@eshopping/shared-events';
import { handleInventoryEvent } from '../service/order.service';
import { logger } from '../utils/logger';

const kafka = new Kafka({
  clientId: 'order-service',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
});

const INVENTORY_EVENT_TYPES = new Set<string>([
  EventTypes.INVENTORY_RESERVED,
  EventTypes.INVENTORY_RESERVE_FAILED,
]);

export async function startKafkaConsumer(): Promise<void> {
  const consumer = kafka.consumer({ groupId: 'order-service-group' });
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

      // Only handle inventory events
      if (!INVENTORY_EVENT_TYPES.has(event.eventType)) {
        await consumer.commitOffsets([{ topic: msgTopic, partition, offset: (Number(message.offset) + 1).toString() }]);
        return;
      }

      const correlationId =
        (message.headers?.correlationId?.toString()) ||
        event.correlationId;

      const log = logger.withContext({
        eventId: event.eventId,
        eventType: event.eventType,
        correlationId,
      });

      log.info(`[Kafka] Received inventory event: ${event.eventType}`);

      try {
        await handleInventoryEvent(event);
        log.info('[Kafka] Inventory event processed successfully');
      } catch (err) {
        log.error(`[Kafka] Failed to process inventory event: ${err}`);
      }

      await consumer.commitOffsets([{ topic: msgTopic, partition, offset: (Number(message.offset) + 1).toString() }]);
    },
  });
}
