import { randomUUID } from 'crypto';

// Event types
export const EventTypes = {
  ORDER_CREATED: 'order.created',
  PAYMENT_COMPLETED: 'payment.completed',
  PAYMENT_FAILED: 'payment.failed',
  INVENTORY_RESERVED: 'inventory.reserved',
  INVENTORY_RESERVE_FAILED: 'inventory.reserve_failed',
  INVENTORY_CONFIRMED: 'inventory.confirmed',
  INVENTORY_RELEASED: 'inventory.released',
} as const;

export type EventType = (typeof EventTypes)[keyof typeof EventTypes];

// Base event envelope
export interface PlatformEvent<T = unknown> {
  eventId: string;
  eventType: EventType;
  occurredAt: string;
  correlationId?: string;
  payload: T;
}

// Dead Letter Queue event
export interface DlqEvent {
  eventId: string;
  eventType: string;
  failedAt: string;
  retryCount: number;
  error: string;
  originalEvent: PlatformEvent;
}

// Event payloads
export interface OrderCreatedPayload {
  orderId: string;
  customerName: string;
  totalAmount: number;
  items: OrderEventItem[];
}

export interface OrderEventItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface PaymentCompletedPayload {
  orderId: string;
  paymentId: string;
}

export interface PaymentFailedPayload {
  orderId: string;
  paymentId: string;
}

export interface InventoryReservedPayload {
  orderId: string;
  items: { productId: string; quantity: number }[];
  reservationStatus: 'RESERVED';
}

export interface InventoryReserveFailedPayload {
  orderId: string;
  reason: string;
  failedItems: { productId: string; requestedQuantity: number; availableQuantity: number }[];
}

export interface InventoryConfirmedPayload {
  orderId: string;
  reservationStatus: 'CONFIRMED';
}

export interface InventoryReleasedPayload {
  orderId: string;
  reservationStatus: 'RELEASED';
}

// Factory function to create events
export function createEvent<T>(eventType: EventType, payload: T, correlationId?: string): PlatformEvent<T> {
  return {
    eventId: randomUUID(),
    eventType,
    occurredAt: new Date().toISOString(),
    ...(correlationId && { correlationId }),
    payload,
  };
}

// Kafka topics
export const PLATFORM_EVENTS_TOPIC = 'platform-events';
export const PLATFORM_EVENTS_DLQ_TOPIC = 'platform-events-dlq';
