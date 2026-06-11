import type { Request, Response } from 'express';
import { ProductModel } from '../models/Product';
import fs from 'node:fs';
import path from 'node:path';
import axios from 'axios';
import { generateEmbedding } from '../utils/embedding';
import { loadEmbeddingCache } from '../utils/embeddingCache';
import { decodeBarcodeFromBuffer } from '../utils/barcodeDecoder';
import { Jimp } from 'jimp';
import bwipjs from 'bwip-js';

function formatError(res: Response, error: unknown, status = 500) {
  return res.status(status).json({ success: false, error: (error as Error).message ?? 'Server error' });
}

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { code, name, price, stock, brand, category, description, gst, lowStockThreshold, color, size, paintType, finishType } = req.body;
    const file = req.file;

    if (!file) {
      res.status(400).json({ success: false, message: 'Product image is required' });
      return;
    }
    let cleanName = name ? String(name).trim() : '';
    if (!cleanName || price === undefined) {
      res.status(400).json({ success: false, message: 'name and price are required' });
      return;
    }

    let finalCode = code ? String(code).trim() : '';
    if (!finalCode) {
      const lastProduct = await ProductModel.findOne({ code: /^PNT\d+$/i }).sort({ _id: -1 });
      if (lastProduct && lastProduct.code) {
        const numMatch = lastProduct.code.match(/\d+/);
        if (numMatch) {
          const nextNum = parseInt(numMatch[0], 10) + 1;
          finalCode = `PNT${nextNum.toString().padStart(6, '0')}`;
        } else {
          finalCode = 'PNT000001';
        }
      } else {
        finalCode = 'PNT000001';
      }
    }

    const finalDescription = description ? String(description).trim() : 'Auto generated';

    const existing = await ProductModel.findOne({ code: finalCode });
    if (existing) {
      res.status(409).json({ success: false, message: 'Product code already exists' });
      return;
    }

    // Generate embedding from the uploaded file buffer or path
    let embedding: number[] = [];
    try {
      const buffer = file.buffer || fs.readFileSync(file.path);
      embedding = await generateEmbedding(buffer);
    } catch (embErr: any) {
      console.error('[createProduct] Embedding failed:', embErr.message);
      // Save product without embedding rather than failing entirely
    }

    let finalFilename = file.filename;
    if (cleanName) {
      const safeNameObj = cleanName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      finalFilename = `${safeNameObj}_${Date.now()}.png`;
    }

    try {
      const barcodeBuffer = await bwipjs.toBuffer({ 
        bcid: 'code128', 
        text: finalCode, 
        scale: 3, 
        height: 10, 
        includetext: true, 
        textxalign: 'center' 
      });
      const barcodeImg = await Jimp.read(barcodeBuffer);
      const baseImg = await Jimp.read(file.path);
      
      const finalImg = new Jimp({ 
        width: Math.max(baseImg.bitmap.width, barcodeImg.bitmap.width + 40), 
        height: baseImg.bitmap.height + barcodeImg.bitmap.height + 20, 
        color: 0xFFFFFFFF 
      });
      
      const baseX = (finalImg.bitmap.width - baseImg.bitmap.width) / 2;
      finalImg.composite(baseImg, baseX, 0);
      
      const bcX = (finalImg.bitmap.width - barcodeImg.bitmap.width) / 2;
      const bcY = baseImg.bitmap.height + 10;
      finalImg.composite(barcodeImg, bcX, bcY);
      
      const buf = await finalImg.getBuffer('image/png');
      const outPath = path.join(file.destination, finalFilename);
      fs.writeFileSync(outPath, buf);
      
      try {
        fs.unlinkSync(file.path);
      } catch (e) {
        console.error('Failed to delete original image', e);
      }
    } catch (bcErr) {
      console.error('Failed to append barcode to image:', bcErr);
      try {
         const outPath = path.join(file.destination, finalFilename);
         fs.renameSync(file.path, outPath);
      } catch (e) {}
    }

    const imagePath = `products/${finalFilename}`;

    const product = await ProductModel.create({
      code:  finalCode,
      name:  cleanName,
      image: imagePath,
      price: Number(price),
      stock: Number(stock ?? 0),
      embedding,
      brand: brand || 'Other',
      category: category || 'Interior',
      description: finalDescription,
      gst: gst !== undefined ? Number(gst) : 18,
      lowStockThreshold: lowStockThreshold !== undefined ? Number(lowStockThreshold) : 10,
      color: color || '',
      size: size || 'Other',
      paintType: paintType || '',
      finishType: finishType || 'Other',
      imageUrl: `/uploads/${imagePath}`,
      barcode: code.trim(),
    });

    // Refresh in-memory cache so new product is immediately scannable
    await loadEmbeddingCache();

    res.status(201).json({ success: true, data: product });
  } catch (err: any) {
    console.error('[createProduct]', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

export async function getAllProducts(req: Request, res: Response) {
  const { search = '', category = '', brand = '', minPrice = '', maxPrice = '', page = '1', limit = '20' } = req.query as Record<string, string>;
  const query: Record<string, any> = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { brand: { $regex: search, $options: 'i' } },
      { barcode: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
    ];
  }
  if (category) query.category = category;
  if (brand) query.brand = brand;
  if (minPrice || maxPrice) query.price = {};
  if (minPrice) query.price.$gte = Number(minPrice);
  if (maxPrice) query.price.$lte = Number(maxPrice);

  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.max(1, Math.min(200, Number(limit) || 20));

  try {
    const total = await ProductModel.countDocuments(query);
    const products = await ProductModel.find(query).skip((currentPage - 1) * pageSize).limit(pageSize).sort({ createdAt: -1 });

    return res.json({
      success: true,
      data: {
        products,
        total,
        page: currentPage,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      message: 'Fetched products',
    });
  } catch (error) {
    return formatError(res, error);
  }
}

export async function getProductById(req: Request, res: Response) {
  try {
    const product = await ProductModel.findById(req.params.id);
    if (product) {
      return res.json({ success: true, data: product, message: 'Product fetched' });
    }
    return res.status(404).json({ success: false, error: 'Product not found' });
  } catch (error) {
    return formatError(res, error);
  }
}

export async function updateProduct(req: Request, res: Response) {
  try {
    if (req.body.price !== undefined) req.body.price = Number(req.body.price);
    if (req.body.gst !== undefined) req.body.gst = Number(req.body.gst);
    if (req.body.stock !== undefined) req.body.stock = Number(req.body.stock);
    if (req.body.lowStockThreshold !== undefined) req.body.lowStockThreshold = Number(req.body.lowStockThreshold);
    if (req.file) {
      req.body.imageUrl = `/uploads/${req.file.filename}`;
    }

    const updated = await ProductModel.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ success: false, error: 'Product not found' });

    // Refresh in-memory cache so updated specs are immediately scannable
    await loadEmbeddingCache();

    return res.json({ success: true, data: updated, message: 'Product updated' });
  } catch (error) {
    return formatError(res, error);
  }
}

export async function deleteProduct(req: Request, res: Response) {
  try {
    const deleted = await ProductModel.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, error: 'Product not found' });

    // Refresh in-memory cache so deleted product is no longer scannable
    await loadEmbeddingCache();

    return res.json({ success: true, data: null, message: 'Product deleted' });
  } catch (error) {
    return formatError(res, error);
  }
}

export async function getLowStockProducts(_req: Request, res: Response) {
  try {
    const products = await ProductModel.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] } }).limit(100);
    return res.json({ success: true, data: products, message: 'Low stock products' });
  } catch (error) {
    return formatError(res, error);
  }
}

export async function recognizeProduct(req: Request, res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No image uploaded' });
    }

    const aiUrl = process.env.AI_SERVICE_URL ?? 'http://127.0.0.1:8000';
    const fileBuffer = fs.readFileSync(req.file.path);
    const formData = new FormData();
    formData.append('file', new Blob([fileBuffer], { type: req.file.mimetype }), req.file.originalname);

    const geminiKey = process.env.GEMINI_API_KEY;
    const anthropicKey = process.env.ANTHROPIC_API_KEY;

    let ocrResult: any = null;

    // 1. Try Google Gemini API if key is present
    if (geminiKey) {
      try {
        console.log('[Recognize] Attempting Google Gemini API for image analysis...');
        const base64Image = fileBuffer.toString('base64');
        const prompt = `Analyze this product image for a hardware/paint store catalog.
Return a raw JSON object with the following fields:
{
  "brand": "string (e.g. 'Asian Paints', 'Berger', 'Nerolac', 'Dulux', or the actual brand of the tool/paint shown)",
  "productName": "string (the exact product name, e.g. 'Royale Shyne', 'Paint Brush', 'Spray Gun', etc.)",
  "category": "string (MUST be one of: 'Interior', 'Exterior', 'Primer', 'Enamel', 'Putty', 'Special Finish', 'Floor Paint', 'Tools', 'Chemical')",
  "paintType": "string (MUST be one of: 'Emulsion', 'Acrylic', 'Primer', 'Enamel', 'Putty', 'Polish', 'Epoxy', 'Cement', 'Tool', 'Chemical')",
  "finishType": "string (MUST be one of: 'Matte', 'Silk', 'Gloss', 'Satin', 'Velvet', 'Metallic', 'N/A')",
  "size": "string (MUST be one of: '1 L', '4 L', '10 L', '20 L', '500 ml', '200 ml', 'Other')",
  "color": "string (e.g. 'White', 'Ivory', 'Brown', or 'N/A' for tools)",
  "description": "string (a short description under 30 words)",
  "price": number (realistic estimated price in INR, e.g. 500),
  "gst": number (MUST be one of: 0, 5, 12, 18, 28),
  "rawText": "string (any visible text from the product label)"
}
Return ONLY valid JSON. No markdown formatting, no explanation.`;

        const response = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
          {
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType: req.file.mimetype,
                      data: base64Image
                    }
                  }
                ]
              }
            ],
            generationConfig: {
              responseMimeType: 'application/json'
            }
          },
          { timeout: 25000 }
        );

        const textResponse = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textResponse) {
          ocrResult = JSON.parse(textResponse.trim());
          console.log('[Recognize] Gemini Analysis Successful:', ocrResult);
        }
      } catch (err: any) {
        console.error('[Recognize] Gemini image analysis failed. Error details:', err.response?.data || err.message);
      }
    }

    // 2. Try Anthropic Claude API if key is present and Gemini wasn't used or failed
    if (!ocrResult && anthropicKey) {
      try {
        console.log('[Recognize] Attempting Anthropic Claude API for image analysis...');
        const base64Image = fileBuffer.toString('base64');
        const response = await axios.post(
          'https://api.anthropic.com/v1/messages',
          {
            model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20240620',
            max_tokens: 1000,
            messages: [
              {
                role: 'user',
                content: [
                  {
                    type: 'image',
                    source: {
                      type: 'base64',
                      media_type: req.file.mimetype,
                      data: base64Image
                    }
                  },
                  {
                    type: 'text',
                    text: `Analyze this product image for a hardware/paint store catalog.
Return a raw JSON object with the following fields:
{
  "brand": "string (e.g. 'Asian Paints', 'Berger', 'Nerolac', 'Dulux', or the actual brand of the tool/paint shown)",
  "productName": "string (the exact product name, e.g. 'Royale Shyne', 'Paint Brush', 'Spray Gun', etc.)",
  "category": "string (MUST be one of: 'Interior', 'Exterior', 'Primer', 'Enamel', 'Putty', 'Special Finish', 'Floor Paint', 'Tools', 'Chemical')",
  "paintType": "string (MUST be one of: 'Emulsion', 'Acrylic', 'Primer', 'Enamel', 'Putty', 'Polish', 'Epoxy', 'Cement', 'Tool', 'Chemical')",
  "finishType": "string (MUST be one of: 'Matte', 'Silk', 'Gloss', 'Satin', 'Velvet', 'Metallic', 'N/A')",
  "size": "string (MUST be one of: '1 L', '4 L', '10 L', '20 L', '500 ml', '200 ml', 'Other')",
  "color": "string (e.g. 'White', 'Ivory', 'Brown', or 'N/A' for tools)",
  "description": "string (a short description under 30 words)",
  "price": number (realistic estimated price in INR, e.g. 500),
  "gst": number (MUST be one of: 0, 5, 12, 18, 28),
  "rawText": "string (any visible text from the product label)"
}
Return ONLY valid JSON. No markdown formatting, no explanation.`
                  }
                ]
              }
            ]
          },
          {
            headers: {
              'x-api-key': anthropicKey,
              'anthropic-version': '2023-06-01',
              'content-type': 'application/json'
            },
            timeout: 25000
          }
        );

        const textResponse = response.data?.content?.[0]?.text;
        if (textResponse) {
          ocrResult = JSON.parse(textResponse.trim());
          console.log('[Recognize] Claude Analysis Successful:', ocrResult);
        }
      } catch (err: any) {
        console.error('[Recognize] Claude image analysis failed. Error details:', err.response?.data || err.message);
      }
    }

    // 3. Fallback to Local AI / Python OCR Service if API keys are not set or failed
    if (!ocrResult) {
      try {
        console.log('[Recognize] Falling back to local OCR service...');
        const ocrResponse = await axios.post(`${aiUrl}/ocr/extract`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 20000,
        });
        const resData = ocrResponse.data;
        ocrResult = {
          brand: resData.brand || '',
          productName: resData.rawText || '',
          paintType: resData.paintType || '',
          size: resData.size || '',
          color: resData.color || '',
          finishType: resData.finishType || '',
          rawText: resData.rawText || '',
          category: '',
          description: '',
          price: '',
          gst: 18
        };
      } catch (err: any) {
        console.error('[Recognize] Local OCR service call failed. Error details:', err.message);
      }
    }

    // 4. Smart Local Rule Parser based on filename and raw text
    const filenameLower = req.file.originalname.toLowerCase();
    const rawTextLower = (ocrResult?.rawText || '').toLowerCase();

    let detectedName = ocrResult?.productName || '';
    let detectedBrand = ocrResult?.brand || '';
    let detectedCategory = ocrResult?.category || '';
    let detectedPaintType = ocrResult?.paintType || '';
    let detectedSize = ocrResult?.size || '';
    let detectedColor = ocrResult?.color || '';
    let detectedFinish = ocrResult?.finishType || '';
    let rawTextVal = ocrResult?.rawText || '';

    // Standardize size format
    if (detectedSize) {
      detectedSize = detectedSize.replace(/(\d+)\s*(l|kg|ml)/i, '$1 $2');
    }

    const isTool = filenameLower.includes('spray') || filenameLower.includes('gun') || filenameLower.includes('brush') || filenameLower.includes('roller') ||
                   rawTextLower.includes('spray') || rawTextLower.includes('gun') || rawTextLower.includes('brush') || rawTextLower.includes('roller');

    if (!detectedName || detectedName.toLowerCase().includes('detected paint') || detectedName.toLowerCase().includes('royale shyne') || isTool) {
      if (filenameLower.includes('spray') || filenameLower.includes('gun') || rawTextLower.includes('spray') || rawTextLower.includes('gun')) {
        detectedName = detectedName && !isTool ? detectedName : 'Spray Gun';
        detectedBrand = detectedBrand || 'Other';
        detectedCategory = 'Tools';
        detectedPaintType = 'Tool';
        detectedSize = 'Other';
        detectedFinish = 'N/A';
        detectedColor = 'N/A';
        rawTextVal = rawTextVal || 'Spray Gun';
      } else if (filenameLower.includes('brush') || rawTextLower.includes('brush')) {
        detectedName = detectedName && !isTool ? detectedName : 'Premium Paint Brush';
        detectedBrand = detectedBrand || 'Other';
        detectedCategory = 'Tools';
        detectedPaintType = 'Tool';
        detectedSize = 'Other';
        detectedFinish = 'N/A';
        detectedColor = 'N/A';
        rawTextVal = rawTextVal || 'Paint Brush';
      } else if (filenameLower.includes('roller') || rawTextLower.includes('roller')) {
        detectedName = detectedName && !isTool ? detectedName : 'Paint Roller';
        detectedBrand = detectedBrand || 'Other';
        detectedCategory = 'Tools';
        detectedPaintType = 'Tool';
        detectedSize = 'Other';
        detectedFinish = 'N/A';
        detectedColor = 'N/A';
        rawTextVal = rawTextVal || 'Paint Roller';
      }
    }

    // Default Fallbacks
    if (!detectedName) detectedName = 'Detected Paint Product';
    if (!detectedBrand) detectedBrand = 'Asian Paints';
    if (!detectedCategory) {
      const lowerName = detectedName.toLowerCase();
      if (lowerName.includes('exterior')) {
        detectedCategory = 'Exterior';
      } else if (lowerName.includes('interior')) {
        detectedCategory = 'Interior';
      } else if (detectedPaintType.toLowerCase().includes('primer') || lowerName.includes('primer')) {
        detectedCategory = 'Primer';
      } else if (detectedPaintType.toLowerCase().includes('tool') || lowerName.includes('gun') || lowerName.includes('brush') || lowerName.includes('roller')) {
        detectedCategory = 'Tools';
      } else {
        detectedCategory = 'Interior';
      }
    }
    if (!detectedPaintType) detectedPaintType = 'Emulsion';
    if (!detectedSize) detectedSize = '10 L';
    if (!detectedColor) detectedColor = 'White';
    if (!detectedFinish) detectedFinish = 'Matte';

    ocrResult = {
      brand: detectedBrand,
      productName: detectedName,
      category: detectedCategory,
      paintType: detectedPaintType,
      size: detectedSize,
      color: detectedColor,
      finishType: detectedFinish,
      rawText: rawTextVal,
    };

    // 5. Query all database products to match catalog
    const products = await ProductModel.find({});

    const hasRealData = (ocrResult.productName && ocrResult.productName !== 'Detected Paint Product') || 
                        (ocrResult.brand && ocrResult.brand !== 'Asian Paints') ||
                        (ocrResult.rawText && ocrResult.rawText.trim().length > 0);

    const matchScored = products.map((p) => {
      let score = 0;
      if (hasRealData) {
        const brandMatch = p.brand.toLowerCase() === (ocrResult.brand || '').toLowerCase();
        const paintTypeMatch = p.paintType.toLowerCase() === (ocrResult.paintType || '').toLowerCase();
        const sizeMatch = p.size.toLowerCase().replace(/\s+/g, '') === (ocrResult.size || '').toLowerCase().replace(/\s+/g, '');
        const colorMatch = p.color.toLowerCase() === (ocrResult.color || '').toLowerCase();
        
        const pNameLower = p.name.toLowerCase();
        const ocrNameLower = (ocrResult.productName || '').toLowerCase();
        const ocrRawLower = (ocrResult.rawText || '').toLowerCase();
        
        let nameScore = 0;
        if (ocrNameLower && pNameLower.includes(ocrNameLower)) nameScore = 30;
        if (ocrNameLower && ocrNameLower.includes(pNameLower)) nameScore = 35;
        if (ocrNameLower && pNameLower === ocrNameLower) nameScore = 50;
        if (!nameScore && ocrRawLower.includes(pNameLower)) nameScore = 25;

        if (brandMatch) score += 30;
        score += nameScore;
        if (paintTypeMatch) score += 15;
        if (sizeMatch) score += 15;
        if (colorMatch) score += 10;
      }

      return {
        productId: p._id.toString(),
        name: p.name,
        brand: p.brand,
        score: Math.min(100, score),
        imageUrl: p.imageUrl,
        product: p,
      };
    });

    const topMatches = matchScored
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    const confidence = topMatches.length > 0 ? topMatches[0].score : 0;

    return res.json({
      success: true,
      confidence,
      topMatches,
    });
  } catch (error) {
    return formatError(res, error);
  }
}

export async function analyzeProduct(req: Request, res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No image uploaded' });
    }

    const aiUrl = process.env.AI_SERVICE_URL ?? 'http://127.0.0.1:8000';
    const fileBuffer = fs.readFileSync(req.file.path);
    const formData = new FormData();
    formData.append('file', new Blob([fileBuffer], { type: req.file.mimetype }), req.file.originalname);

    const geminiKey = process.env.GEMINI_API_KEY;
    const anthropicKey = process.env.ANTHROPIC_API_KEY;

    let ocrResult: any = null;

    // 0. Try to decode barcode natively via JS first
    try {
      const decodedBarcode = await decodeBarcodeFromBuffer(fileBuffer);
      if (decodedBarcode) {
        console.log('[analyzeProduct] JS Barcode Decoded:', decodedBarcode);
        const existingProduct = await ProductModel.findOne({
          $or: [{ code: decodedBarcode }, { barcode: decodedBarcode }]
        });
        
        if (existingProduct) {
          return res.status(200).json({
            success: true,
            productName: existingProduct.name,
            brand: existingProduct.brand,
            category: existingProduct.category,
            paintType: existingProduct.paintType,
            finishType: existingProduct.finishType,
            size: existingProduct.size,
            color: existingProduct.color,
            description: existingProduct.description,
            price: existingProduct.price,
            gst: existingProduct.gst || 18,
            rawText: decodedBarcode,
          });
        }
        
        ocrResult = { rawText: decodedBarcode };
      }
    } catch (bcErr) {
      console.error('[analyzeProduct] Barcode decode error', bcErr);
    }

    // 1. Try Google Gemini API if key is present
    if (geminiKey) {
      try {
        console.log('Attempting Google Gemini API for image analysis...');
        const base64Image = fileBuffer.toString('base64');
        const prompt = `Analyze this product image for a hardware/paint store catalog.
Return a raw JSON object with the following fields:
{
  "brand": "string (e.g. 'Asian Paints', 'Berger', 'Nerolac', 'Dulux', or the actual brand of the tool/paint shown)",
  "productName": "string (the exact product name, e.g. 'Royale Shyne', 'Paint Brush', 'Spray Gun', etc.)",
  "category": "string (MUST be one of: 'Interior', 'Exterior', 'Primer', 'Enamel', 'Putty', 'Special Finish', 'Floor Paint', 'Tools', 'Chemical')",
  "paintType": "string (MUST be one of: 'Emulsion', 'Acrylic', 'Primer', 'Enamel', 'Putty', 'Polish', 'Epoxy', 'Cement', 'Tool', 'Chemical')",
  "finishType": "string (MUST be one of: 'Matte', 'Silk', 'Gloss', 'Satin', 'Velvet', 'Metallic', 'N/A')",
  "size": "string (MUST be one of: '1 L', '4 L', '10 L', '20 L', '500 ml', '200 ml', 'Other')",
  "color": "string (e.g. 'White', 'Ivory', 'Brown', or 'N/A' for tools)",
  "description": "string (a short description under 30 words)",
  "price": number (realistic estimated price in INR, e.g. 500),
  "gst": number (MUST be one of: 0, 5, 12, 18, 28),
  "rawText": "string (any visible text from the product label)"
}
Return ONLY valid JSON. No markdown formatting, no explanation.`;

        const response = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
          {
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType: req.file.mimetype,
                      data: base64Image
                    }
                  }
                ]
              }
            ],
            generationConfig: {
              responseMimeType: 'application/json'
            }
          },
          { timeout: 25000 }
        );

        const textResponse = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textResponse) {
          ocrResult = JSON.parse(textResponse.trim());
          console.log('Gemini Analysis Successful:', ocrResult);
        }
      } catch (err: any) {
        console.error('Gemini image analysis failed. Error details:', err.response?.data || err.message);
      }
    }

    // 2. Try Anthropic Claude API if key is present and Gemini wasn't used or failed
    if (!ocrResult && anthropicKey) {
      try {
        console.log('Attempting Anthropic Claude API for image analysis...');
        const base64Image = fileBuffer.toString('base64');
        const response = await axios.post(
          'https://api.anthropic.com/v1/messages',
          {
            model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20240620',
            max_tokens: 1000,
            messages: [
              {
                role: 'user',
                content: [
                  {
                    type: 'image',
                    source: {
                      type: 'base64',
                      media_type: req.file.mimetype,
                      data: base64Image
                    }
                  },
                  {
                    type: 'text',
                    text: `Analyze this product image for a hardware/paint store catalog.
Return a raw JSON object with the following fields:
{
  "brand": "string (e.g. 'Asian Paints', 'Berger', 'Nerolac', 'Dulux', or the actual brand of the tool/paint shown)",
  "productName": "string (the exact product name, e.g. 'Royale Shyne', 'Paint Brush', 'Spray Gun', etc.)",
  "category": "string (MUST be one of: 'Interior', 'Exterior', 'Primer', 'Enamel', 'Putty', 'Special Finish', 'Floor Paint', 'Tools', 'Chemical')",
  "paintType": "string (MUST be one of: 'Emulsion', 'Acrylic', 'Primer', 'Enamel', 'Putty', 'Polish', 'Epoxy', 'Cement', 'Tool', 'Chemical')",
  "finishType": "string (MUST be one of: 'Matte', 'Silk', 'Gloss', 'Satin', 'Velvet', 'Metallic', 'N/A')",
  "size": "string (MUST be one of: '1 L', '4 L', '10 L', '20 L', '500 ml', '200 ml', 'Other')",
  "color": "string (e.g. 'White', 'Ivory', 'Brown', or 'N/A' for tools)",
  "description": "string (a short description under 30 words)",
  "price": number (realistic estimated price in INR, e.g. 500),
  "gst": number (MUST be one of: 0, 5, 12, 18, 28),
  "rawText": "string (any visible text from the product label)"
}
Return ONLY valid JSON. No markdown formatting, no explanation.`
                  }
                ]
              }
            ]
          },
          {
            headers: {
              'x-api-key': anthropicKey,
              'anthropic-version': '2023-06-01',
              'content-type': 'application/json'
            },
            timeout: 25000
          }
        );

        const textResponse = response.data?.content?.[0]?.text;
        if (textResponse) {
          ocrResult = JSON.parse(textResponse.trim());
          console.log('Claude Analysis Successful:', ocrResult);
        }
      } catch (err: any) {
        console.error('Claude image analysis failed. Error details:', err.response?.data || err.message);
      }
    }

    // 3. Fallback to Local AI / Python OCR Service if API keys are not set or failed
    if (!ocrResult) {
      try {
        console.log('Falling back to local OCR service...');
        const ocrResponse = await axios.post(`${aiUrl}/ocr/extract`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 20000,
        });
        const resData = ocrResponse.data;
        ocrResult = {
          brand: resData.brand || '',
          productName: resData.rawText || '',
          paintType: resData.paintType || '',
          size: resData.size || '',
          color: resData.color || '',
          finishType: resData.finishType || '',
          rawText: resData.rawText || '',
          category: '',
          description: '',
          price: '',
          gst: 18
        };
      } catch (err: any) {
        console.error('Local OCR service call failed. Error details:', err.message);
      }
    }

    // 4. Smart Local Rule Parser based on filename and raw text
    const filenameLower = req.file.originalname.toLowerCase();
    const rawTextLower = (ocrResult?.rawText || '').toLowerCase();

    let detectedName = ocrResult?.productName || '';
    let detectedBrand = ocrResult?.brand || '';
    let detectedCategory = ocrResult?.category || '';
    let detectedPaintType = ocrResult?.paintType || '';
    let detectedSize = ocrResult?.size || '';
    let detectedColor = ocrResult?.color || '';
    let detectedFinish = ocrResult?.finishType || '';
    let detectedDescription = ocrResult?.description || '';
    let detectedPrice = ocrResult?.price || '';
    let detectedGst = ocrResult?.gst || 18;
    let rawTextVal = ocrResult?.rawText || '';

    // Standardize size format (e.g. "10L" to "10 L")
    if (detectedSize) {
      detectedSize = detectedSize.replace(/(\d+)\s*(l|kg|ml)/i, '$1 $2');
    }

    // If local OCR failed or returned blank name, try checking keywords in filename/rawText
    const isTool = filenameLower.includes('spray') || filenameLower.includes('gun') || filenameLower.includes('brush') || filenameLower.includes('roller') ||
                   rawTextLower.includes('spray') || rawTextLower.includes('gun') || rawTextLower.includes('brush') || rawTextLower.includes('roller');

    if (!detectedName || detectedName.toLowerCase().includes('detected paint') || detectedName.toLowerCase().includes('royale shyne') || isTool) {
      if (filenameLower.includes('spray') || filenameLower.includes('gun') || rawTextLower.includes('spray') || rawTextLower.includes('gun')) {
        detectedName = detectedName && !isTool ? detectedName : 'Spray Gun';
        detectedBrand = detectedBrand || 'Other';
        detectedCategory = 'Tools';
        detectedPaintType = 'Tool';
        detectedSize = 'Other';
        detectedFinish = 'N/A';
        detectedColor = 'N/A';
        detectedDescription = 'High-pressure air spray gun for smooth paint application.';
        detectedPrice = 1200;
        detectedGst = 18;
        rawTextVal = rawTextVal || 'Spray Gun';
      } else if (filenameLower.includes('brush') || rawTextLower.includes('brush')) {
        detectedName = detectedName && !isTool ? detectedName : 'Premium Paint Brush';
        detectedBrand = detectedBrand || 'Other';
        detectedCategory = 'Tools';
        detectedPaintType = 'Tool';
        detectedSize = 'Other';
        detectedFinish = 'N/A';
        detectedColor = 'N/A';
        detectedDescription = 'High quality bristle brush for interior/exterior painting.';
        detectedPrice = 150;
        detectedGst = 18;
        rawTextVal = rawTextVal || 'Paint Brush';
      } else if (filenameLower.includes('roller') || rawTextLower.includes('roller')) {
        detectedName = detectedName && !isTool ? detectedName : 'Paint Roller';
        detectedBrand = detectedBrand || 'Other';
        detectedCategory = 'Tools';
        detectedPaintType = 'Tool';
        detectedSize = 'Other';
        detectedFinish = 'N/A';
        detectedColor = 'N/A';
        detectedDescription = 'Smooth paint roller with durable cover for large wall surfaces.';
        detectedPrice = 250;
        detectedGst = 18;
        rawTextVal = rawTextVal || 'Paint Roller';
      }
    }

    // Default Fallbacks for unhandled cases
    if (!detectedName) detectedName = 'Detected Paint Product';
    if (!detectedBrand) detectedBrand = 'Asian Paints';
    if (!detectedCategory) {
      const lowerName = detectedName.toLowerCase();
      if (lowerName.includes('exterior')) {
        detectedCategory = 'Exterior';
      } else if (lowerName.includes('interior')) {
        detectedCategory = 'Interior';
      } else if (detectedPaintType.toLowerCase().includes('primer') || lowerName.includes('primer')) {
        detectedCategory = 'Primer';
      } else if (detectedPaintType.toLowerCase().includes('tool') || lowerName.includes('gun') || lowerName.includes('brush') || lowerName.includes('roller')) {
        detectedCategory = 'Tools';
      } else {
        detectedCategory = 'Interior';
      }
    }
    if (!detectedPaintType) detectedPaintType = 'Emulsion';
    if (!detectedSize) detectedSize = '10 L';
    if (!detectedColor) detectedColor = 'White';
    if (!detectedFinish) detectedFinish = 'Matte';

    return res.json({
      success: true,
      productName: detectedName,
      brand: detectedBrand,
      category: detectedCategory,
      paintType: detectedPaintType,
      size: detectedSize,
      color: detectedColor,
      finishType: detectedFinish,
      description: detectedDescription,
      price: detectedPrice,
      gst: detectedGst,
      rawText: rawTextVal,
    });
  } catch (error) {
    return formatError(res, error);
  }
}

export async function checkDuplicate(req: Request, res: Response) {
  try {
    const { name, brand } = req.query as { name: string; brand: string };
    if (!name) return res.status(400).json({ success: false, error: 'name required' });
    const existing = await ProductModel.find({
      name: { $regex: name.trim(), $options: 'i' },
      ...(brand ? { brand: { $regex: brand.trim(), $options: 'i' } } : {}),
    }).limit(5);
    return res.json({ success: true, data: { duplicates: existing, hasDuplicates: existing.length > 0 } });
  } catch (error) {
    return formatError(res, error);
  }
}
