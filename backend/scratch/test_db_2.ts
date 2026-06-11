import mongoose from 'mongoose';
import { ProductModel } from '../src/models/Product.js';

async function run() {
  await mongoose.connect('mongodb://127.0.0.1:27017/paintflow_ai');
  const products = await ProductModel.find({}, 'code name').lean();
  console.log('Total products:', products.length);
  const p11 = await ProductModel.findOne({code: 'PNT000011'});
  console.log('PNT000011 exists?', !!p11);
  if (p11) console.log('PNT000011 Name:', p11.name);
  process.exit(0);
}
run();
