import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CartItem = {
  productId: string;
  productName: string;
  unitPrice: number;
  gstPercent: number;
  quantity: number;
  discount?: number;
  gstAmount?: number;
  lineTotal?: number;
};

type CartState = {
  items: CartItem[];
  customerName: string;
  customerPhone: string;
  paymentMethod: 'Cash' | 'Card' | 'UPI' | 'Bank Transfer';
  discount: number;
  addItem: (product: { _id: string; name: string; price: number; gst: number }) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, qty: number) => void;
  updateDiscount: (amount: number) => void;
  setCustomer: (name: string, phone: string) => void;
  setPaymentMethod: (method: CartState['paymentMethod']) => void;
  clearCart: () => void;
  subtotal: () => number;
  totalGST: () => number;
  grandTotal: () => number;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      customerName: '',
      customerPhone: '',
      paymentMethod: 'Cash',
      discount: 0,
      addItem: (product) =>
        set((state) => {
          const existing = state.items.find((i) => i.productId === product._id);
          if (existing) {
            return { items: state.items.map((i) => (i.productId === product._id ? { ...i, quantity: i.quantity + 1 } : i)) };
          }
          const item: CartItem = { productId: product._id, productName: product.name, unitPrice: product.price, gstPercent: product.gst, quantity: 1 };
          return { items: [...state.items, item] };
        }),
      removeItem: (productId) => set((state) => ({ items: state.items.filter((i) => i.productId !== productId) })),
      updateQuantity: (productId, qty) => set((state) => ({ items: state.items.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i)).filter((i) => i.quantity > 0) })),
      updateDiscount: (amount) => set({ discount: amount }),
      setCustomer: (name, phone) => set({ customerName: name, customerPhone: phone }),
      setPaymentMethod: (method) => set({ paymentMethod: method }),
      clearCart: () => set({ items: [], discount: 0, customerName: '', customerPhone: '' }),
      subtotal: () => get().items.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
      totalGST: () => get().items.reduce((s, i) => s + ((i.unitPrice * i.quantity * i.gstPercent) / 100), 0),
      grandTotal: () => get().subtotal() + get().totalGST() - (get().discount || 0),
    }),
    { name: 'paintflow-cart' },
  ),
);
