import type { BillItem } from '@/types';

export const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const formatCurrency = (amount: number) => currencyFormatter.format(amount || 0);

export const formatDate = (value: string | Date) =>
  new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(typeof value === 'string' ? new Date(value) : value);

export const formatDateTime = (value: string | Date) =>
  new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(typeof value === 'string' ? new Date(value) : value);

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export const buildBillNumber = (date: Date, sequence: number) => {
  const ymd = date.toISOString().slice(0, 10).replace(/-/g, '');
  return `BILL-${ymd}-${String(sequence).padStart(3, '0')}`;
};

export const calculateLineTotal = (item: Pick<BillItem, 'price' | 'quantity' | 'gst' | 'discount'>) => {
  const lineSubtotal = item.price * item.quantity;
  const lineGst = (lineSubtotal * item.gst) / 100;
  return lineSubtotal + lineGst - item.discount;
};

export const calculateBillTotals = (items: Array<Pick<BillItem, 'price' | 'quantity' | 'gst' | 'discount'>>) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalGST = items.reduce((sum, item) => sum + (item.price * item.quantity * item.gst) / 100, 0);
  const totalDiscount = items.reduce((sum, item) => sum + (item.discount || 0), 0);
  const grandTotal = subtotal + totalGST - totalDiscount;

  return { subtotal, totalGST, totalDiscount, grandTotal };
};

export const getLowStockStatus = (stock: number, threshold: number) => {
  if (stock === 0) return { label: 'Out of stock', tone: 'danger' as const };
  if (stock <= threshold) return { label: 'Low stock', tone: 'warning' as const };
  return { label: 'Healthy', tone: 'success' as const };
};
