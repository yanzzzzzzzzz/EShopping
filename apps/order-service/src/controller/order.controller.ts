import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { handleCreateOrder, handleGetOrder, handleGetOrders } from '../service/order.service';
import { logger } from '../utils/logger';

export const orderRouter = Router();

// GET /api/orders
orderRouter.get('/', async (req: Request, res: Response) => {
  try {
    const orders = await handleGetOrders();
    logger.info(`[Controller] GET /api/orders -> ${orders.length} orders`);
    res.json(orders);
  } catch (err) {
    logger.error(`[Controller] GET /api/orders failed: ${err}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/orders
orderRouter.post('/', async (req: Request, res: Response) => {
  const correlationId = (req.headers['x-correlation-id'] as string) || randomUUID();
  const log = logger.withContext({ correlationId });
  try {
    const { customerName, items } = req.body;

    if (!customerName || !items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'customerName and items are required' });
      return;
    }

    const order = await handleCreateOrder({ customerName, items }, correlationId);
    log.info(`[Controller] POST /api/orders -> ${order.id}`);
    res.setHeader('x-correlation-id', correlationId);
    res.status(201).json(order);
  } catch (err) {
    log.error(`[Controller] POST /api/orders failed: ${err}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/orders/:orderId
orderRouter.get('/:orderId', async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const order = await handleGetOrder(orderId);

    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    logger.info(`[Controller] GET /api/orders/${orderId}`);
    res.json(order);
  } catch (err) {
    logger.error(`[Controller] GET /api/orders/${req.params.orderId} failed: ${err}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});
