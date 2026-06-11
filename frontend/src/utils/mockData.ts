import type {
  AnalyticsInsight,
  Bill,
  CategoryPoint,
  InventoryLog,
  Product,
  SalesPoint,
  TopProductPoint,
} from '@/types';

export const products: Product[] = [
  {
    _id: 'prod-1',
    name: 'Royale Shyne',
    brand: 'Asian Paints',
    category: 'Interior',
    description: 'Premium interior emulsion with rich sheen and a washable finish for high-traffic rooms.',
    price: 4200,
    gst: 18,
    stock: 8,
    color: 'Brilliant White',
    size: '20L',
    paintType: 'Emulsion',
    finishType: 'Gloss',
    imageUrl: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80',
    barcode: 'PF-1001',
    lowStockThreshold: 5,
    createdAt: '2026-01-10T00:00:00.000Z',
    updatedAt: '2026-01-10T00:00:00.000Z',
  },
  {
    _id: 'prod-2',
    name: 'Apex Exterior',
    brand: 'Asian Paints',
    category: 'Exterior',
    description: 'Weather-resistant exterior paint that keeps facades bright through sun, rain, and dust.',
    price: 2800,
    gst: 18,
    stock: 3,
    color: 'Ivory',
    size: '10L',
    paintType: 'Acrylic',
    finishType: 'Matte',
    imageUrl: 'https://images.unsplash.com/photo-1495361568677-e488c4bd2e76?auto=format&fit=crop&w=900&q=80',
    barcode: 'PF-1002',
    lowStockThreshold: 4,
    createdAt: '2026-01-12T00:00:00.000Z',
    updatedAt: '2026-01-12T00:00:00.000Z',
  },
  {
    _id: 'prod-3',
    name: 'WeatherCoat',
    brand: 'Berger',
    category: 'Exterior',
    description: 'Advanced acrylic coating with smooth coverage and strong weather protection for outdoor walls.',
    price: 3600,
    gst: 18,
    stock: 15,
    color: 'Off White',
    size: '20L',
    paintType: 'Acrylic',
    finishType: 'Satin',
    imageUrl: 'https://images.unsplash.com/photo-1484318571209-661cf29a69c3?auto=format&fit=crop&w=900&q=80',
    barcode: 'PF-1003',
    lowStockThreshold: 6,
    createdAt: '2026-01-15T00:00:00.000Z',
    updatedAt: '2026-01-15T00:00:00.000Z',
  },
  {
    _id: 'prod-4',
    name: 'Silk Glamour',
    brand: 'Berger',
    category: 'Interior',
    description: 'Soft silk finish interior paint that adds elegant shine and rich color depth to living spaces.',
    price: 980,
    gst: 18,
    stock: 22,
    color: 'Cream',
    size: '4L',
    paintType: 'Emulsion',
    finishType: 'Silk',
    imageUrl: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80',
    barcode: 'PF-1004',
    lowStockThreshold: 8,
    createdAt: '2026-01-18T00:00:00.000Z',
    updatedAt: '2026-01-18T00:00:00.000Z',
  },
  {
    _id: 'prod-5',
    name: 'Weatherbond Primer',
    brand: 'Asian Paints',
    category: 'Primer',
    description: 'High-build primer that improves adhesion, levels rough patches, and extends topcoat life.',
    price: 1850,
    gst: 12,
    stock: 2,
    color: 'White',
    size: '20L',
    paintType: 'Primer',
    finishType: 'Matte',
    imageUrl: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80',
    barcode: 'PF-1005',
    lowStockThreshold: 5,
    createdAt: '2026-01-20T00:00:00.000Z',
    updatedAt: '2026-01-20T00:00:00.000Z',
  },
  {
    _id: 'prod-6',
    name: 'Wall Putty',
    brand: 'JK Cement',
    category: 'Putty',
    description: 'White cement-based wall putty for smoother surfaces, cleaner leveling, and better topcoat finish.',
    price: 680,
    gst: 12,
    stock: 30,
    color: 'White',
    size: '40kg',
    paintType: 'Putty',
    finishType: 'Matte',
    imageUrl: 'https://images.unsplash.com/photo-1493246507139-91e8fad9978e?auto=format&fit=crop&w=900&q=80',
    barcode: 'PF-1006',
    lowStockThreshold: 10,
    createdAt: '2026-01-22T00:00:00.000Z',
    updatedAt: '2026-01-22T00:00:00.000Z',
  },
];

export const bills: Bill[] = [
  {
    _id: 'bill-1',
    billNumber: 'BILL-20260301-001',
    items: [
      {
        productId: 'prod-1',
        productName: 'Royale Shyne',
        quantity: 2,
        price: 4200,
        gst: 18,
        discount: 200,
        total: 9712,
      },
    ],
    subtotal: 8400,
    totalGST: 1512,
    totalDiscount: 200,
    grandTotal: 9712,
    customerName: 'Ramesh Patel',
    customerPhone: '9876543210',
    paymentMethod: 'UPI',
    status: 'paid',
    createdAt: '2026-03-01T00:00:00.000Z',
  },
  {
    _id: 'bill-2',
    billNumber: 'BILL-20260302-002',
    items: [
      {
        productId: 'prod-3',
        productName: 'WeatherCoat',
        quantity: 1,
        price: 3600,
        gst: 18,
        discount: 0,
        total: 4248,
      },
    ],
    subtotal: 3600,
    totalGST: 648,
    totalDiscount: 0,
    grandTotal: 4248,
    customerName: 'Suresh Shah',
    customerPhone: '9765432109',
    paymentMethod: 'Card',
    status: 'paid',
    createdAt: '2026-03-02T00:00:00.000Z',
  },
];

export const inventoryLogs: InventoryLog[] = [
  {
    _id: 'inv-1',
    productId: 'prod-1',
    productName: 'Royale Shyne',
    transactionType: 'OUT',
    quantity: 2,
    reason: 'Bill created',
    previousStock: 10,
    newStock: 8,
    createdAt: '2026-03-01T00:00:00.000Z',
  },
  {
    _id: 'inv-2',
    productId: 'prod-5',
    productName: 'Weatherbond Primer',
    transactionType: 'OUT',
    quantity: 3,
    reason: 'Bill created',
    previousStock: 5,
    newStock: 2,
    createdAt: '2026-03-02T00:00:00.000Z',
  },
];

export const salesSeries: SalesPoint[] = bills.map((bill) => ({
  day: bill.createdAt.slice(5, 10),
  revenue: bill.grandTotal,
  bills: 1,
}));

export const topProducts: TopProductPoint[] = products
  .map((product) => ({
    name: product.name,
    quantity: bills.reduce(
      (sum, bill) => sum + bill.items.filter((item) => item.productId === product._id).reduce((itemSum, item) => itemSum + item.quantity, 0),
      0,
    ),
  }))
  .filter((product) => product.quantity > 0)
  .sort((left, right) => right.quantity - left.quantity)
  .slice(0, 5);

export const categoryDistribution: CategoryPoint[] = Array.from(
  products.reduce((map, product) => {
    const current = map.get(product.category) ?? 0;
    map.set(product.category, current + 1);
    return map;
  }, new Map<string, number>()),
).map(([name, value]) => ({ name, value }));

export const insights: AnalyticsInsight[] = [
  {
    title: 'Low stock risk in 2 SKUs',
    description: 'Apex Exterior and Weatherbond Primer should be restocked soon to avoid stock-outs.',
    severity: 'warning',
  },
  {
    title: 'Billing trend is positive',
    description: 'Recent counter sales are keeping exterior and premium interior paints in active demand.',
    severity: 'success',
  },
  {
    title: 'Fastest mover this week',
    description: 'Royale Shyne remains the fastest-moving premium SKU in the demo catalog.',
    severity: 'info',
  },
];

export const productBrands = ['Asian Paints', 'Berger', 'Nerolac', 'Dulux', 'Nippon', 'JK Cement', 'Shalimar', 'Crisscross'] as const;
export const productCategories = ['Interior', 'Exterior', 'Primer', 'Enamel', 'Putty', 'Special Finish', 'Floor Paint', 'Tools', 'Chemical'] as const;
export const paintTypes = ['Emulsion', 'Acrylic', 'Primer', 'Enamel', 'Putty', 'Polish', 'Epoxy', 'Cement', 'Tool', 'Chemical'] as const;
export const finishTypes = ['Matte', 'Silk', 'Gloss', 'Satin', 'Velvet', 'Metallic', 'N/A'] as const;
export const gstOptions = [5, 12, 18, 28] as const;
export const paymentMethods = ['Cash', 'Card', 'UPI', 'Bank Transfer'] as const;
export const lowStockThresholdDefault = 6;
