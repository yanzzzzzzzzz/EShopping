import { prisma } from './prisma.client';
import { logger } from '../utils/logger';
import { PaymentResult } from '@eshopping/shared-types';

export async function findOrderById(orderId: string) {
  return prisma.order.findUnique({ where: { id: orderId } });
}

export async function createPaymentAndUpdateOrder(orderId: string, result: PaymentResult) {
  const paymentStatus = result === 'SUCCESS' ? 'COMPLETED' : 'FAILED';
  const orderStatus = result === 'SUCCESS' ? 'PAID' : 'PAYMENT_FAILED';

  // Use transaction to ensure atomicity
  const [payment] = await prisma.$transaction([
    prisma.payment.create({
      data: {
        orderId,
        status: paymentStatus,
        processedAt: new Date(),
      },
    }),
    prisma.order.update({
      where: { id: orderId },
      data: { status: orderStatus },
    }),
  ]);

  logger.info(`[DB] Payment created: ${payment.id}, order ${orderId} updated to ${orderStatus}`);
  return payment;
}
