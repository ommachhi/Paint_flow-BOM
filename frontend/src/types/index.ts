export type Brand = 'Asian Paints' | 'Berger' | 'Nerolac' | 'Dulux' | 'Nippon' | 'JK Cement' | 'Shalimar' | 'Crisscross';
export type Category = 'Interior' | 'Exterior' | 'Primer' | 'Enamel' | 'Putty' | 'Special Finish' | 'Floor Paint' | 'Tools' | 'Chemical';
export type PaintType = 'Emulsion' | 'Acrylic' | 'Primer' | 'Enamel' | 'Putty' | 'Polish' | 'Epoxy' | 'Cement' | 'Tool' | 'Chemical';
export type FinishType = 'Matte' | 'Silk' | 'Gloss' | 'Satin' | 'Velvet' | 'Metallic' | 'N/A';
export type PaymentMethod = 'Cash' | 'Card' | 'UPI' | 'Bank Transfer';
export type TransactionType = 'IN' | 'OUT';
export type BillStatus = 'paid' | 'pending' | 'refunded';

export interface Product {
  _id: string;
  name: string;
  brand: Brand;
  category: Category;
  description: string;
  price: number;
  gst: number;
  stock: number;
  color: string;
  size: string;
  paintType: PaintType;
  finishType: FinishType;
  imageUrl: string;
  barcode: string;
  lowStockThreshold: number;
  createdAt: string;
  updatedAt: string;
}

export interface BillItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  gst: number;
  discount: number;
  total: number;
}

export interface Bill {
  _id: string;
  billNumber: string;
  items: BillItem[];
  subtotal: number;
  totalGST: number;
  totalDiscount: number;
  grandTotal: number;
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  status: BillStatus;
  createdAt: string;
}

export interface InventoryLog {
  _id: string;
  productId: string;
  productName: string;
  transactionType: TransactionType;
  quantity: number;
  reason: string;
  previousStock: number;
  newStock: number;
  createdAt: string;
}

export interface DashboardStats {
  totalProducts: number;
  inventoryValue: number;
  todaySales: number;
  monthlyRevenue: number;
  lowStockCount: number;
  trendPercent: number;
}

export interface SalesPoint {
  day: string;
  revenue: number;
  bills: number;
}

export interface TopProductPoint {
  name: string;
  quantity: number;
}

export interface CategoryPoint {
  name: string;
  value: number;
}

export interface AnalyticsInsight {
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'success';
}

export interface OCRResult {
  brand: string;
  productName: string;
  paintType: string;
  size: string;
  color: string;
  rawText: string;
  confidence: number;
}

export interface MatchResult {
  matched: boolean;
  confidence: number;
  topMatches: Array<{
    productId: string;
    name: string;
    score: number;
  }>;
}

export interface ScannerSession {
  sessionId: string;
  imageUrl?: string;
  createdAt: string;
  ocr?: OCRResult;
  match?: MatchResult;
}
