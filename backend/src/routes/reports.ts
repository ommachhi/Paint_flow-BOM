import { Router } from 'express';
import { dailyReport, monthlyReport, productsReport, revenueReport } from '../controllers/reportsController';

const router = Router();

router.get('/daily', dailyReport);
router.get('/monthly', monthlyReport);
router.get('/products', productsReport);
router.get('/revenue', revenueReport);

export default router;
