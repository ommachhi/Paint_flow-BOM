// src/utils/embeddingCache.ts
import Product from '../models/Product';

interface CachedProduct {
  productId: string;
  code: string;
  barcode: string;
  name: string;
  price: number;
  image: string;
  embedding: number[];
  brand: string;
  size: string;
  color: string;
  paintType: string;
  finishType: string;
}

let cache: CachedProduct[] = [];

export async function loadEmbeddingCache(): Promise<void> {
  const products = await Product.find(
    {},
    { code: 1, name: 1, price: 1, image: 1, embedding: 1, brand: 1, barcode: 1, size: 1, color: 1, paintType: 1, finishType: 1 }
  ).lean();

  cache = products.map((p) => ({
    productId: String(p._id),
    code:      p.code || '',
    barcode:   p.barcode || '',
    name:      p.name,
    price:     p.price,
    image:     p.image,
    embedding: p.embedding || [],
    brand:     p.brand || 'Other',
    size:      p.size || 'Other',
    color:     p.color || '',
    paintType: p.paintType || '',
    finishType: p.finishType || 'Other',
  }));

  console.log(`[EmbeddingCache] Loaded ${cache.length} product embeddings`);
}

export function getCache(): CachedProduct[] {
  return cache;
}

export function invalidateCache(): void {
  cache = [];
}

