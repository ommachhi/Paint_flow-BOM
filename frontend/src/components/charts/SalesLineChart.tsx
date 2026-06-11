import { Card } from '@/components/ui';
import type { SalesPoint } from '@/types';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export function SalesLineChart({ data, title = 'Sales trend' }: { data: SalesPoint[]; title?: string }) {
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h3 className="section-title">{title}</h3>
        <p className="section-subtitle">Revenue over the last 7 days</p>
      </div>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="salesGradient" x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
            <XAxis dataKey="day" stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip contentStyle={{ background: '#10131d', border: '1px solid rgba(255,255,255,0.1)' }} />
            <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={3} fill="url(#salesGradient)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
