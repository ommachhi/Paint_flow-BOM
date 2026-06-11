import { Card } from '@/components/ui';
import type { CategoryPoint } from '@/types';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = ['#6366f1', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'];

export function CategoryPieChart({ data }: { data: CategoryPoint[] }) {
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h3 className="section-title">Category distribution</h3>
        <p className="section-subtitle">Product mix across the catalog</p>
      </div>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip contentStyle={{ background: '#10131d', border: '1px solid rgba(255,255,255,0.1)' }} />
            <Pie data={data} dataKey="value" nameKey="name" outerRadius={110} innerRadius={60} paddingAngle={3}>
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
