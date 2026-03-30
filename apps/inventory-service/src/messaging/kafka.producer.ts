import { Kafka, Producer } from 'kafkajs';
import { PlatformEvent, PLATFORM_EVENTS_TOPIC } from '@eshopping/shared-events';
import { logger } from '../utils/logger';

const kafka = new Kafka({
  clientId: 'inventory-service',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
});

let producer: Producer;

export async function initKafkaProducer(): Promise<void> {
  producer = kafka.producer();
  await producer.connect();
  logger.info('[Kafka] Producer connected');
}

export async function publishEvent(event: PlatformEvent): Promise<void> {
  const topic = process.env.KAFKA_TOPIC || PLATFORM_EVENTS_TOPIC;
  const headers: Record<string, string> = {
    eventType: event.eventType,
  };
  if (event.correlationId) {
    headers.correlationId = event.correlationId;
  }
  await producer.send({
    topic,
    messages: [
      {
        key: event.eventId,
        value: JSON.stringify(event),
        headers,
      },
    ],
  });
  logger.info(`[Kafka] Published event: ${event.eventType} (${event.eventId})`, {
    eventId: event.eventId,
    eventType: event.eventType,
    correlationId: event.correlationId,
  });
}
