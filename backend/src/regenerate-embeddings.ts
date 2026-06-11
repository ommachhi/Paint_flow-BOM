// src/regenerate-embeddings.ts
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ProductModel } from './models/Product.js';
import { generateEmbedding, warmupModel } from './utils/embedding.js';
import { loadEmbeddingCache } from './utils/embeddingCache.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '..', 'uploads');

const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/paintflow_ai';

console.log('Connecting to:', mongoUrl);

async function run() {
  try {
    await mongoose.connect(mongoUrl);
    console.log('Connected to MongoDB');

    // Warmup model
    await warmupModel();
    console.log('Model warmed up');

    const products = await ProductModel.find({});
    console.log(`Found ${products.length} products to process.`);

    for (const p of products) {
      console.log(`Processing product: ${p.name}`);
      
      // Determine the image file from the product's imageUrl
      let filename = '';
      if (p.imageUrl) {
        filename = path.basename(p.imageUrl);
      }
      
      if (!filename) {
        console.warn(`  No imageUrl defined for product ${p.name}. Skipping.`);
        continue;
      }

      const imageFilePath = path.join(uploadsDir, filename);
      
      if (fs.existsSync(imageFilePath)) {
        console.log(`  Found image file: ${imageFilePath}`);
        const buffer = fs.readFileSync(imageFilePath);
        
        try {
          console.log(`  Generating embedding...`);
          const embedding = await generateEmbedding(buffer);
          
          p.image = filename;
          p.imageUrl = `/uploads/${filename}`;
          p.embedding = embedding;
          await p.save();
          console.log(`  Successfully updated ${p.name} with new image and embedding.`);
        } catch (embErr: any) {
          console.error(`  Failed to generate embedding for ${p.name}:`, embErr.message);
        }
      } else {
        console.warn(`  Warning: Image file not found: ${imageFilePath}`);
      }
    }

    // Load embeddings cache
    await loadEmbeddingCache();
    console.log('Embedding cache successfully loaded!');

  } catch (error) {
    console.error('Error in script:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

run();
