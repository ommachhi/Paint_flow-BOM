import api from './client';
import type { Bill } from '@/types';

export const billingApi = {
  list: async () => (await api.get('/bills')).data as Bill[],
  get: async (id: string) => (await api.get(`/bills/${id}`)).data as Bill,
  create: async (payload: Partial<Bill>) => (await api.post('/bills', payload)).data as Bill,
  pdf: async (id: string) => (await api.get(`/bills/${id}/pdf`, { responseType: 'blob' })).data as Blob,
};
