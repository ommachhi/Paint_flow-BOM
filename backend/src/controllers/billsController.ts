import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import { ProductModel } from '../models/Product';
import { BillModel } from '../models/Bill';
import { InventoryModel } from '../models/Inventory';
import { checkReplicaSet } from '../utils/db';
import PDFDocument from 'pdfkit';

function handleError(res: Response, error: unknown, status = 500) {
  return res.status(status).json({ success: false, error: (error as Error).message ?? 'Server error' });
}

export async function listBills(_req: Request, res: Response) {
  try {
    const bills = await BillModel.find().sort({ createdAt: -1 }).limit(50);
    return res.json({ success: true, data: bills, message: 'Bills fetched' });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getBill(req: Request, res: Response) {
  try {
    const bill = await BillModel.findById(req.params.id).populate('items.productId', 'name brand imageUrl');
    if (!bill) return res.status(404).json({ success: false, error: 'Bill not found' });
    return res.json({ success: true, data: bill, message: 'Bill fetched' });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function createBill(req: Request, res: Response) {
  const isReplicaSet = await checkReplicaSet();
  const session = isReplicaSet ? await mongoose.startSession() : null;
  try {
    const { items = [], customerName, customerPhone, paymentMethod, totalDiscount = 0 } = req.body as any;
    if (!Array.isArray(items) || items.length === 0) {
      if (session) await session.endSession();
      return res.status(400).json({ success: false, error: 'Items array is required' });
    }

    if (session) {
      session.startTransaction();
    }

    const enrichedItems = [] as any[];
    let subtotal = 0;
    let totalGST = 0;

    for (const item of items) {
      const { productId, quantity, unitPrice, discount = 0 } = item;
      const product = session 
        ? await ProductModel.findById(productId).session(session)
        : await ProductModel.findById(productId);

      if (!product) {
        if (session) {
          await session.abortTransaction();
          await session.endSession();
        }
        return res.status(404).json({ success: false, error: `Product ${productId} not found` });
      }
      if (product.stock < quantity) {
        if (session) {
          await session.abortTransaction();
          await session.endSession();
        }
        return res.status(400).json({ success: false, error: `Insufficient stock for ${product.name}` });
      }

      const gstAmount = (unitPrice * quantity * product.gst) / 100;
      const lineTotal = unitPrice * quantity + gstAmount - (discount || 0);

      const updatedProduct = session
        ? await ProductModel.findByIdAndUpdate(productId, { $inc: { stock: -quantity } }, { new: true, session })
        : await ProductModel.findByIdAndUpdate(productId, { $inc: { stock: -quantity } }, { new: true });

      const log = new InventoryModel({
        productId,
        productName: product.name,
        transactionType: 'OUT',
        quantity,
        previousStock: product.stock,
        newStock: (updatedProduct?.stock ?? product.stock) as number,
        reason: 'Bill sale',
        referenceId: null,
      });
      
      if (session) {
        await log.save({ session });
      } else {
        await log.save();
      }

      enrichedItems.push({ productId, productName: product.name, brand: product.brand, imageUrl: product.imageUrl || '', quantity, unitPrice, gstPercent: product.gst, gstAmount, discount: discount || 0, lineTotal });
      subtotal += unitPrice * quantity;
      totalGST += gstAmount;
    }

    const grandTotal = subtotal + totalGST - (totalDiscount || 0);

    const bill = new BillModel({ items: enrichedItems, customerName: customerName ?? 'Walk-in Customer', customerPhone: customerPhone ?? '', paymentMethod: paymentMethod ?? 'Cash', subtotal, totalGST, totalDiscount: totalDiscount || 0, grandTotal });
    const saved = session 
      ? await bill.save({ session })
      : await bill.save();

    // update inventory logs with referenceId
    if (session) {
      await InventoryModel.updateMany({ referenceId: null, productId: { $in: enrichedItems.map((i) => i.productId) } }, { $set: { referenceId: saved._id } }, { session });
    } else {
      await InventoryModel.updateMany({ referenceId: null, productId: { $in: enrichedItems.map((i) => i.productId) } }, { $set: { referenceId: saved._id } });
    }

    if (session) {
      await session.commitTransaction();
      await session.endSession();
    }

    return res.status(201).json({ success: true, data: saved, message: 'Bill created' });
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      await session.endSession();
    }
    return handleError(res, error);
  }
}

export async function billPdf(req: Request, res: Response) {
  try {
    const bill = await BillModel.findById(req.params.id);
    if (!bill) return res.status(404).json({ success: false, error: 'Bill not found' });

    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${bill.billNumber}.pdf"`);
    doc.pipe(res);

    const shopName = process.env.SHOP_NAME || 'PaintFlow AI Smart Paint Solutions';
    const gstin = process.env.GSTIN || '29AABCU9603R1ZV';

    const formatINR = (n: number) => {
      // PDFKit default fonts don't support the ₹ unicode symbol, so we use 'Rs.'
      return 'Rs. ' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);
    };

    // "ORIGINAL INVOICE" header/watermark
    doc.fontSize(8).fillColor('#6B7280').text('ORIGINAL TAX INVOICE', { align: 'right' });
    doc.moveDown(0.5);

    // Company Header
    doc.fontSize(20).fillColor('#1E0A5C').text(shopName, { align: 'left' });
    doc.fontSize(10).fillColor('#4B5563').text(`GSTIN: ${gstin}`, { align: 'left' });
    doc.text('Smart Paint Shop Billing & Inventory System', { align: 'left' });
    doc.moveDown();

    // Line separator
    doc.strokeColor('#E5E7EB').lineWidth(1).moveTo(40, 110).lineTo(555, 110).stroke();

    // Invoice Meta / Customer Details
    doc.fontSize(11).fillColor('#1F2937');
    doc.text(`Invoice No: ${bill.billNumber}`, 40, 125);
    doc.text(`Date: ${new Date(bill.createdAt).toLocaleDateString('en-IN')}`, 40, 140);
    doc.text(`Payment: ${bill.paymentMethod}`, 40, 155);

    doc.text(`Bill To: ${bill.customerName}`, 300, 125);
    doc.text(`Phone: ${bill.customerPhone || 'N/A'}`, 300, 140);

    // Line separator
    doc.strokeColor('#E5E7EB').moveTo(40, 180).lineTo(555, 180).stroke();

    // Table Headers
    const tableTop = 200;
    doc.fontSize(10).fillColor('#1E0A5C');
    doc.text('#', 40, tableTop, { width: 15 });
    doc.text('Image', 60, tableTop, { width: 40 });
    doc.text('Product Description', 110, tableTop, { width: 170 });
    doc.text('Qty', 290, tableTop, { width: 30, align: 'right' });
    doc.text('Rate', 330, tableTop, { width: 50, align: 'right' });
    doc.text('GST%', 390, tableTop, { width: 35, align: 'right' });
    doc.text('GST Amt', 435, tableTop, { width: 55, align: 'right' });
    doc.text('Total', 495, tableTop, { width: 60, align: 'right' });

    // Header underline
    doc.strokeColor('#1E0A5C').lineWidth(1).moveTo(40, 215).lineTo(555, 215).stroke();

    let y = 225;
    bill.items.forEach((item: any, idx: number) => {
      // Check if we need a page break (A4 has ~800pt height, table ends ~700pt)
      if (y > 680) {
        doc.addPage();
        y = 50; // top of new page
      }
      doc.fontSize(9).fillColor('#374151');
      doc.text((idx + 1).toString(), 40, y + 6, { width: 15 });
      
      // Draw thumbnail
      let drawImage = false;
      let imgPath = '';
      if (item.imageUrl) {
        const cleanFilename = item.imageUrl.replace(/^.*?uploads\//, '');
        imgPath = path.join(process.cwd(), 'uploads', cleanFilename);
        if (fs.existsSync(imgPath)) {
          drawImage = true;
        }
      }
      
      if (drawImage) {
        try {
          doc.image(imgPath, 60, y, { fit: [24, 24] });
        } catch (imgErr) {
          console.error('[billPdf] Failed to draw image in PDF:', imgErr);
        }
      } else {
        // Fallback placeholder rectangle
        doc.rect(60, y, 24, 24).strokeColor('#E5E7EB').lineWidth(0.5).stroke();
      }

      doc.text(`${item.productName} (${item.brand})`, 110, y + 6, { width: 170 });
      doc.text(item.quantity.toString(), 290, y + 6, { width: 30, align: 'right' });
      doc.text(formatINR(item.unitPrice), 330, y + 6, { width: 50, align: 'right' });
      doc.text(`${item.gstPercent}%`, 390, y + 6, { width: 35, align: 'right' });
      doc.text(formatINR(item.gstAmount), 435, y + 6, { width: 55, align: 'right' });
      doc.text(formatINR(item.lineTotal), 495, y + 6, { width: 60, align: 'right' });

      // Row line separator
      doc.strokeColor('#F3F4F6').lineWidth(0.5).moveTo(40, y + 28).lineTo(555, y + 28).stroke();
      y += 34;
    });

    // Totals Section
    if (y > 600) {
      doc.addPage();
      y = 50;
    }

    doc.strokeColor('#E5E7EB').lineWidth(1).moveTo(40, y).lineTo(555, y).stroke();
    y += 10;

    const totalsLeft = 350;
    doc.fontSize(10).fillColor('#4B5563');
    
    doc.text('Subtotal:', totalsLeft, y, { width: 100 });
    doc.text(formatINR(bill.subtotal), 470, y, { width: 85, align: 'right' });
    y += 18;

    doc.text('GST Total:', totalsLeft, y, { width: 100 });
    doc.text(formatINR(bill.totalGST), 470, y, { width: 85, align: 'right' });
    y += 18;

    doc.text('Discount:', totalsLeft, y, { width: 100 });
    doc.text(formatINR(bill.totalDiscount), 470, y, { width: 85, align: 'right' });
    y += 18;

    doc.strokeColor('#E5E7EB').moveTo(totalsLeft, y).lineTo(555, y).stroke();
    y += 6;

    doc.fontSize(12).fillColor('#1E0A5C');
    doc.text('Grand Total:', totalsLeft, y, { width: 100, bold: true });
    doc.text(formatINR(bill.grandTotal), 470, y, { width: 85, align: 'right', bold: true });
    
    // Bottom Footer
    doc.fontSize(10).fillColor('#6B7280');
    doc.text('Thank you for your business!', 40, 750, { align: 'center' });
    doc.fontSize(8).text(`GSTIN: ${gstin} | Powered by PaintFlow AI`, 40, 765, { align: 'center' });

    doc.end();
  } catch (error) {
    return handleError(res, error);
  }
}
