import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { handleProcessPayment, PaymentValidationError } from '../service/payment.service';
import { logger } from '../utils/logger';

export const paymentRouter = Router();

// POST /api/payments
paymentRouter.post('/', async (req: Request, res: Response) => {
  const correlationId = (req.headers['x-correlation-id'] as string) || randomUUID();
  const log = logger.withContext({ correlationId });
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

    const payment = await handleProcessPayment(orderId, result, correlationId);
    log.info(`[Controller] POST /api/payments -> ${payment.id}`);
    res.setHeader('x-correlation-id', correlationId);
    res.status(201).json(payment);
  } catch (err) {
    if (err instanceof PaymentValidationError) {
      log.warn(`[Controller] POST /api/payments validation failed: ${err.message}`);
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    log.error(`[Controller] POST /api/payments failed: ${err}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});
