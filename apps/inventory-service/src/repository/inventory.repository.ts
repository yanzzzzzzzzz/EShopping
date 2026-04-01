import { prisma } from './prisma.client';
import { logger } from '../utils/logger';

export interface SeedInventoryInput {
  productId: string;
  productName: string;
  totalQuantity: number;
}

export async function seedInventory(input: SeedInventoryInput) {
  const inventory = await prisma.inventory.upsert({
    where: { productId: input.productId },
    update: {
      productName: input.productName,
      totalQuantity: input.totalQuantity,
      availableQuantity: input.totalQuantity,
    },
    create: {
      productId: input.productId,
      productName: input.productName,
      totalQuantity: input.totalQuantity,
      availableQuantity: input.totalQuantity,
    },
  });
  logger.info(`[DB] Inventory seeded: ${input.productId} (qty: ${input.totalQuantity})`);
  return inventory;
}

export async function findInventoryByProductId(productId: string) {
  return prisma.inventory.findUnique({ where: { productId } });
}

export async function findAllInventory() {
  const inventories = await prisma.inventory.findMany({
    orderBy: { updatedAt: 'desc' },
  });
  logger.info(`[DB] Found ${inventories.length} inventory items`);
  return inventories;
}

export interface ReservationItem {
  productId: string;
  quantity: number;
}

export interface ReserveResult {
  success: boolean;
  failedItems?: { productId: string; requestedQuantity: number; availableQuantity: number }[];
}

export async function reserveInventory(orderId: string, items: ReservationItem[]): Promise<ReserveResult> {
  // Use a transaction for all-or-nothing reservation
  return prisma.$transaction(async (tx) => {
    const failedItems: { productId: string; requestedQuantity: number; availableQuantity: number }[] = [];

    // Check availability for all items first
    for (const item of items) {
      const inventory = await tx.inventory.findUnique({
        where: { productId: item.productId },
      });

      if (!inventory || inventory.availableQuantity < item.quantity) {
        failedItems.push({
          productId: item.productId,
          requestedQuantity: item.quantity,
          availableQuantity: inventory?.availableQuantity ?? 0,
        });
      }
    }

    if (failedItems.length > 0) {
      logger.warn(`[DB] Reservation failed for order ${orderId}: insufficient stock`);
      return { success: false, failedItems };
    }

    // Reserve all items
    for (const item of items) {
      await tx.inventory.update({
        where: { productId: item.productId },
        data: { availableQuantity: { decrement: item.quantity } },
      });

      await tx.inventoryReservation.create({
        data: {
          orderId,
          productId: item.productId,
          quantity: item.quantity,
          status: 'RESERVED',
        },
      });
    }

    logger.info(`[DB] Inventory reserved for order ${orderId}`);
    return { success: true };
  });
}

export async function confirmReservation(orderId: string): Promise<boolean> {
  const reservations = await prisma.inventoryReservation.findMany({
    where: { orderId, status: 'RESERVED' },
  });

  if (reservations.length === 0) {
    logger.warn(`[DB] No RESERVED reservations found for order ${orderId}`);
    return false;
  }

  await prisma.inventoryReservation.updateMany({
    where: { orderId, status: 'RESERVED' },
    data: { status: 'CONFIRMED' },
  });

  logger.info(`[DB] Reservations confirmed for order ${orderId}`);
  return true;
}

export async function releaseReservation(orderId: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const reservations = await tx.inventoryReservation.findMany({
      where: { orderId, status: 'RESERVED' },
    });

    if (reservations.length === 0) {
      logger.warn(`[DB] No RESERVED reservations found to release for order ${orderId}`);
      return false;
    }

    // Restore available quantity for each product
    for (const reservation of reservations) {
      await tx.inventory.update({
        where: { productId: reservation.productId },
        data: { availableQuantity: { increment: reservation.quantity } },
      });
    }

    await tx.inventoryReservation.updateMany({
      where: { orderId, status: 'RESERVED' },
      data: { status: 'RELEASED' },
    });

    logger.info(`[DB] Reservations released for order ${orderId}`);
    return true;
  });
}
