import client from './client';

export async function getLogs() {
  const res = await client.get('/inventory');
  return res.data;
}

export async function stockIn(data: { productId: string; quantity: number; reason?: string }) {
  const res = await client.post('/inventory/stock-in', data);
  return res.data;
}
import api from './client';
import type { InventoryLog } from '@/types';

export const inventoryApi = {
  list: async () => (await api.get('/inventory')).data as InventoryLog[],
  stockIn: async (payload: { productId: string; quantity: number; reason: string }) => (await api.post('/inventory/stock-in', payload)).data as InventoryLog,
  stockOut: async (payload: { productId: string; quantity: number; reason: string }) => (await api.post('/inventory/stock-out', payload)).data as InventoryLog,
  report: async () => (await api.get('/inventory/report')).data as { totalSkus: number; totalValue: number; lowStockCount: number; movements: number },
};
