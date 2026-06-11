import client from './client';

export async function getDashboard() {
  const res = await client.get('/analytics/dashboard');
  return res.data;
}
import api from './client';
import type { AnalyticsInsight, DashboardStats, TopProductPoint } from '@/types';

export const analyticsApi = {
  dashboard: async () => (await api.get('/analytics/dashboard')).data as DashboardStats,
  topProducts: async () => (await api.get('/analytics/top-products')).data as TopProductPoint[],
  insights: async () => (await api.get('/analytics/insights')).data as AnalyticsInsight[],
};
