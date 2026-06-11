import api from './client';

export const reportsApi = {
  daily: async () => (await api.get('/reports/daily')).data as Array<{ day: string; revenue: number }>,
  monthly: async () => (await api.get('/reports/monthly')).data as Array<{ month: string; revenue: number }>,
  revenue: async () => (await api.get('/reports/revenue')).data as { revenue: number; averageBill: number; bills: number },
  products: async () => (await api.get('/reports/products')).data as Array<{ name: string; stock: number; value: number }>,
};
