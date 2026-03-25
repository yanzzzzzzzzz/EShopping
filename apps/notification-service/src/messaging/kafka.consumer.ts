import { Kafka } from 'kafkajs';
import { PlatformEvent, PLATFORM_EVENTS_TOPIC } from '@eshopping/shared-events';
import { handleEvent } from '../service/notification.service';
import { isEventProcessed, markEventProcessed } from '../repository/processed-event.repository';
import { withRetry } from './retry.handler';
import { sendToDlq } from './dlq.producer';
import { logger } from '../utils/logger';

const MAX_RETRIES = 3;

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
    autoCommit: false,
    eachMessage: async ({ topic: msgTopic, partition, message }) => {
      const value = message.value?.toString();
      if (!value) return;

      let event: PlatformEvent;
      try {
        event = JSON.parse(value);
      } catch {
        logger.error(`[Kafka] Failed to parse message: ${value}`);
        // Commit unparseable messages to avoid blocking
        await consumer.commitOffsets([{ topic: msgTopic, partition, offset: (Number(message.offset) + 1).toString() }]);
        return;
      }

      // Extract correlationId from headers (fallback to event body)
      const correlationId =
        (message.headers?.correlationId?.toString()) ||
        event.correlationId;

      const logCtx = {
        eventId: event.eventId,
        eventType: event.eventType,
        correlationId,
      };
      const log = logger.withContext(logCtx);

      log.info(`[Kafka] Received event: ${event.eventType}`, { status: 'start' });

      // Idempotency check
      try {
        const alreadyProcessed = await isEventProcessed(event.eventId);
        if (alreadyProcessed) {
          log.info('[Kafka] Duplicate event skipped', { status: 'skipped' });
          await consumer.commitOffsets([{ topic: msgTopic, partition, offset: (Number(message.offset) + 1).toString() }]);
          return;
        }
      } catch (err) {
        log.error(`[Kafka] Idempotency check failed: ${err}`);
        // Don't commit — will be retried on next consumer restart
        return;
      }

      // Process with retry
      try {
        await withRetry(() => handleEvent(event), MAX_RETRIES, logCtx);
        await markEventProcessed(event.eventId);
        log.info('[Kafka] Event processed successfully', { status: 'success' });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        log.error(`[Kafka] All retries exhausted: ${errorMsg}`, { status: 'fail' });
        try {
          await sendToDlq(event, errorMsg, MAX_RETRIES);
        } catch (dlqErr) {
          log.error(`[Kafka] Failed to send to DLQ: ${dlqErr}`);
          // Don't commit — will be retried on next consumer restart
          return;
        }
      }

      // Commit after successful processing or after sending to DLQ
      await consumer.commitOffsets([{ topic: msgTopic, partition, offset: (Number(message.offset) + 1).toString() }]);
    },
  });
}
