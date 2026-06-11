import { Router } from 'express';
import { generateDescription } from '../controllers/descriptionController';

const router = Router();

router.post('/generate', generateDescription);

export default router;
