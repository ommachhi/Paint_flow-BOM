import client from './client';

export async function createSession() {
  const res = await client.post('/scanner/session');
  return res.data;
}

export async function getSession(id: string) {
  const res = await client.get(`/scanner/${id}`);
  return res.data;
}

export async function uploadImage(sessionId: string, file: File) {
  const fd = new FormData();
  fd.append('image', file);
  const res = await client.post(`/scanner/${sessionId}/upload`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  return res.data;
}

export async function resetSession(id: string) {
  const res = await client.post(`/scanner/${id}/reset`);
  return res.data;
}

import api from './client';
import type { MatchResult, OCRResult, ScannerSession } from '@/types';

export const scannerApi = {
  upload: async (formData: FormData) => (await api.post('/scanner/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data as { sessionId: string; imageUrl?: string },
  session: async (sessionId: string) => (await api.get(`/scanner/${sessionId}`)).data as ScannerSession & { ocr?: OCRResult; match?: MatchResult },
  reset: async (sessionId: string) => (await api.post(`/scanner/${sessionId}/reset`)).data,
};
