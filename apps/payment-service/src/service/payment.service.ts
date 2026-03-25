import { PaymentResult } from '@eshopping/shared-types';
import { createPaymentAndUpdateOrder } from '../repository/payment.repository';
import { publishEvent } from '../messaging/kafka.producer';
import {
  createEvent,
  EventTypes,
  PaymentCompletedPayload,
  PaymentFailedPayload,
} from '@eshopping/shared-events';
import { logger } from '../utils/logger';

export async function handleProcessPayment(orderId: string, result: PaymentResult, correlationId?: string) {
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
