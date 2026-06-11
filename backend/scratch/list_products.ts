import mongoose from 'mongoose';
import { ProductModel } from '../src/models/Product.js';

async function run() {
  await mongoose.connect('mongodb://127.0.0.1:27017/paintflow');
  const products = await ProductModel.find({}, 'code name').lean();
  console.log('Total products:', products.length);
  console.log('Codes:', products.map(p => p.code).join(', '));
  process.exit(0);
}
run();
