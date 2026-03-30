import {
  PlatformEvent,
  EventTypes,
  OrderCreatedPayload,
  PaymentCompletedPayload,
  PaymentFailedPayload,
  InventoryReserveFailedPayload,
  InventoryReleasedPayload,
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

    case EventTypes.INVENTORY_RESERVE_FAILED: {
      const payload = event.payload as InventoryReserveFailedPayload;
      const failedList = payload.failedItems
        .map((i: { productId: string; requestedQuantity: number; availableQuantity: number }) => `  - ${i.productId}: requested ${i.requestedQuantity}, available ${i.availableQuantity}`)
        .join('\n');
      const message =
        `:warning: *Inventory Reservation Failed*\n` +
        `• Order ID: \`${payload.orderId}\`\n` +
        `• Reason: ${payload.reason}\n` +
        `• Failed Items:\n${failedList}\n` +
        `• Time: ${event.occurredAt}`;
      await sendSlackMessage(message);
      logger.info(`[Service] Handled inventory.reserve_failed for order: ${payload.orderId}`);
      break;
    }

    case EventTypes.INVENTORY_RELEASED: {
      const payload = event.payload as InventoryReleasedPayload;
      const message =
        `:recycle: *Inventory Released*\n` +
        `• Order ID: \`${payload.orderId}\`\n` +
        `• Status: ${payload.reservationStatus}\n` +
        `• Time: ${event.occurredAt}`;
      await sendSlackMessage(message);
      logger.info(`[Service] Handled inventory.released for order: ${payload.orderId}`);
      break;
    }

    default:
      logger.warn(`[Service] Unknown event type: ${event.eventType}`);
  }
}
