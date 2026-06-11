import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { InventoryModel } from '../models/Inventory';
import { ProductModel } from '../models/Product';
import { checkReplicaSet } from '../utils/db';

function handleError(res: Response, error: unknown, status = 500) {
  return res.status(status).json({ success: false, error: (error as Error).message ?? 'Server error' });
}

export async function getAllLogs(_req: Request, res: Response) {
  try {
    const logs = await InventoryModel.find().populate('productId', 'name brand').sort({ createdAt: -1 }).limit(100);
    return res.json({ success: true, data: logs, message: 'Inventory logs fetched' });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function stockIn(req: Request, res: Response) {
  const isReplicaSet = await checkReplicaSet();
  const session = isReplicaSet ? await mongoose.startSession() : null;
  try {
    const { productId, quantity, reason } = req.body as { productId: string; quantity: number; reason?: string };
    if (!productId || !quantity || quantity <= 0) {
      if (session) await session.endSession();
      return res.status(400).json({ success: false, error: 'productId and quantity>0 required' });
    }

    if (session) {
      session.startTransaction();
    }

    const product = session 
      ? await ProductModel.findById(productId).session(session)
      : await ProductModel.findById(productId);

    if (!product) {
      if (session) {
        await session.abortTransaction();
        await session.endSession();
      }
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    const previousStock = product.stock;
    const updated = session
      ? await ProductModel.findByIdAndUpdate(productId, { $inc: { stock: quantity } }, { new: true, session })
      : await ProductModel.findByIdAndUpdate(productId, { $inc: { stock: quantity } }, { new: true });

    const log = new InventoryModel({
      productId,
      productName: product.name,
      transactionType: 'IN',
      quantity,
      previousStock,
      newStock: updated?.stock ?? previousStock + quantity,
      reason: reason ?? 'Stock in',
      referenceId: null,
    });

    if (session) {
      await log.save({ session });
      await session.commitTransaction();
      await session.endSession();
    } else {
      await log.save();
    }

    return res.json({ success: true, data: { product: updated, log }, message: 'Stock updated (IN)' });
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      await session.endSession();
    }
    return handleError(res, error);
  }
}

export async function stockOut(req: Request, res: Response) {
  const isReplicaSet = await checkReplicaSet();
  const session = isReplicaSet ? await mongoose.startSession() : null;
  try {
    const { productId, quantity, reason } = req.body as { productId: string; quantity: number; reason?: string };
    if (!productId || !quantity || quantity <= 0) {
      if (session) await session.endSession();
      return res.status(400).json({ success: false, error: 'productId and quantity>0 required' });
    }

    if (session) {
      session.startTransaction();
    }

    const product = session 
      ? await ProductModel.findById(productId).session(session)
      : await ProductModel.findById(productId);

    if (!product) {
      if (session) {
        await session.abortTransaction();
        await session.endSession();
      }
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    if (product.stock < quantity) {
      if (session) {
        await session.abortTransaction();
        await session.endSession();
      }
      return res.status(400).json({ success: false, error: 'Insufficient stock available' });
    }

    const previousStock = product.stock;
    const updated = session
      ? await ProductModel.findByIdAndUpdate(productId, { $inc: { stock: -quantity } }, { new: true, session })
      : await ProductModel.findByIdAndUpdate(productId, { $inc: { stock: -quantity } }, { new: true });

    const log = new InventoryModel({
      productId,
      productName: product.name,
      transactionType: 'OUT',
      quantity,
      previousStock,
      newStock: updated?.stock ?? previousStock - quantity,
      reason: reason ?? 'Stock out',
      referenceId: null,
    });

    if (session) {
      await log.save({ session });
      await session.commitTransaction();
      await session.endSession();
    } else {
      await log.save();
    }

    return res.json({ success: true, data: { product: updated, log }, message: 'Stock updated (OUT)' });
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      await session.endSession();
    }
    return handleError(res, error);
  }
}
