import client from './client';

export async function getProducts(params?: Record<string, any>) {
  const res = await client.get('/products', { params });
  return res.data;
}

export async function getProduct(id: string) {
  const res = await client.get(`/products/${id}`);
  return res.data;
}

export async function createProduct(data: FormData | Record<string, any>) {
  const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined;
  const res = await client.post('/products', data, { headers });
  return res.data;
}

export async function updateProduct(id: string, data: FormData | Record<string, any>) {
  const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined;
  const res = await client.put(`/products/${id}`, data, { headers });
  return res.data;
}

export async function deleteProduct(id: string) {
  const res = await client.delete(`/products/${id}`);
  return res.data;
}

export async function getLowStock() {
  const res = await client.get('/products/low-stock');
  return res.data;
}

