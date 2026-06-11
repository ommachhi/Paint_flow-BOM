import mongoose from 'mongoose';
import { ProductModel } from '../src/models/Product.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function checkDb() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/paintflow_ai');
  console.log('Connected to DB');
  
  const products = await ProductModel.find({});
  console.log('Total Products:', products.length);
  
  products.forEach(p => {
    console.log(`Name: ${p.name} | Image: ${p.image} | ImageURL: ${p.imageUrl}`);
  });
  
  await mongoose.disconnect();
}

checkDb();
