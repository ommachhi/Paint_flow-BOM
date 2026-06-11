import { Router } from 'express';
import { getAnalytics, insights, topProducts } from '../controllers/analyticsController';

const router = Router();

router.get('/dashboard', getAnalytics);
router.get('/top-products', topProducts);
router.get('/insights', insights);

export default router;
