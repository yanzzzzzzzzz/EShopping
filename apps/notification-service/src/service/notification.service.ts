import {
  PlatformEvent,
  EventTypes,
  OrderCreatedPayload,
  PaymentCompletedPayload,
  PaymentFailedPayload,
} from '@eshopping/shared-events';
import { sendSlackMessage } from './slack.client';
import { logger } from '../utils/logger';

export async function handleEvent(event: PlatformEvent): Promise<void> {
  switch (event.eventType) {
    case EventTypes.ORDER_CREATED: {
      const payload = event.payload as OrderCreatedPayload;
      const message =
        `:shopping_cart: *New Order Created*\n` +
        `• Order ID: \`${payload.orderId}\`\n` +
        `• Customer: ${payload.customerName}\n` +
        `• Total: $${payload.totalAmount.toFixed(2)}\n` +
        `• Time: ${event.occurredAt}`;
      await sendSlackMessage(message);
      logger.info(`[Service] Handled order.created for order: ${payload.orderId}`);
      break;
    }

    case EventTypes.PAYMENT_COMPLETED: {
      const payload = event.payload as PaymentCompletedPayload;
      const message =
        `:white_check_mark: *Payment Completed*\n` +
        `• Order ID: \`${payload.orderId}\`\n` +
        `• Payment ID: \`${payload.paymentId}\`\n` +
        `• Time: ${event.occurredAt}`;
      await sendSlackMessage(message);
      logger.info(`[Service] Handled payment.completed for order: ${payload.orderId}`);
      break;
    }

    case EventTypes.PAYMENT_FAILED: {
      const payload = event.payload as PaymentFailedPayload;
      const message =
        `:x: *Payment Failed*\n` +
        `• Order ID: \`${payload.orderId}\`\n` +
        `• Payment ID: \`${payload.paymentId}\`\n` +
        `• Time: ${event.occurredAt}`;
      await sendSlackMessage(message);
      logger.info(`[Service] Handled payment.failed for order: ${payload.orderId}`);
      break;
    }

    default:
      logger.warn(`[Service] Unknown event type: ${event.eventType}`);
  }
}
