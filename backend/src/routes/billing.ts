import { Router } from 'express';
import { billPdf, createBill, getBill, listBills } from '../controllers/billsController';

const router = Router();

router.get('/', listBills);
router.get('/:id', getBill);
router.get('/:id/pdf', billPdf);
router.post('/', createBill);

export default router;
