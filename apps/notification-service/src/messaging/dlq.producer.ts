import { Kafka, Producer } from 'kafkajs';
import { PlatformEvent, DlqEvent, PLATFORM_EVENTS_DLQ_TOPIC } from '@eshopping/shared-events';
import { logger } from '../utils/logger';

const kafka = new Kafka({
  clientId: 'notification-service-dlq',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
});

let producer: Producer;

export async function initDlqProducer(): Promise<void> {
  producer = kafka.producer();
  await producer.connect();
  logger.info('[DLQ] Producer connected');
}

export async function sendToDlq(
  originalEvent: PlatformEvent,
  error: string,
  retryCount: number,
): Promise<void> {
  const dlqEvent: DlqEvent = {
    eventId: originalEvent.eventId,
    eventType: originalEvent.eventType,
    failedAt: new Date().toISOString(),
    retryCount,
    error,
    originalEvent,
  };

  await producer.send({
    topic: PLATFORM_EVENTS_DLQ_TOPIC,
    messages: [
      {
        key: originalEvent.eventId,
        value: JSON.stringify(dlqEvent),
      },
    ],
  });

  logger.error(`[DLQ] Event sent to DLQ: ${originalEvent.eventId}`, {
    eventId: originalEvent.eventId,
    eventType: originalEvent.eventType,
    correlationId: originalEvent.correlationId,
    status: 'dlq',
  });
}
