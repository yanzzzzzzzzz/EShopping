import { CreateOrderInput, createOrder, findOrderById, findAllOrders, updateOrderStatus } from '../repository/order.repository';
import { publishEvent } from '../messaging/kafka.producer';
import { createEvent, EventTypes, OrderCreatedPayload, PlatformEvent, InventoryReservedPayload, InventoryReserveFailedPayload } from '@eshopping/shared-events';
import { logger } from '../utils/logger';

export async function handleCreateOrder(input: CreateOrderInput, correlationId?: string) {
  const order = await createOrder(input);

  // Publish order.created event with items for inventory reservation
  const event = createEvent<OrderCreatedPayload>(EventTypes.ORDER_CREATED, {
    orderId: order.id,
    customerName: order.customerName,
    totalAmount: Number(order.totalAmount),
    items: input.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
  }, correlationId);

  await publishEvent(event);
  logger.info(`[Service] Order created and event published: ${order.id}`, {
    eventId: event.eventId,
    correlationId,
    eventType: event.eventType,
  });

  return order;
}

export async function handleGetOrder(orderId: string) {
  return findOrderById(orderId);
}

export async function handleGetOrders() {
  return findAllOrders();
}

export async function handleInventoryEvent(event: PlatformEvent): Promise<void> {
  switch (event.eventType) {
    case EventTypes.INVENTORY_RESERVED: {
      const payload = event.payload as InventoryReservedPayload;
      await updateOrderStatus(payload.orderId, 'PENDING_PAYMENT');
      logger.info(`[Service] Order ${payload.orderId} updated to PENDING_PAYMENT after inventory reserved`, {
        eventId: event.eventId,
        correlationId: event.correlationId,
        eventType: event.eventType,
      });
      break;
    }
    case EventTypes.INVENTORY_RESERVE_FAILED: {
      const payload = event.payload as InventoryReserveFailedPayload;
      await updateOrderStatus(payload.orderId, 'OUT_OF_STOCK');
      logger.info(`[Service] Order ${payload.orderId} updated to OUT_OF_STOCK after reservation failed`, {
        eventId: event.eventId,
        correlationId: event.correlationId,
        eventType: event.eventType,
      });
      break;
    }
    default:
      break;
  }
}
