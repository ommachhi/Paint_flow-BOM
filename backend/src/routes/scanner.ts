// src/routes/scanner.ts
import { Router } from 'express';
import multer from 'multer';
import {
  recognizeProduct,
  createSession,
  getSession,
  uploadSessionImage,
  resetSession,
  scanBarcode
} from '../controllers/scannerController';
import { protect } from '../middleware/authMiddleware';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// POST /api/scanner/recognize
// Direct base64 recognition endpoint
router.post('/recognize', protect, recognizeProduct);

// POST /api/scanner/scan
// Exact barcode match endpoint
router.post('/scan', protect, scanBarcode);

// POST /api/scanner/session
// Creates a new QR-scannable mobile session
router.post('/session', protect, createSession);

// GET /api/scanner/:sessionId
// Polls session status (public for mobile access)
router.get('/:sessionId', getSession);

// POST /api/scanner/:sessionId/upload
// Receives image file from mobile scanner (public for mobile access)
router.post('/:sessionId/upload', upload.single('image'), uploadSessionImage);

// POST /api/scanner/:sessionId/reset
// Resets session status to pending (public for mobile access / billing frontend)
router.post('/:sessionId/reset', resetSession);

export default router;
