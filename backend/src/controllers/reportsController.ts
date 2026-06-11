import type { Request, Response } from 'express';
import { ProductModel } from '../models/Product';
import { BillModel } from '../models/Bill';

function handleError(res: Response, error: unknown, status = 500) {
  return res.status(status).json({ success: false, error: (error as Error).message ?? 'Server error' });
}

export async function dailyReport(_req: Request, res: Response) {
  try {
    const bills = await BillModel.find({});
    const map = new Map<string, number>();
    bills.forEach((bill) => {
      const day = bill.createdAt ? new Date(bill.createdAt).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
      map.set(day, (map.get(day) ?? 0) + bill.grandTotal);
    });
    const data = Array.from(map.entries())
      .map(([day, revenue]) => ({ day, revenue }))
      .sort((a, b) => a.day.localeCompare(b.day));
    return res.json(data);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function monthlyReport(_req: Request, res: Response) {
  try {
    const bills = await BillModel.find({});
    const map = new Map<string, number>();
    bills.forEach((bill) => {
      const month = bill.createdAt ? new Date(bill.createdAt).toISOString().slice(0, 7) : new Date().toISOString().slice(0, 7);
      map.set(month, (map.get(month) ?? 0) + bill.grandTotal);
    });
    const data = Array.from(map.entries())
      .map(([month, revenue]) => ({ month, revenue }))
      .sort((a, b) => a.month.localeCompare(b.month));
    return res.json(data);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function revenueReport(_req: Request, res: Response) {
  try {
    const bills = await BillModel.find({});
    const revenue = bills.reduce((sum, bill) => sum + bill.grandTotal, 0);
    const averageBill = bills.length ? revenue / bills.length : 0;
    return res.json({ revenue, averageBill, bills: bills.length });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function productsReport(_req: Request, res: Response) {
  try {
    const products = await ProductModel.find({});
    const data = products.map((product) => ({
      name: product.name,
      stock: product.stock,
      value: product.price * product.stock
    }));
    return res.json(data);
  } catch (error) {
    return handleError(res, error);
  }
}
