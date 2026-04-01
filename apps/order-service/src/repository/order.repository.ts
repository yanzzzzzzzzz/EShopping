import { Prisma } from '@prisma/client';
import { prisma } from './prisma.client';
import { logger } from '../utils/logger';

export interface CreateOrderInput {
  customerName: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
  }[];
}

export async function createOrder(input: CreateOrderInput) {
  const totalAmount = input.items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0,
  );

  const order = await prisma.order.create({
    data: {
      customerName: input.customerName,
      totalAmount: new Prisma.Decimal(totalAmount),
      status: 'RESERVATION_PENDING',
      items: {
        create: input.items.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: new Prisma.Decimal(item.unitPrice),
          subtotal: new Prisma.Decimal(item.quantity * item.unitPrice),
        })),
      },
    },
    include: { items: true },
  });

  logger.info(`[DB] Order created: ${order.id}`);
  return order;
}

export async function updateOrderStatus(orderId: string, status: string) {
  const order = await prisma.order.update({
    where: { id: orderId },
    data: { status: status as any },
  });
  logger.info(`[DB] Order ${orderId} status updated to ${status}`);
  return order;
}

export async function findOrderById(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, payments: true },
  });

  if (order) {
    logger.info(`[DB] Order found: ${order.id}`);
  } else {
    logger.warn(`[DB] Order not found: ${orderId}`);
  }

  return order;
}

export async function findAllOrders() {
  const orders = await prisma.order.findMany({
    include: { items: true, payments: true },
    orderBy: { createdAt: 'desc' },
  });
  logger.info(`[DB] Found ${orders.length} orders`);
  return orders;
}
