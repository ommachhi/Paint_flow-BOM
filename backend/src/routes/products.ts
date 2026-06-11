import { Router } from 'express';
import { createProduct, getAllProducts, getProductById, updateProduct, deleteProduct, getLowStockProducts, recognizeProduct, analyzeProduct, checkDuplicate } from '../controllers/productsController';
import { upload } from '../middleware/upload';

const router = Router();

router.post('/', upload.single('image'), createProduct);
router.get('/', getAllProducts);
router.get('/check-duplicate', checkDuplicate);
router.get('/low-stock', getLowStockProducts);
router.post('/recognize', upload.single('image'), recognizeProduct);
router.post('/analyze', upload.single('image'), analyzeProduct);
router.get('/:id', getProductById);
router.put('/:id', upload.single('image'), updateProduct);
router.delete('/:id', deleteProduct);

export default router;
