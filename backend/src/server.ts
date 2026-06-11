import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import productsRouter from './routes/products';
import billingRouter from './routes/billing';
import inventoryRouter from './routes/inventory';
import reportsRouter from './routes/reports';
import analyticsRouter from './routes/analytics';
import scannerRouter from './routes/scanner';
import descriptionRouter from './routes/description';
import { errorHandler, notFound } from './middleware/errorHandler';
import { warmupModel }        from './utils/embedding';
import { loadEmbeddingCache } from './utils/embeddingCache';

dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 5000);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(cors({
  origin: (origin, callback) => {
    // Dynamically allow any origin to facilitate local LAN mobile scanner testing
    callback(null, true);
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

const uploadsDir = process.env.UPLOADS_DIR ?? path.join(__dirname, '..', 'uploads');
app.use('/uploads', express.static(uploadsDir));

app.get('/health', (_req, res) => res.json({ success: true, data: { service: 'paintflow-ai-backend' }, message: 'ok' }));

app.use('/api/products', productsRouter);
app.use('/api/bills', billingRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/scanner', scannerRouter);
app.use('/api/description', descriptionRouter);

app.use(notFound);
app.use(errorHandler);

const mongoUrl = process.env.MONGODB_URI;
if (!mongoUrl) {
  console.error('MONGODB_URI not set. Exiting.');
  process.exit(1);
}

mongoose
  .connect(mongoUrl)
  .then(async () => {
    console.log('MongoDB connected');
    
    await warmupModel();
    console.log('[Server] MobileNet model warmed up');

    await loadEmbeddingCache();
    console.log('[Server] Embedding cache ready');

    app.listen(port, () => {
      console.log(`PaintFlow AI backend listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  });
// trigger restart
// trigger restart
// trigger restart
// trigger restart v2
// trigger restart v3
// trigger restart v4
// trigger restart v5
