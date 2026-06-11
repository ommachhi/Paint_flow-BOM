import { MultiFormatReader, BarcodeFormat, DecodeHintType, RGBLuminanceSource, BinaryBitmap, HybridBinarizer } from '@zxing/library';
import { Jimp } from 'jimp';

export async function decodeBarcodeFromBuffer(buffer: Buffer): Promise<string | null> {
  try {
    const image = await Jimp.read(buffer);

    // Helper function to decode a specific jimp image
    const decodeJimp = (jimpImg: typeof image) => {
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

    const tryDecodes = (jimpImg: typeof image) => {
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
        const resized = jimpImg.clone().resize(800, Math.round(800 * aspect));
        const res = decodeJimp(resized);
        if (res) return res;
      } catch (e) {}

      // 4. Try resize + contrast
      try {
        const aspect = jimpImg.bitmap.height / jimpImg.bitmap.width;
        const resized = jimpImg.clone().resize(800, Math.round(800 * aspect)).contrast(0.4);
        const res = decodeJimp(resized);
        if (res) return res;
      } catch (e) {}

      return null;
    };

    const tryCropsOnImage = (img: typeof image) => {
      const w = img.bitmap.width;
      const h = img.bitmap.height;

      // Crop options
      const crops = [
        { name: 'full', x: 0, y: 0, w: w, h: h },
        { name: 'bottom_35', x: 0, y: h - Math.floor(h * 0.35), w: w, h: Math.floor(h * 0.35) },
        { name: 'bottom_50', x: 0, y: h - Math.floor(h * 0.50), w: w, h: Math.floor(h * 0.50) },
        { name: 'middle_60', x: 0, y: Math.floor(h * 0.20), w: w, h: Math.floor(h * 0.60) }
      ];

      for (const crop of crops) {
        try {
          const cropped = img.clone().crop({
            x: crop.x,
            y: crop.y,
            w: crop.w,
            h: crop.h
          });
          const res = tryDecodes(cropped);
          if (res) {
            return res;
          }
        } catch (e) {
          // ignore
        }
      }
      return null;
    };

    // Try normal first (0 deg)
    const normalRes = tryCropsOnImage(image);
    if (normalRes) return normalRes;

    // Try 90 deg rotation
    try {
      const rot90 = image.clone().rotate(90);
      const res = tryCropsOnImage(rot90);
      if (res) return res;
    } catch (e) {}

    // Try 270 deg rotation (sometimes phone rotates other way)
    try {
      const rot270 = image.clone().rotate(270);
      const res = tryCropsOnImage(rot270);
      if (res) return res;
    } catch (e) {}

    // Try 180 deg rotation (upside down)
    try {
      const rot180 = image.clone().rotate(180);
      const res = tryCropsOnImage(rot180);
      if (res) return res;
    } catch (e) {}

    return null;
  } catch (err) {
    return null;
  }
}
