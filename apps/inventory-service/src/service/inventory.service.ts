import {
  PlatformEvent,
  EventTypes,
  OrderCreatedPayload,
  PaymentCompletedPayload,
  PaymentFailedPayload,
  InventoryReservedPayload,
  InventoryReserveFailedPayload,
  InventoryConfirmedPayload,
  InventoryReleasedPayload,
  createEvent,
} from '@eshopping/shared-events';
import {
  reserveInventory,
  confirmReservation,
  releaseReservation,
  ReservationItem,
} from '../repository/inventory.repository';
import { publishEvent } from '../messaging/kafka.producer';
import { logger } from '../utils/logger';

export async function handleEvent(event: PlatformEvent): Promise<void> {
  switch (event.eventType) {
    case EventTypes.ORDER_CREATED:
      await handleOrderCreated(event);
      break;
    case EventTypes.PAYMENT_COMPLETED:
      await handlePaymentCompleted(event);
      break;
    case EventTypes.PAYMENT_FAILED:
      await handlePaymentFailed(event);
      break;
    default:
      break;
  }
}

async function handleOrderCreated(event: PlatformEvent): Promise<void> {
  const payload = event.payload as OrderCreatedPayload;
  const items: ReservationItem[] = payload.items.map((i: { productId: string; quantity: number }) => ({
    productId: i.productId,
    quantity: i.quantity,
  }));

  const result = await reserveInventory(payload.orderId, items);

  if (result.success) {
    const reservedEvent = createEvent<InventoryReservedPayload>(
      EventTypes.INVENTORY_RESERVED,
      {
        orderId: payload.orderId,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        reservationStatus: 'RESERVED',
      },
      event.correlationId,
    );
    await publishEvent(reservedEvent);
    logger.info(`[Service] Inventory reserved for order ${payload.orderId}`, {
      eventId: reservedEvent.eventId,
      correlationId: event.correlationId,
      eventType: reservedEvent.eventType,
    });
  } else {
    const failedEvent = createEvent<InventoryReserveFailedPayload>(
      EventTypes.INVENTORY_RESERVE_FAILED,
      {
        orderId: payload.orderId,
        reason: 'INSUFFICIENT_STOCK',
        failedItems: result.failedItems!,
      },
      event.correlationId,
    );
    await publishEvent(failedEvent);
    logger.info(`[Service] Inventory reservation failed for order ${payload.orderId}`, {
      eventId: failedEvent.eventId,
      correlationId: event.correlationId,
      eventType: failedEvent.eventType,
    });
  }
}

async function handlePaymentCompleted(event: PlatformEvent): Promise<void> {
  const payload = event.payload as PaymentCompletedPayload;
  const confirmed = await confirmReservation(payload.orderId);

  if (confirmed) {
    const confirmedEvent = createEvent<InventoryConfirmedPayload>(
      EventTypes.INVENTORY_CONFIRMED,
      {
        orderId: payload.orderId,
        reservationStatus: 'CONFIRMED',
      },
      event.correlationId,
    );
    await publishEvent(confirmedEvent);
    logger.info(`[Service] Inventory confirmed for order ${payload.orderId}`, {
      eventId: confirmedEvent.eventId,
      correlationId: event.correlationId,
      eventType: confirmedEvent.eventType,
    });
  } else {
    logger.warn(`[Service] No reservation to confirm for order ${payload.orderId}`);
  }
}

async function handlePaymentFailed(event: PlatformEvent): Promise<void> {
  const payload = event.payload as PaymentFailedPayload;
  const released = await releaseReservation(payload.orderId);

  if (released) {
    const releasedEvent = createEvent<InventoryReleasedPayload>(
      EventTypes.INVENTORY_RELEASED,
      {
        orderId: payload.orderId,
        reservationStatus: 'RELEASED',
      },
      event.correlationId,
    );
    await publishEvent(releasedEvent);
    logger.info(`[Service] Inventory released for order ${payload.orderId}`, {
      eventId: releasedEvent.eventId,
      correlationId: event.correlationId,
      eventType: releasedEvent.eventType,
    });
  } else {
    logger.warn(`[Service] No reservation to release for order ${payload.orderId}`);
  }
}
