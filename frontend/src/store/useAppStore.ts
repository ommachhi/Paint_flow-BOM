import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Bill, BillItem, InventoryLog, Product, ScannerSession } from '@/types';
import { bills as billSeed, inventoryLogs as inventorySeed, products as productSeed } from '@/utils/mockData';
import { buildBillNumber, calculateBillTotals, calculateLineTotal } from '@/utils/format';

interface AppState {
  darkMode: boolean;
  products: Product[];
  bills: Bill[];
  inventoryLogs: InventoryLog[];
  scannerSessions: ScannerSession[];
  cart: BillItem[];
  selectedProductId?: string;
  toggleTheme: () => void;
  upsertProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  addToCart: (product: Product, quantity?: number) => void;
  setCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  createBill: (payload: { customerName: string; customerPhone: string; paymentMethod: Bill['paymentMethod']; discount: number; }) => Bill;
  stockIn: (productId: string, quantity: number, reason: string) => void;
  stockOut: (productId: string, quantity: number, reason: string) => void;
  addScannerSession: (session: ScannerSession) => void;
  updateScannerSession: (sessionId: string, patch: Partial<ScannerSession>) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      darkMode: true,
      products: productSeed,
      bills: billSeed,
      inventoryLogs: inventorySeed,
      scannerSessions: [],
      cart: [],
      toggleTheme: () => set((state) => ({ darkMode: !state.darkMode })),
      upsertProduct: (product) =>
        set((state) => ({
          products: state.products.some((entry) => entry._id === product._id)
            ? state.products.map((entry) => (entry._id === product._id ? product : entry))
            : [product, ...state.products],
        })),
      deleteProduct: (productId) =>
        set((state) => ({
          products: state.products.filter((entry) => entry._id !== productId),
          cart: state.cart.filter((entry) => entry.productId !== productId),
        })),
      addToCart: (product, quantity = 1) =>
        set((state) => {
          const existing = state.cart.find((entry) => entry.productId === product._id);
          const item: BillItem = {
            productId: product._id,
            productName: product.name,
            quantity: existing ? existing.quantity + quantity : quantity,
            price: product.price,
            gst: product.gst,
            discount: 0,
            total: calculateLineTotal({ price: product.price, quantity: existing ? existing.quantity + quantity : quantity, gst: product.gst, discount: 0 }),
          };

          return {
            cart: existing
              ? state.cart.map((entry) => (entry.productId === product._id ? item : entry))
              : [...state.cart, item],
          };
        }),
      setCartQuantity: (productId, quantity) =>
        set((state) => ({
          cart: state.cart
            .map((entry) =>
              entry.productId === productId
                ? { ...entry, quantity, total: calculateLineTotal({ price: entry.price, quantity, gst: entry.gst, discount: entry.discount }) }
                : entry,
            )
            .filter((entry) => entry.quantity > 0),
        })),
      removeFromCart: (productId) => set((state) => ({ cart: state.cart.filter((entry) => entry.productId !== productId) })),
      clearCart: () => set({ cart: [] }),
      createBill: ({ customerName, customerPhone, paymentMethod, discount }) => {
        const totals = calculateBillTotals(get().cart);
        const createdAt = new Date().toISOString();
        const inventoryUpdates: InventoryLog[] = [];
        const updatedProducts = get().products.map((product) => {
          const cartItem = get().cart.find((entry) => entry.productId === product._id);
          if (!cartItem) return product;

          const previousStock = product.stock;
          const newStock = Math.max(0, previousStock - cartItem.quantity);
          inventoryUpdates.push({
            _id: `log-${Date.now()}-${product._id}`,
            productId: product._id,
            productName: product.name,
            transactionType: 'OUT',
            quantity: cartItem.quantity,
            reason: 'Bill created',
            previousStock,
            newStock,
            createdAt,
          });

          return { ...product, stock: newStock, updatedAt: createdAt };
        });

        const bill: Bill = {
          _id: `bill-${Date.now()}`,
          billNumber: buildBillNumber(new Date(), get().bills.length + 1),
          items: get().cart.map((entry) => ({
            ...entry,
            total: calculateLineTotal({ price: entry.price, quantity: entry.quantity, gst: entry.gst, discount: entry.discount }),
          })),
          subtotal: totals.subtotal,
          totalGST: totals.totalGST,
          totalDiscount: discount + totals.totalDiscount,
          grandTotal: totals.subtotal + totals.totalGST - discount - totals.totalDiscount,
          customerName,
          customerPhone,
          paymentMethod,
          status: 'paid',
          createdAt,
        };

        set((state) => ({ bills: [bill, ...state.bills], cart: [], products: updatedProducts, inventoryLogs: [...inventoryUpdates, ...state.inventoryLogs] }));
        return bill;
      },
      stockIn: (productId, quantity, reason) => {
        const product = get().products.find((entry) => entry._id === productId);
        if (!product) return;
        const previousStock = product.stock;
        const newStock = previousStock + quantity;
        const updatedProduct = { ...product, stock: newStock, updatedAt: new Date().toISOString() };
        const log: InventoryLog = {
          _id: `log-${Date.now()}`,
          productId,
          productName: product.name,
          transactionType: 'IN',
          quantity,
          reason,
          previousStock,
          newStock,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          products: state.products.map((entry) => (entry._id === productId ? updatedProduct : entry)),
          inventoryLogs: [log, ...state.inventoryLogs],
        }));
      },
      stockOut: (productId, quantity, reason) => {
        const product = get().products.find((entry) => entry._id === productId);
        if (!product) return;
        const previousStock = product.stock;
        const newStock = Math.max(0, previousStock - quantity);
        const updatedProduct = { ...product, stock: newStock, updatedAt: new Date().toISOString() };
        const log: InventoryLog = {
          _id: `log-${Date.now()}`,
          productId,
          productName: product.name,
          transactionType: 'OUT',
          quantity,
          reason,
          previousStock,
          newStock,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          products: state.products.map((entry) => (entry._id === productId ? updatedProduct : entry)),
          inventoryLogs: [log, ...state.inventoryLogs],
        }));
      },
      addScannerSession: (session) => set((state) => ({ scannerSessions: [session, ...state.scannerSessions] })),
      updateScannerSession: (sessionId, patch) =>
        set((state) => ({
          scannerSessions: state.scannerSessions.map((entry) => (entry.sessionId === sessionId ? { ...entry, ...patch } : entry)),
        })),
    }),
    { name: 'paintflow-ai-store', partialize: (state) => ({ darkMode: state.darkMode }) },
  ),
);
