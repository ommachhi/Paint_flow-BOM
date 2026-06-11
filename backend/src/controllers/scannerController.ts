// src/controllers/scannerController.ts
import { Request, Response } from 'express';
import os from 'os';
import axios from 'axios';
import path from 'path';
import fs from 'fs';
import { generateEmbedding }   from '../utils/embedding';
import { cosineSimilarity, toConfidencePercent } from '../utils/similarity';
import { getCache, loadEmbeddingCache } from '../utils/embeddingCache';
import { ScannerSessionModel } from '../models/ScannerSession';
import { ProductModel } from '../models/Product';
import { scannerLog } from '../utils/logger';
import { decodeBarcodeFromBuffer } from '../utils/barcodeDecoder';

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
}

// Helper to query python FastAPI barcode endpoint
async function getPythonBarcode(imageBuffer: Buffer): Promise<string | null> {
  try {
    const aiUrl = process.env.AI_SERVICE_URL ?? 'http://127.0.0.1:8000';
    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(imageBuffer)]), 'scan.png');
    
    const response = await axios.post(`${aiUrl}/scanner/scan-barcode`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    });
    
    if (response.data?.success && response.data?.barcode) {
      return response.data.barcode;
    }
  } catch (err: any) {
    scannerLog('ERROR', '[getPythonBarcode] failed or timed out', { error: err.message });
  }
  return null;
}

function getLocalIpAddress(): string {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const TOP_N = 3;

interface OCRResult {
  brand: string;
  productName?: string;
  rawText: string;
  size?: string;
  paintType?: string;
  color?: string;
  finishType?: string;
}

// Helper to query local python FastAPI OCR endpoint or AI
async function getOCRResult(imageBuffer: Buffer, catalogNames: string[] = []): Promise<OCRResult> {
  const geminiKey = process.env.GEMINI_API_KEY;
  let ocrResult: any = null;

  if (geminiKey) {
    try {
      const base64Image = imageBuffer.toString('base64');
      const prompt = `Analyze this product image for a hardware/paint store catalog.
Available products in catalog: ${catalogNames.slice(0, 100).join(', ')}.
Return ONLY valid JSON with no markdown:
{
  "brand": "string",
  "productName": "string (MUST exactly match one of the available products if it's a visually recognizable tool/accessory without text, otherwise extract from label)",
  "paintType": "string",
  "size": "string",
  "color": "string",
  "finishType": "string",
  "rawText": "string"
}`;
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType: 'image/jpeg', data: base64Image } }] }],
          generationConfig: { responseMimeType: 'application/json' }
        },
        { timeout: 20000 }
      );
      let textResponse = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (textResponse) {
        textResponse = textResponse.replace(/```json/gi, '').replace(/```/g, '').trim();
        ocrResult = JSON.parse(textResponse);
      }
    } catch (err: any) {
      scannerLog('ERROR', '[getOCRResult] Gemini failed', { error: err.message, response: err.response?.data });
    }
  }

  if (ocrResult) {
    scannerLog('INFO', '[getOCRResult] Gemini Success', ocrResult);
    return {
      brand: ocrResult.brand || '',
      productName: ocrResult.productName || '',
      rawText: ocrResult.rawText || '',
      size: ocrResult.size || '',
      paintType: ocrResult.paintType || '',
      color: ocrResult.color || '',
      finishType: ocrResult.finishType || '',
    };
  }

  try {
    const aiUrl = process.env.AI_SERVICE_URL ?? 'http://127.0.0.1:8000';
    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(imageBuffer)]), 'scan.png');
    
    const response = await axios.post(`${aiUrl}/ocr/extract`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    });
    
    scannerLog('INFO', '[getOCRResult] Local OCR Success', response.data);
    return {
      brand: response.data?.brand || '',
      productName: response.data?.rawText || '',
      rawText: response.data?.rawText || '',
      size: response.data?.size || '',
      paintType: response.data?.paintType || '',
      color: response.data?.color || '',
      finishType: response.data?.finishType || '',
    };
  } catch (err: any) {
    scannerLog('ERROR', '[getOCRResult] OCR request failed or timed out', { error: err.message });
    return { brand: '', rawText: '' };
  }
}

const STOP_WORDS = new Set([
  'paint', 'premium', 'luxury', 'standard', 'heavy', 'duty',
  'multi', 'purpose', 'universal', 'super', 'best', 'quality',
  'the', 'and', 'for', 'with', 'care', 'easy', 'resistant',
  'acrylic', 'finish', 'interior', 'exterior', 'emulsion'
]);

// Helper to compute weighted matches
function scoreProducts(queryEmbedding: number[], ocrResult: OCRResult): any[] {
  const products = getCache();
  const ocrText = (ocrResult.rawText || '').toLowerCase();
  const ocrBrand = (ocrResult.brand || '').toLowerCase();
  const ocrSize = (ocrResult.size || '').toLowerCase().replace(/\s+/g, '');
  const ocrPaintType = (ocrResult.paintType || '').toLowerCase();

  return products
    .filter((p) => true) // Do not filter out products without embeddings
    .map((p) => {
      // 1. Barcode/Code exact match check first
      // Normalize to handle OCR mixups (e.g. reading 0 as O)
      const normalize = (str: string) => str.toLowerCase().replace(/\s+/g, '').replace(/[o]/g, '0');
      
      const pBarcode = normalize(p.barcode || '');
      const pCode = normalize(p.code || '');
      const ocrTextNorm = normalize(ocrText);
      
      let barcodeMatch = false;
      if ((pCode && ocrTextNorm.includes(pCode)) || (pBarcode && ocrTextNorm.includes(pBarcode))) {
        barcodeMatch = true;
      } else {
        // Fallback: OCR often misses zeros or spaces them out. Extract PNT digits.
        const extractPNT = (s: string) => {
          const match = s.match(/pnt0*([1-9]\d*)/);
          return match ? match[1] : null;
        };
        const pCodeDigits = extractPNT(pCode);
        const pBarcodeDigits = extractPNT(pBarcode);
        const ocrMatch = ocrTextNorm.match(/pnt0*([1-9]\d*)/);
        
        if (ocrMatch) {
          const ocrDigits = ocrMatch[1];
          if ((pCodeDigits && ocrDigits === pCodeDigits) || (pBarcodeDigits && ocrDigits === pBarcodeDigits)) {
            barcodeMatch = true;
          }
        }
        
        // Ultra-robust fallback: if PNT is distorted to PMT/RNT, but numbers like 0033 or 00033 are readable
        // Uses RegExp to ensure we don't match 001 inside 0011
        if (!barcodeMatch && pCodeDigits) {
          const strictReg = new RegExp(`0+${pCodeDigits}(?!\\d)`);
          if (strictReg.test(ocrTextNorm)) {
            barcodeMatch = true;
          }
        }
      }

      // 2. Image similarity (scaled to be highly discriminative)
      const sim = cosineSimilarity(queryEmbedding, p.embedding);
      const MIN_SIM = 0.88;
      const MAX_SIM = 0.99;
      const normalizedSim = Math.max(0, Math.min(1, (sim - MIN_SIM) / (MAX_SIM - MIN_SIM)));
      const similarityPercent = Math.round(normalizedSim * 100);
      const imgScore = normalizedSim * 50; // Max 50 points

      // 3. OCR Text Word Matching (Max 35 points)
      let ocrScore = 0;
      const safeName = String(p.name || '').toLowerCase();
      const pKeyWords = safeName
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 1 && !STOP_WORDS.has(w));

      const aiProductName = String(ocrResult.productName || '');
      const ocrNameWords = aiProductName.toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 1 && !STOP_WORDS.has(w));

      if (pKeyWords.length > 0) {
        let matches = 0;
        let aiNameMatches = 0;
        for (const word of pKeyWords) {
          if (ocrText.includes(word)) matches++;
          if (ocrNameWords.includes(word)) aiNameMatches++;
        }
        
        if (aiNameMatches > 0) {
          ocrScore += (aiNameMatches / pKeyWords.length) * 60; // Huge boost for AI identified keywords
        } else {
          ocrScore += (matches / pKeyWords.length) * 35;
        }
      }

      // Exact AI Name phrase match boost (for items with no text like drop cloth)
      if (aiProductName && safeName.trim() !== '') {
        const aiName = aiProductName.toLowerCase();
        if (safeName.includes(aiName) || aiName.includes(safeName)) {
          ocrScore += 40; // Additional boost for phrase match
        }
      }

      // 4. Brand match (Max 10 points)
      let brandScore = 0;
      const pBrand = p.brand ? p.brand.toLowerCase() : '';
      if (ocrBrand && pBrand === ocrBrand) {
        brandScore = 10;
      } else if (pBrand && ocrText.includes(pBrand)) {
        brandScore = 10;
      }

      // 5. Additional attribute matches (Max 5 points total)
      let attributeScore = 0;
      if (ocrPaintType && p.paintType && p.paintType.toLowerCase() === ocrPaintType) {
        attributeScore += 2.5;
      }
      if (ocrSize && p.size) {
        const pSizeClean = p.size.toLowerCase().replace(/\s+/g, '');
        if (pSizeClean === ocrSize) {
          attributeScore += 2.5;
        }
      }

      let textScore = ocrScore + brandScore + attributeScore;
      let confidence = 0;

      if (!p.embedding || p.embedding.length === 0) {
        // Scale text score to 100 if no image embedding exists
        confidence = Math.round(textScore * 2);
      } else {
        confidence = Math.round(imgScore + textScore);
      }

      // If barcode matches exactly, force 100% confidence
      if (barcodeMatch) {
        confidence = 100;
      }

      return {
        productId:  p.productId,
        name:       p.name,
        code:       p.code,
        brand:      p.brand,
        price:      p.price,
        image:      p.imageUrl || p.image,
        size:       p.size,
        color:      p.color,
        confidence: Math.max(0, Math.min(100, confidence)),
        similarity: similarityPercent,
        exactBarcodeMatch: barcodeMatch
      };
    })
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, TOP_N);
}

// POST /api/scanner/scan
export const scanBarcode = async (req: Request, res: Response): Promise<void> => {
  try {
    const barcode = req.body.barcode?.trim().toUpperCase();
    if (!barcode) {
      res.status(400).json({ success: false, message: 'Barcode is required' });
      return;
    }

    const safeBarcode = escapeRegExp(barcode);
    const exactMatch = await ProductModel.findOne({
      $or: [
        { code: { $regex: new RegExp(`^${safeBarcode}$`, 'i') } },
        { barcode: { $regex: new RegExp(`^${safeBarcode}$`, 'i') } }
      ]
    });

    if (exactMatch) {
      return res.json({
        success: true,
        matchType: 'exact',
        confidence: 100,
        product: exactMatch,
        requiresVerification: false
      });
    }

    // Fallback: vector/text similarity search
    // We just do text scoring based on the raw barcode string as if it's OCR text
    const queryEmbedding: number[] = new Array(1280).fill(0); // Dummy embedding
    const ocrResult = {
      brand: '',
      productName: '',
      rawText: barcode,
      size: '',
      paintType: '',
      color: '',
      finishType: '',
    };

    const scored = scoreProducts(queryEmbedding, ocrResult);
    
    // Map scored to actual DB products for frontend
    const products = [];
    for (const match of scored) {
      const p = await ProductModel.findById(match.productId);
      if (p) products.push(p);
    }

    return res.json({
      success: true,
      matchType: 'similar',
      confidence: scored[0]?.confidence || 0,
      products: products.slice(0, 3), // Return top 3
      requiresVerification: true
    });
  } catch (err: any) {
    console.error('[scanBarcode]', err);
    res.status(500).json({ success: false, message: 'Server error during scan' });
  }
};

// POST /api/scanner/recognize
export const recognizeProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { image } = req.body as { image?: string };

    if (!image || typeof image !== 'string') {
      res.status(400).json({ success: false, message: 'Request body must contain { image: "<base64 string>" }' });
      return;
    }

    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');

    let buffer: Buffer;
    try {
      buffer = Buffer.from(base64Data, 'base64');
      if (buffer.length < 100) throw new Error('Buffer too small — invalid base64 image');
    } catch (err: any) {
      res.status(400).json({ success: false, message: `Invalid base64 image: ${err.message}` });
      return;
    }

    // Try to decode barcode natively via JS FIRST
    let decodedBarcode = await decodeBarcodeFromBuffer(buffer);
    if (!decodedBarcode) {
      decodedBarcode = await getPythonBarcode(buffer) || null;
    }

    if (decodedBarcode) {
      scannerLog('INFO', '[recognizeProduct] Barcode Decoded', { decodedBarcode });
      
      const cleanBarcode = decodedBarcode.trim().replace(/\s+/g, '').replace(/[oO]/g, '0');
      const exactProduct = await ProductModel.findOne({
        $or: [
          { code: { $regex: new RegExp(`^${cleanBarcode}$`, 'i') } },
          { barcode: { $regex: new RegExp(`^${cleanBarcode}$`, 'i') } }
        ]
      });

      if (exactProduct) {
        const match = {
          productId:  exactProduct._id,
          name:       exactProduct.name,
          code:       exactProduct.code || exactProduct.barcode,
          brand:      exactProduct.brand,
          price:      exactProduct.price,
          image:      exactProduct.imageUrl || exactProduct.image,
          size:       exactProduct.size,
          color:      exactProduct.color,
          confidence: 100,
          similarity: 100,
          exactBarcodeMatch: true
        };
        return res.status(200).json({ success: true, matches: [match] });
      }
    }

    let queryEmbedding: number[];
    try {
      queryEmbedding = await generateEmbedding(buffer);
    } catch (err: any) {
      const reason = err.message.includes('EMBEDDING_FAILED')
        ? 'Image processing failed. Please try capturing a clearer photo.'
        : 'AI recognition service is unavailable. Please try again in a moment.';
      res.status(503).json({ success: false, message: reason });
      return;
    }

    const productsCache = getCache();
    const catalogNames = productsCache.map(p => p.name).filter(Boolean) as string[];
    const ocrResult = await getOCRResult(buffer, catalogNames);
    const scored = scoreProducts(queryEmbedding, ocrResult);

    res.status(200).json({ success: true, matches: scored });
  } catch (err: any) {
    console.error('[recognizeProduct]', err);
    res.status(500).json({ success: false, message: 'Unexpected error. Please try again.' });
  }
};

// POST /api/scanner/session
export const createSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const sessionId = Math.random().toString(36).substring(2, 15);
    const localIp = getLocalIpAddress();

    const session = new ScannerSessionModel({
      sessionId,
      status: 'pending',
      ocrResult: null,
      matchResult: null,
    });
    await session.save();

    res.json({
      success: true,
      data: {
        sessionId,
        localIp,
      }
    });
  } catch (err: any) {
    console.error('[createSession]', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/scanner/:sessionId
export const getSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const session = await ScannerSessionModel.findOne({ sessionId });
    if (!session) {
      res.status(404).json({ success: false, message: 'Session not found' });
      return;
    }
    res.json({ success: true, data: session });
  } catch (err: any) {
    console.error('[getSession]', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/scanner/:sessionId/upload
export const uploadSessionImage = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    if (!req.file) {
      res.status(400).json({ success: false, message: 'No image file uploaded' });
      return;
    }

    const session = await ScannerSessionModel.findOne({ sessionId });
    if (!session) {
      res.status(404).json({ success: false, message: 'Session not found' });
      return;
    }

    session.status = 'processing';
    await session.save();

    const buffer = req.file.buffer;

    // Try to decode barcode natively via JS FIRST
    let decodedBarcode = await decodeBarcodeFromBuffer(buffer);
    if (!decodedBarcode) {
      decodedBarcode = await getPythonBarcode(buffer) || null;
    }

    if (decodedBarcode) {
      scannerLog('INFO', '[uploadSessionImage] Barcode Decoded', { decodedBarcode, sessionId });
      const cleanBarcode = decodedBarcode.trim().replace(/\s+/g, '').replace(/[oO]/g, '0');
      const safeBarcode = escapeRegExp(cleanBarcode);
      const exactProduct = await ProductModel.findOne({
        $or: [
          { code: { $regex: new RegExp(`^${safeBarcode}$`, 'i') } },
          { barcode: { $regex: new RegExp(`^${safeBarcode}$`, 'i') } }
        ]
      });

      if (exactProduct) {
        const start = Date.now();
        const match = {
          productId:  exactProduct._id.toString(),
          name:       exactProduct.name,
          code:       exactProduct.code || exactProduct.barcode,
          brand:      exactProduct.brand,
          price:      exactProduct.price,
          image:      exactProduct.imageUrl || exactProduct.image,
          size:       exactProduct.size,
          color:      exactProduct.color,
          confidence: 100,
          similarity: 100,
          exactBarcodeMatch: true
        };

        session.status = 'completed';
        session.ocrResult = {
          productName: exactProduct.name,
          brand: exactProduct.brand,
          size: exactProduct.size,
          color: exactProduct.color,
        };
        session.matchResult = {
          matched: true,
          confidence: 100,
          topMatches: [match]
        };

        await session.save();
        scannerLog('INFO', 'Mongo Product Found', {
           productName: exactProduct.name,
           barcode: decodedBarcode,
           timeTaken: Date.now() - start
        });

        return res.status(200).json({
          success: true,
          data: session
        });
      }
    }

    let queryEmbedding: number[];
    try {
      queryEmbedding = await generateEmbedding(buffer);
    } catch (err: any) {
      scannerLog('ERROR', '[uploadSessionImage] generateEmbedding error', { error: err.message, sessionId });
      session.status = 'failed';
      await session.save();
      res.status(503).json({ success: false, error: err.message || 'AI processing failed' });
      return;
    }

    const productsCache = getCache();
    const catalogNames = productsCache.map(p => p.name).filter(Boolean) as string[];
    const ocrResult = await getOCRResult(buffer, catalogNames);
    const scored = scoreProducts(queryEmbedding, ocrResult);

    const topMatch = scored.length > 0 ? scored[0] : null;
    const hasMatch = topMatch ? topMatch.confidence >= 90 : false;

    session.status = 'completed';
    session.ocrResult = {
      productName: topMatch ? topMatch.name : 'Unknown Paint',
      brand: topMatch ? topMatch.brand : 'Other',
      size: topMatch ? topMatch.size : 'Other',
      color: topMatch ? topMatch.color : 'N/A',
    };
    session.matchResult = {
      matched: hasMatch,
      confidence: topMatch ? topMatch.confidence : 0,
      topMatches: scored,
    };

    await session.save();

    scannerLog('INFO', '[uploadSessionImage] Completed', { sessionId, matched: hasMatch, confidence: session.matchResult.confidence });

    res.status(200).json({
      success: true,
      data: session
    });
  } catch (err: any) {
    scannerLog('ERROR', '[uploadSessionImage] Unhandled exception', { error: err.message, stack: err.stack });
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/scanner/:sessionId/reset
export const resetSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const session = await ScannerSessionModel.findOne({ sessionId });
    if (!session) {
      res.status(404).json({ success: false, message: 'Session not found' });
      return;
    }
    session.status = 'pending';
    session.ocrResult = null;
    session.matchResult = null;
    await session.save();

    res.status(200).json({
      success: true,
      data: session
    });
  } catch (err: any) {
    console.error('[resetSession]', err);
    res.status(500).json({ success: false, message: err.message });
  }
};
