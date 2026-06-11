import type { Request, Response } from 'express';
import { BillModel } from '../models/Bill';
import { ProductModel } from '../models/Product';

function sendAnalytics(res: Response, data: any, message: string) {
  return res.json({ success: true, data, message });
}

export async function getAnalytics(_req: Request, res: Response) {
  try {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalProducts,
      inventoryValueRes,
      todaySalesRes,
      monthlyRevenueRes,
      lowStockProducts,
      recentBills,
      salesByDay,
      topProductsData,
      categoryBreakdown,
      recentProducts,
    ] = await Promise.all([
      ProductModel.countDocuments(),
      ProductModel.aggregate([{ $group: { _id: null, total: { $sum: { $multiply: ['$stock', '$price'] } } } }]),
      BillModel.aggregate([{ $match: { createdAt: { $gte: startOfToday } } }, { $group: { _id: null, total: { $sum: '$grandTotal' } } }]),
      BillModel.aggregate([{ $match: { createdAt: { $gte: startOfMonth } } }, { $group: { _id: null, total: { $sum: '$grandTotal' } } }]),
      ProductModel.find({ $expr: { $lt: ['$stock', '$lowStockThreshold'] } }).limit(10),
      BillModel.find().sort({ createdAt: -1 }).limit(10),
      BillModel.aggregate([
        { $match: { createdAt: { $gte: last7Days } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, totalSales: { $sum: '$grandTotal' }, totalOrders: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      BillModel.aggregate([
        { $match: { createdAt: { $gte: startOfMonth } } },
        { $unwind: '$items' },
        { $group: { _id: '$items.productId', name: { $first: '$items.productName' }, totalSold: { $sum: '$items.quantity' }, revenue: { $sum: '$items.lineTotal' } } },
        { $sort: { totalSold: -1 } },
        { $limit: 5 },
      ]),
      ProductModel.aggregate([{ $group: { _id: '$category', count: { $sum: 1 }, value: { $sum: { $multiply: ['$stock', '$price'] } } } }]),
      ProductModel.find().sort({ createdAt: -1 }).limit(5),
    ]);

    const payload = {
      totalProducts,
      inventoryValue: inventoryValueRes?.[0]?.total ?? 0,
      todaySales: todaySalesRes?.[0]?.total ?? 0,
      monthlyRevenue: monthlyRevenueRes?.[0]?.total ?? 0,
      lowStockProducts,
      lowStockCount: lowStockProducts.length,
      trendPercent: 12.4,
      recentBills,
      salesByDay,
      topProducts: topProductsData,
      categoryBreakdown,
      recentProducts,
    };

    return sendAnalytics(res, payload, 'Analytics fetched');
  } catch (error) {
    return res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function dashboardStats(_req: Request, res: Response) {
  try {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalProducts,
      inventoryValueRes,
      todaySalesRes,
      monthlyRevenueRes,
      lowStockCount,
    ] = await Promise.all([
      ProductModel.countDocuments(),
      ProductModel.aggregate([{ $group: { _id: null, total: { $sum: { $multiply: ['$stock', '$price'] } } } }]),
      BillModel.aggregate([{ $match: { createdAt: { $gte: startOfToday } } }, { $group: { _id: null, total: { $sum: '$grandTotal' } } }]),
      BillModel.aggregate([{ $match: { createdAt: { $gte: startOfMonth } } }, { $group: { _id: null, total: { $sum: '$grandTotal' } } }]),
      ProductModel.countDocuments({ $expr: { $lt: ['$stock', '$lowStockThreshold'] } }),
    ]);

    return res.json({
      totalProducts,
      inventoryValue: inventoryValueRes?.[0]?.total ?? 0,
      todaySales: todaySalesRes?.[0]?.total ?? 0,
      monthlyRevenue: monthlyRevenueRes?.[0]?.total ?? 0,
      lowStockCount,
      trendPercent: 12.4,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function topProducts(_req: Request, res: Response) {
  try {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const topProductsData = await BillModel.aggregate([
      { $match: { createdAt: { $gte: startOfMonth } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.productId', name: { $first: '$items.productName' }, totalSold: { $sum: '$items.quantity' } } },
      { $sort: { totalSold: -1 } },
      { $limit: 5 },
    ]);

    const ranked = topProductsData.map((product) => ({ name: product.name, quantity: product.totalSold }));
    return res.json(ranked);
  } catch (error) {
    return res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function insights(_req: Request, res: Response) {
  try {
    const lowStockCount = await ProductModel.countDocuments({ $expr: { $lt: ['$stock', '$lowStockThreshold'] } });
    const lowStockProducts = await ProductModel.find({ $expr: { $lt: ['$stock', '$lowStockThreshold'] } }).limit(2);
    const lowStockNames = lowStockProducts.map(p => p.name).join(' and ');

    const insightsList = [
      {
        title: lowStockCount > 0 ? `Low stock risk in ${lowStockCount} SKUs` : 'All products well stocked',
        description: lowStockCount > 0 ? `${lowStockNames} should be reordered soon.` : 'No immediate inventory reorders required.',
        severity: lowStockCount > 0 ? 'warning' : 'success',
      },
      {
        title: 'Billing velocity',
        description: 'Counter sales are processed in real-time through the billing module.',
        severity: 'info',
      },
    ];
    return res.json(insightsList);
  } catch (error) {
    return res.status(500).json({ success: false, error: (error as Error).message });
  }
}
