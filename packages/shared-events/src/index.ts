import { randomUUID } from 'crypto';

// Event types
export const EventTypes = {
  ORDER_CREATED: 'order.created',
  PAYMENT_COMPLETED: 'payment.completed',
  PAYMENT_FAILED: 'payment.failed',
} as const;

export type EventType = (typeof EventTypes)[keyof typeof EventTypes];

// Base event envelope
export interface PlatformEvent<T = unknown> {
  eventId: string;
  eventType: EventType;
  occurredAt: string;
  payload: T;
}

// Event payloads
export interface OrderCreatedPayload {
  orderId: string;
  customerName: string;
  totalAmount: number;
}

export interface PaymentCompletedPayload {
  orderId: string;
  paymentId: string;
}

export interface PaymentFailedPayload {
  orderId: string;
  paymentId: string;
}

// Factory function to create events
export function createEvent<T>(eventType: EventType, payload: T): PlatformEvent<T> {
  return {
    eventId: randomUUID(),
    eventType,
    occurredAt: new Date().toISOString(),
    payload,
  };
}

// Kafka topic
export const PLATFORM_EVENTS_TOPIC = 'platform-events';
