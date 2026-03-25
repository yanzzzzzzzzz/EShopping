import { CreateOrderInput, createOrder, findOrderById } from '../repository/order.repository';
import { publishEvent } from '../messaging/kafka.producer';
import { createEvent, EventTypes, OrderCreatedPayload } from '@eshopping/shared-events';
import { logger } from '../utils/logger';

export async function handleCreateOrder(input: CreateOrderInput, correlationId?: string) {
  const order = await createOrder(input);

  // Publish order.created event
  const event = createEvent<OrderCreatedPayload>(EventTypes.ORDER_CREATED, {
    orderId: order.id,
    customerName: order.customerName,
    totalAmount: Number(order.totalAmount),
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
