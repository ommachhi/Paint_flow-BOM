import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

dotenv.config();

const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/paintflow_ai';
const uploadsDir = path.join(process.cwd(), 'uploads');

console.log('Connecting to MongoDB:', mongoUrl);
console.log('Scanning uploads directory:', uploadsDir);

// Define Schema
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

function getFileHash(filePath) {
  const content = fs.readFileSync(filePath);
  return crypto.createHash('md5').update(content).digest('hex');
}

async function run() {
  try {
    await mongoose.connect(mongoUrl);
    console.log('Connected to MongoDB.');

    if (!fs.existsSync(uploadsDir)) {
      console.log('Uploads directory does not exist.');
      return;
    }

    const files = fs.readdirSync(uploadsDir);
    console.log(`Found ${files.length} total files in uploads directory.`);

    // Group files by hash
    const groups = {};
    for (const file of files) {
      const filePath = path.join(uploadsDir, file);
      // Skip directories if any
      if (fs.statSync(filePath).isDirectory()) {
        continue;
      }
      try {
        const hash = getFileHash(filePath);
        if (!groups[hash]) {
          groups[hash] = [];
        }
        groups[hash].push(file);
      } catch (err) {
        console.error(`Error hashing file ${file}:`, err);
      }
    }

    let totalDeleted = 0;
    let totalUpdatedProducts = 0;

    for (const [hash, fileList] of Object.entries(groups)) {
      if (fileList.length > 1) {
        console.log(`\nFound duplicate group for hash ${hash} (${fileList.length} files):`);
        
        // Sort files: prioritize files without timestamp prefix, then alphabetical
        const isTimestamped = (name) => /^\d{13}-/.test(name);
        fileList.sort((a, b) => {
          const aT = isTimestamped(a);
          const bT = isTimestamped(b);
          if (aT && !bT) return 1;
          if (!aT && bT) return -1;
          return a.localeCompare(b);
        });

        const master = fileList[0];
        const duplicates = fileList.slice(1);
        console.log(`  Master (keeping): ${master}`);
        
        for (const duplicate of duplicates) {
          console.log(`  Duplicate (removing): ${duplicate}`);
          
          // Query products referencing this duplicate file
          const duplicateQueries = [
            duplicate,
            `/uploads/${duplicate}`,
            `uploads/${duplicate}`
          ];
          
          const products = await ProductModel.find({ imageUrl: { $in: duplicateQueries } });
          
          if (products.length > 0) {
            console.log(`    Updating ${products.length} product(s) referencing ${duplicate}...`);
            for (const p of products) {
              const oldUrl = p.imageUrl;
              p.imageUrl = `/uploads/${master}`;
              await p.save();
              console.log(`      Product "${p.name}" updated: "${oldUrl}" -> "${p.imageUrl}"`);
              totalUpdatedProducts++;
            }
          }

          // Delete the duplicate file
          const dupPath = path.join(uploadsDir, duplicate);
          try {
            fs.unlinkSync(dupPath);
            console.log(`    Deleted file: ${duplicate}`);
            totalDeleted++;
          } catch (delErr) {
            console.error(`    Error deleting file ${duplicate}:`, delErr);
          }
        }
      }
    }

    console.log('\n======================================');
    console.log(`Cleanup process finished.`);
    console.log(`Total duplicate files deleted: ${totalDeleted}`);
    console.log(`Total product records updated: ${totalUpdatedProducts}`);
    console.log('======================================');

  } catch (error) {
    console.error('Fatal error during cleanup:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

run();
