import mongoose from 'mongoose';
import { ProductModel } from '../src/models/Product.js';

async function run() {
  await mongoose.connect('mongodb://127.0.0.1:27017/paintflow_ai');
  const p11 = await ProductModel.findOne({code: 'PNT000011'});
  console.log('PNT000011 exists?', !!p11);
  if (p11) {
    console.log('Has embedding?', !!p11.embedding, 'Length:', p11.embedding?.length);
  }
  process.exit(0);
}
run();
