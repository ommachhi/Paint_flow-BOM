import type { BillItem } from '../types';

export const calculateLineTotal = (item: Pick<BillItem, 'price' | 'quantity' | 'gst' | 'discount'>) => {
  const subtotal = item.price * item.quantity;
  const gstAmount = (subtotal * item.gst) / 100;
  return subtotal + gstAmount - item.discount;
};

export const calculateBillTotals = (items: BillItem[]) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalGST = items.reduce((sum, item) => sum + (item.price * item.quantity * item.gst) / 100, 0);
  const totalDiscount = items.reduce((sum, item) => sum + (item.discount || 0), 0);
  const grandTotal = subtotal + totalGST - totalDiscount;
  return { subtotal, totalGST, totalDiscount, grandTotal };
};

export const buildBillNumber = (date: Date, sequence: number) => {
  const ymd = date.toISOString().slice(0, 10).replace(/-/g, '');
  return `BILL-${ymd}-${String(sequence).padStart(3, '0')}`;
};
