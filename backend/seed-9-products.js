import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

dotenv.config();

const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/paintflow_ai';
const srcDir = 'C:\\Users\\Net\\.gemini\\antigravity\\brain\\148d9ed9-67e6-48e0-b3c1-517fce972aee';
const destDir = path.join(process.cwd(), 'uploads');

// Create uploads directory if it doesn't exist
if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true },
    category: {
      type: String,
      required: true,
      enum: ['Interior', 'Exterior', 'Primer', 'Enamel', 'Putty', 'Special Finish', 'Floor Paint', 'Tools', 'Chemical'],
    },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    gst: { type: Number, required: true, enum: [0, 5, 12, 18, 28] },
    stock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 10 },
    color: { type: String, default: '' },
    size: { type: String, default: 'Other' },
    paintType: { type: String, default: '' },
    finishType: { type: String, default: 'Other' },
    imageUrl: { type: String, default: '' },
    barcode: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

const ProductModel = mongoose.model('Product', ProductSchema);

const productsData = [
  {
    name: 'Royale Luxury Interior Emulsion',
    brand: 'Asian Paints',
    category: 'Interior',
    description: 'Smooth finish for interior walls. Washable, durable & long lasting.',
    price: 450,
    gst: 18,
    stock: 50,
    lowStockThreshold: 10,
    color: 'White',
    size: '10L',
    paintType: 'Emulsion',
    finishType: 'Smooth',
    imageFileSrc: 'royale_interior_emulsion_1780482820196.png',
    imageFileDest: 'royale_interior_emulsion.png',
    barcode: '8901234567010',
  },
  {
    name: 'Apox Weather Resistant Exterior Emulsion',
    brand: 'Asian Paints',
    category: 'Exterior',
    description: 'Weather resistant paint for exterior walls. Durable protection.',
    price: 480,
    gst: 18,
    stock: 40,
    lowStockThreshold: 10,
    color: 'White',
    size: '10L',
    paintType: 'Emulsion',
    finishType: 'Matte',
    imageFileSrc: 'apox_exterior_emulsion_1780482837415.png',
    imageFileDest: 'apox_exterior_emulsion.png',
    barcode: '8901234567027',
  },
  {
    name: 'TruCare Premium Acrylic Emulsion',
    brand: 'Asian Paints',
    category: 'Interior',
    description: 'Premium quality acrylic paint. Superior smooth finish.',
    price: 320,
    gst: 18,
    stock: 60,
    lowStockThreshold: 10,
    color: 'White',
    size: '10L',
    paintType: 'Acrylic Emulsion',
    finishType: 'Smooth',
    imageFileSrc: 'trucare_acrylic_emulsion_1780482872723.png',
    imageFileDest: 'trucare_acrylic_emulsion.png',
    barcode: '8901234567034',
  },
  {
    name: 'Synthetic Enamel Paint',
    brand: 'Asian Paints',
    category: 'Enamel',
    description: 'High gloss finish for wood & metal. Long lasting shine.',
    price: 290,
    gst: 18,
    stock: 35,
    lowStockThreshold: 8,
    color: 'White',
    size: '4L',
    paintType: 'Enamel',
    finishType: 'Glossy',
    imageFileSrc: 'synthetic_enamel_1780482890068.png',
    imageFileDest: 'synthetic_enamel.png',
    barcode: '8901234567041',
  },
  {
    name: 'Distemper Interior Wall Paint',
    brand: 'Asian Paints',
    category: 'Interior',
    description: 'Economical paint for interior walls & ceilings.',
    price: 150,
    gst: 18,
    stock: 80,
    lowStockThreshold: 15,
    color: 'White',
    size: '20kg',
    paintType: 'Distemper',
    finishType: 'Matte',
    imageFileSrc: 'distemper_paint_1780482907376.png',
    imageFileDest: 'distemper_paint.png',
    barcode: '8901234567058',
  },
  {
    name: 'TruCare Wall Primer',
    brand: 'Asian Paints',
    category: 'Primer',
    description: 'Seals the surface & improves paint adhesion.',
    price: 210,
    gst: 18,
    stock: 45,
    lowStockThreshold: 10,
    color: 'White',
    size: '10L',
    paintType: 'Primer',
    finishType: 'Matte',
    imageFileSrc: 'trucare_primer_1780482924951.png',
    imageFileDest: 'trucare_primer.png',
    barcode: '8901234567065',
  },
  {
    name: 'Woodstck Wood Finish Paint',
    brand: 'Asian Paints',
    category: 'Special Finish',
    description: 'Beautiful finish for all types of wood surfaces.',
    price: 550,
    gst: 18,
    stock: 25,
    lowStockThreshold: 5,
    color: 'Brown',
    size: '4L',
    paintType: 'Wood Paint',
    finishType: 'Glossy',
    imageFileSrc: 'woodstck_wood_paint_1780482942766.png',
    imageFileDest: 'woodstck_wood_paint.png',
    barcode: '8901234567072',
  },
  {
    name: 'Metaltscn Rust Resistant Metal Paint',
    brand: 'Asian Paints',
    category: 'Special Finish',
    description: 'Rust resistant paint for metal surfaces.',
    price: 580,
    gst: 18,
    stock: 30,
    lowStockThreshold: 5,
    color: 'Silver',
    size: '4L',
    paintType: 'Metal Paint',
    finishType: 'Metallic',
    imageFileSrc: 'metaltscn_metal_paint_1780482955304.png',
    imageFileDest: 'metaltscn_metal_paint.png',
    barcode: '8901234567089',
  },
  {
    name: 'Texture Decorative Wall Paint',
    brand: 'Asian Paints',
    category: 'Special Finish',
    description: 'Decorative texture finish for walls.',
    price: 750,
    gst: 18,
    stock: 20,
    lowStockThreshold: 5,
    color: 'Custom',
    size: '20kg',
    paintType: 'Texture Paint',
    finishType: 'Textured',
    imageFileSrc: 'texture_paint_1780482970416.png',
    imageFileDest: 'texture_paint.png',
    barcode: '8901234567096',
  },
];

async function seed() {
  try {
    await mongoose.connect(mongoUrl);
    console.log('Connected to MongoDB');

    for (const item of productsData) {
      // 1. Copy image file if it exists
      const srcPath = path.join(srcDir, item.imageFileSrc);
      const destPath = path.join(destDir, item.imageFileDest);

      if (fs.existsSync(srcPath)) {
        fs.copyFileSync(srcPath, destPath);
        console.log(`Copied image to: ${destPath}`);
      } else {
        console.warn(`Source image not found: ${srcPath}`);
      }

      // 2. Insert or update the product in MongoDB
      const productObj = {
        name: item.name,
        brand: item.brand,
        category: item.category,
        description: item.description,
        price: item.price,
        gst: item.gst,
        stock: item.stock,
        lowStockThreshold: item.lowStockThreshold,
        color: item.color,
        size: item.size,
        paintType: item.paintType,
        finishType: item.finishType,
        imageUrl: `/uploads/${item.imageFileDest}`,
        barcode: item.barcode,
      };

      // Check if product with this barcode or name already exists
      const existing = await ProductModel.findOne({
        $or: [{ barcode: item.barcode }, { name: item.name }],
      });

      if (existing) {
        await ProductModel.updateOne({ _id: existing._id }, { $set: productObj });
        console.log(`Updated product: ${item.name}`);
      } else {
        const newProduct = new ProductModel(productObj);
        await newProduct.save();
        console.log(`Created product: ${item.name}`);
      }
    }

    console.log('Successfully seeded 9 products!');
  } catch (err) {
    console.error('Error during seeding:', err);
  } finally {
    await mongoose.disconnect();
  }
}

seed();
