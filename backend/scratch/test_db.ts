import mongoose from 'mongoose';
import { ProductModel } from '../src/models/Product.js';

async function run() {
  await mongoose.connect('mongodb://127.0.0.1:27017/paintflow');
  const p = await ProductModel.findOne({code: 'PNT000011'});
  console.log('Product:', p);
  const p2 = await ProductModel.findOne({code: 'PNT000039'});
  console.log('PNT000039:', p2 ? 'exists' : 'missing');
  process.exit(0);
}
run();
