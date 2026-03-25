import { Router, Request, Response } from 'express';
import { handleProcessPayment } from '../service/payment.service';
import { logger } from '../utils/logger';

export const paymentRouter = Router();

// POST /api/payments
paymentRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { orderId, result } = req.body;

    if (!orderId || !result) {
      res.status(400).json({ error: 'orderId and result are required' });
      return;
    }

    if (result !== 'SUCCESS' && result !== 'FAILED') {
      res.status(400).json({ error: 'result must be SUCCESS or FAILED' });
      return;
    }

    const payment = await handleProcessPayment(orderId, result);
    logger.info(`[Controller] POST /api/payments -> ${payment.id}`);
    res.status(201).json(payment);
  } catch (err) {
    logger.error('[Controller] POST /api/payments failed', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});
