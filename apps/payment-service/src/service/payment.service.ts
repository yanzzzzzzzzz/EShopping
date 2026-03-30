import { PaymentResult } from '@eshopping/shared-types';
import { findOrderById, createPaymentAndUpdateOrder } from '../repository/payment.repository';
import { publishEvent } from '../messaging/kafka.producer';
import {
  createEvent,
  EventTypes,
  PaymentCompletedPayload,
  PaymentFailedPayload,
} from '@eshopping/shared-events';
import { logger } from '../utils/logger';

export class PaymentValidationError extends Error {
  public statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'PaymentValidationError';
    this.statusCode = statusCode;
  }
}

export async function handleProcessPayment(orderId: string, result: PaymentResult, correlationId?: string) {
  // Validate order exists and is in correct status
  const order = await findOrderById(orderId);
  if (!order) {
    throw new PaymentValidationError('Order not found', 404);
  }
  if (order.status !== 'PENDING_PAYMENT') {
    throw new PaymentValidationError(
      `Order is in ${order.status} status. Only PENDING_PAYMENT orders can be paid.`,
      409,
    );
  }

  const payment = await createPaymentAndUpdateOrder(orderId, result);

  if (result === 'SUCCESS') {
    const event = createEvent<PaymentCompletedPayload>(EventTypes.PAYMENT_COMPLETED, {
      orderId,
      paymentId: payment.id,
    }, correlationId);
    await publishEvent(event);
    logger.info(`[Service] Payment completed event published for order: ${orderId}`, {
      eventId: event.eventId,
      correlationId,
      eventType: event.eventType,
    });
  } else {
    const event = createEvent<PaymentFailedPayload>(EventTypes.PAYMENT_FAILED, {
      orderId,
      paymentId: payment.id,
    }, correlationId);
    await publishEvent(event);
    logger.info(`[Service] Payment failed event published for order: ${orderId}`, {
      eventId: event.eventId,
      correlationId,
      eventType: event.eventType,
    });
  }

  return payment;
}
