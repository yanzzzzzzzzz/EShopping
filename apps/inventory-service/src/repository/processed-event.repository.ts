import { prisma } from './prisma.client';
import { logger } from '../utils/logger';

export async function isEventProcessed(eventId: string): Promise<boolean> {
  const existing = await prisma.processedEvent.findUnique({
    where: { eventId },
  });
  return existing !== null;
}

export async function markEventProcessed(eventId: string): Promise<void> {
  await prisma.processedEvent.create({
    data: { eventId },
  });
  logger.info(`[Idempotency] Event marked as processed: ${eventId}`, { eventId });
}
