import { Router, Request, Response } from 'express';
import { seedInventory, findInventoryByProductId, findAllInventory } from '../repository/inventory.repository';
import { logger } from '../utils/logger';

export const inventoryRouter = Router();

// GET /api/inventory
inventoryRouter.get('/', async (req: Request, res: Response) => {
  try {
    const inventories = await findAllInventory();
    logger.info(`[Controller] GET /api/inventory -> ${inventories.length} items`);
    res.json(inventories);
  } catch (err) {
    logger.error(`[Controller] GET /api/inventory failed: ${err}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/inventory/seed
inventoryRouter.post('/seed', async (req: Request, res: Response) => {
  try {
    const { productId, productName, totalQuantity } = req.body;

    if (!productId || !productName || totalQuantity == null) {
      res.status(400).json({ error: 'productId, productName, and totalQuantity are required' });
      return;
    }

    if (typeof totalQuantity !== 'number' || totalQuantity < 0) {
      res.status(400).json({ error: 'totalQuantity must be a non-negative number' });
      return;
    }

    const inventory = await seedInventory({ productId, productName, totalQuantity });
    logger.info(`[Controller] POST /api/inventory/seed -> ${inventory.productId}`);
    res.status(201).json(inventory);
  } catch (err) {
    logger.error(`[Controller] POST /api/inventory/seed failed: ${err}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/inventory/:productId
inventoryRouter.get('/:productId', async (req: Request, res: Response) => {
  try {
    const { productId } = req.params;
    const inventory = await findInventoryByProductId(productId);

    if (!inventory) {
      res.status(404).json({ error: 'Inventory not found' });
      return;
    }

    logger.info(`[Controller] GET /api/inventory/${productId}`);
    res.json(inventory);
  } catch (err) {
    logger.error(`[Controller] GET /api/inventory/${req.params.productId} failed: ${err}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});
