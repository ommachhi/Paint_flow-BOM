import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/paintflow_ai';

console.log('Connecting to:', mongoUrl);

const ProductSchema = new mongoose.Schema(
  {
    name: String,
    brand: String,
    category: String,
    description: String,
    price: Number,
    gst: Number,
    stock: Number,
    lowStockThreshold: Number,
    color: String,
    size: String,
    paintType: String,
    finishType: String,
    imageUrl: String,
    barcode: String,
  },
  { timestamps: true }
);

const ProductModel = mongoose.model('Product', ProductSchema);

async function run() {
  try {
    await mongoose.connect(mongoUrl);
    console.log('Connected to MongoDB');
    const count = await ProductModel.countDocuments();
    console.log(`Current product count: ${count}`);
    const products = await ProductModel.find().limit(10);
    console.log('Sample products:', JSON.stringify(products, null, 2));
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
  }
}

run();
