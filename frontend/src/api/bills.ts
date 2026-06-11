import client from './client';

export async function getBills() {
  const res = await client.get('/bills');
  return res.data;
}

export async function getBill(id: string) {
  const res = await client.get(`/bills/${id}`);
  return res.data;
}

export async function createBill(payload: any) {
  const res = await client.post('/bills', payload);
  return res.data;
}
