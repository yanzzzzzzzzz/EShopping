import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

export const prisma = new PrismaClient();

export async function initPrisma(): Promise<void> {
  await prisma.$connect();
  logger.info('[DB] Prisma connected to PostgreSQL');
}
