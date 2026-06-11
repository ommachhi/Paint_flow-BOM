export interface Product {
  _id: string;
  name: string;
  brand: string;
  category: string;
  description: string;
  price: number;
  gst: number;
  stock: number;
  color: string;
  size: string;
  paintType: string;
  finishType: string;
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
  paymentMethod: 'Cash' | 'Card' | 'UPI' | 'Bank Transfer';
  status: 'paid' | 'pending' | 'refunded';
  createdAt: string;
}

export interface InventoryLog {
  _id: string;
  productId: string;
  productName: string;
  transactionType: 'IN' | 'OUT';
  quantity: number;
  reason: string;
  previousStock: number;
  newStock: number;
  createdAt: string;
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
