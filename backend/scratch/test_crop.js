import { Jimp } from 'jimp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runTest() {
  const filePath = path.join(__dirname, '..', 'uploads', 'final_products', 'paint_brush.png');
  const image = await Jimp.read(filePath);
  const width = image.bitmap.width;
  const height = image.bitmap.height;

  const cropHeight = Math.floor(height * 0.35);
  // Try passing an object to crop
  const cropped = image.clone().crop({
    x: 0,
    y: height - cropHeight,
    w: width,
    h: cropHeight
  });
  
  await cropped.writeAsync(path.join(__dirname, 'test_crop.png'));
  console.log('Saved test_crop.png. Width:', width, 'Height:', cropHeight);
}

runTest();
