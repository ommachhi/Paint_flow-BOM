import { MultiFormatReader, BarcodeFormat, DecodeHintType, RGBLuminanceSource, BinaryBitmap, HybridBinarizer } from '@zxing/library';
import { Jimp } from 'jimp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function decodeBarcodeFromBufferWithRobustCrops(buffer) {
  try {
    const image = await Jimp.read(buffer);
    const width = image.bitmap.width;
    const height = image.bitmap.height;

    const decodeJimp = (jimpImg) => {
      const w = jimpImg.bitmap.width;
      const h = jimpImg.bitmap.height;
      const rgba = jimpImg.bitmap.data;
      const luminances = new Uint8ClampedArray(w * h);
      for (let i = 0, j = 0; i < rgba.length; i += 4, j++) {
        luminances[j] = 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
      }
      const source = new RGBLuminanceSource(luminances, w, h);
      const bitmap = new BinaryBitmap(new HybridBinarizer(source));
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.CODE_128, BarcodeFormat.EAN_13, BarcodeFormat.UPC_A]);
      hints.set(DecodeHintType.TRY_HARDER, true);
      const reader = new MultiFormatReader();
      reader.setHints(hints);
      return reader.decode(bitmap).getText();
    };

    const tryDecodes = (jimpImg) => {
      // 1. Try original
      try {
        const res = decodeJimp(jimpImg);
        if (res) return res;
      } catch (e) {}

      // 2. Try contrast 0.4
      try {
        const contrastImg = jimpImg.clone().contrast(0.4);
        const res = decodeJimp(contrastImg);
        if (res) return res;
      } catch (e) {}

      // 3. Try resize width 800
      try {
        const aspect = jimpImg.bitmap.height / jimpImg.bitmap.width;
        const resized = jimpImg.clone().resize({ w: 800, h: Math.round(800 * aspect) });
        const res = decodeJimp(resized);
        if (res) return res;
      } catch (e) {}

      // 4. Try resize + contrast
      try {
        const aspect = jimpImg.bitmap.height / jimpImg.bitmap.width;
        const resized = jimpImg.clone().resize({ w: 800, h: Math.round(800 * aspect) }).contrast(0.4);
        const res = decodeJimp(resized);
        if (res) return res;
      } catch (e) {}

      return null;
    };

    // Crop options
    const crops = [
      { name: 'full', x: 0, y: 0, w: width, h: height },
      { name: 'bottom_35', x: 0, y: height - Math.floor(height * 0.35), w: width, h: Math.floor(height * 0.35) },
      { name: 'bottom_50', x: 0, y: height - Math.floor(height * 0.50), w: width, h: Math.floor(height * 0.50) },
      { name: 'middle_60', x: 0, y: Math.floor(height * 0.20), w: width, h: Math.floor(height * 0.60) }
    ];

    for (const crop of crops) {
      try {
        const cropped = image.clone().crop({
          x: crop.x,
          y: crop.y,
          w: crop.w,
          h: crop.h
        });
        const res = tryDecodes(cropped);
        if (res) {
          return { crop: crop.name, barcode: res };
        }
      } catch (e) {
        console.error(`Crop ${crop.name} failed:`, e.message);
      }
    }

    return null;
  } catch (err) {
    console.error(err);
    return null;
  }
}

async function runTest() {
  const filePath2 = path.join(__dirname, '..', 'uploads', 'final_products', 'paint_brush.png');
  if (fs.existsSync(filePath2)) {
    const res2 = await decodeBarcodeFromBufferWithRobustCrops(fs.readFileSync(filePath2));
    console.log('Decoded final product with robust crop strategy:', res2);
  } else {
    console.log('final product not found');
  }
}

runTest();
