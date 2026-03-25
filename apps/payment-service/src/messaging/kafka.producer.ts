import { Kafka, Producer } from 'kafkajs';
import { PlatformEvent, PLATFORM_EVENTS_TOPIC } from '@eshopping/shared-events';
import { logger } from '../utils/logger';

const kafka = new Kafka({
  clientId: 'payment-service',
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
  await producer.send({
    topic,
    messages: [
      {
        key: event.eventId,
        value: JSON.stringify(event),
      },
    ],
  });
  logger.info(`[Kafka] Published event: ${event.eventType} (${event.eventId})`);
}
