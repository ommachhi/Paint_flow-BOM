import { Router } from 'express';
import { getAllLogs, stockIn, stockOut } from '../controllers/inventoryController';

const router = Router();

router.get('/', getAllLogs);
router.post('/stock-in', stockIn);
router.post('/stock-out', stockOut);

export default router;
