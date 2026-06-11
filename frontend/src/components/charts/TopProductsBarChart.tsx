import { Card } from '@/components/ui';
import type { TopProductPoint } from '@/types';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export function TopProductsBarChart({ data }: { data: TopProductPoint[] }) {
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h3 className="section-title">Top selling products</h3>
        <p className="section-subtitle">Units sold by item</p>
      </div>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 16 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" horizontal={false} />
            <XAxis type="number" stroke="#94a3b8" />
            <YAxis type="category" dataKey="name" stroke="#94a3b8" width={110} />
            <Tooltip contentStyle={{ background: '#10131d', border: '1px solid rgba(255,255,255,0.1)' }} />
            <Bar dataKey="quantity" fill="url(#topGradient)" radius={[0, 12, 12, 0]} />
            <defs>
              <linearGradient id="topGradient" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
