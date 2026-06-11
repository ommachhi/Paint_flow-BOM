import { ArrowLeft, Edit3, Package } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Button, Card } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { formatCurrency, formatDate } from '@/utils/format';

export default function ProductDetail() {
  const { id } = useParams();
  const product = useAppStore((state) => state.products.find((entry) => entry._id === id));

  if (!product) {
    return (
      <Card className="p-6">
        <p className="text-text-muted">Product not found.</p>
        <Button asChild variant="secondary" className="mt-4">
          <Link to="/products">Back to products</Link>
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="secondary">
        <Link to="/products"><ArrowLeft className="h-4 w-4" /> Back</Link>
      </Button>
      <Card className="grid gap-6 p-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="overflow-hidden rounded-2xl">
          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
        </div>
        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={product.stock <= product.lowStockThreshold ? 'warning' : 'success'}>{product.stock} in stock</Badge>
              <Badge tone="info">GST {product.gst}%</Badge>
            </div>
            <h2 className="mt-3 font-heading text-3xl font-bold text-text-primary">{product.name}</h2>
            <p className="mt-2 text-text-muted">{product.brand} · {product.category}</p>
          </div>
          <p className="text-sm leading-6 text-text-muted">{product.description}</p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Detail label="Price" value={formatCurrency(product.price)} />
            <Detail label="Color" value={product.color} />
            <Detail label="Size" value={product.size} />
            <Detail label="Paint type" value={product.paintType} />
            <Detail label="Finish" value={product.finishType} />
            <Detail label="Barcode" value={product.barcode} />
          </div>
          <div className="flex gap-3">
            <Button><Edit3 className="h-4 w-4" /> Edit product</Button>
            <Button variant="secondary"><Package className="h-4 w-4" /> Reorder</Button>
          </div>
          <p className="text-xs text-text-muted">Updated {formatDate(product.updatedAt)}</p>
        </div>
      </Card>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-text-muted">{label}</p>
      <p className="mt-1 font-medium text-text-primary">{value}</p>
    </div>
  );
}
