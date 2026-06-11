import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Layers,
  TrendingUp,
  BarChart3,
  QrCode,
  Plus,
  Calculator,
  AlertTriangle,
  Sparkles,
  ChevronRight,
  Loader2
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { getDashboard } from '../api/analytics';
import ProductImage from '../components/ProductImage';

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getDashboard();
      if (res.success) {
        setData(res.data);
      } else {
        setError(res.error || 'Failed to fetch analytics data');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch analytics data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatINR = (n: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(n || 0);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-[#3B0FA0]" />
        <p className="text-slate-500 font-medium">Loading Dashboard analytics...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6 bg-white border border-slate-200 rounded-2xl">
        <AlertTriangle className="h-12 w-12 text-rose-500 mb-4" />
        <h3 className="font-heading font-bold text-lg text-slate-800">Something went wrong</h3>
        <p className="text-slate-500 text-sm max-w-md mt-1 mb-6">
          {error || 'Could not retrieve data from the backend.'}
        </p>
        <button
          onClick={fetchData}
          className="bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-all"
        >
          Retry Load
        </button>
      </div>
    );
  }

  const COLORS = ['#3B0FA0', '#5B21B6', '#F59E0B', '#10B981', '#EC4899', '#3B82F6'];

  return (
    <div className="space-y-8">
      {/* ==========================================
          KPI METRICS ROW (4 Cards)
          ========================================== */}
      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1 */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Products</p>
            <h3 className="font-heading font-extrabold text-2xl text-slate-800 mt-1">{data.totalProducts}</h3>
            <span className="text-[10px] text-purple-600 font-medium mt-1 inline-block">+12 this month</span>
          </div>
          <div className="h-12 w-12 bg-purple-50 rounded-xl flex items-center justify-center text-[#3B0FA0]">
            <Package className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Inventory Value</p>
            <h3 className="font-heading font-extrabold text-2xl text-slate-800 mt-1">{formatINR(data.inventoryValue)}</h3>
            <span className="text-[10px] text-amber-600 font-medium mt-1 inline-block">Realtime Valuation</span>
          </div>
          <div className="h-12 w-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
            <Layers className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Today's Sales</p>
            <h3 className="font-heading font-extrabold text-2xl text-slate-800 mt-1">{formatINR(data.todaySales)}</h3>
            <span className="text-[10px] text-emerald-600 font-medium mt-1 inline-block">Live checkout total</span>
          </div>
          <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Monthly Revenue</p>
            <h3 className="font-heading font-extrabold text-2xl text-slate-800 mt-1">{formatINR(data.monthlyRevenue)}</h3>
            <span className="text-[10px] text-purple-650 font-medium mt-1 inline-block">+18.2% vs yesterday</span>
          </div>
          <div className="h-12 w-12 bg-purple-50 rounded-xl flex items-center justify-center text-purple-750">
            <BarChart3 className="h-6 w-6" />
          </div>
        </div>
      </section>

      {/* ==========================================
          QUICK ACTIONS ROW (4 Buttons)
          ========================================== */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h4 className="font-heading font-bold text-xs text-slate-400 uppercase tracking-wider mb-4">Quick Operations</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/scan')}
            className="flex items-center justify-center gap-3 p-4 bg-purple-50 hover:bg-purple-100 text-[#3B0FA0] rounded-xl font-bold text-sm transition-all border border-purple-100/50"
          >
            <QrCode className="h-5 w-5" />
            <span>Scan Product</span>
          </button>
          <button
            onClick={() => navigate('/products?action=add')}
            className="flex items-center justify-center gap-3 p-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl font-bold text-sm transition-all border border-emerald-100/50"
          >
            <Plus className="h-5 w-5" />
            <span>Add Product</span>
          </button>
          <button
            onClick={() => navigate('/billing')}
            className="flex items-center justify-center gap-3 p-4 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-xl font-bold text-sm transition-all border border-amber-100/50"
          >
            <Calculator className="h-5 w-5" />
            <span>Create Bill</span>
          </button>
          <button
            onClick={() => navigate('/inventory')}
            className="flex items-center justify-center gap-3 p-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-bold text-sm transition-all border border-indigo-100/50"
          >
            <Layers className="h-5 w-5" />
            <span>Inventory Logs</span>
          </button>
        </div>
      </section>

      {/* ==========================================
          MAIN CONTENT GRID
          ========================================== */}
      <section className="grid gap-6 grid-cols-1 lg:grid-cols-12">
        {/* Sales Overview Chart (50% / 6 columns) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-6 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-heading font-extrabold text-base text-slate-800">Sales Overview</h3>
              <p className="text-slate-400 text-[11px] font-medium">Daily revenue stats for the last 7 days</p>
            </div>
            <span className="text-[10px] font-bold text-purple-650 bg-purple-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
              Daily Sales
            </span>
          </div>

          <div className="h-64 w-full">
            {data.salesByDay && data.salesByDay.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.salesByDay} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B0FA0" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#3B0FA0" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="_id"
                    tickFormatter={formatDate}
                    stroke="#94A3B8"
                    fontSize={10}
                    dy={10}
                    tickLine={false}
                  />
                  <YAxis stroke="#94A3B8" fontSize={10} dx={-10} tickLine={false} />
                  <Tooltip
                    labelFormatter={(val) => `Date: ${formatDate(val)}`}
                    formatter={(val: any) => [formatINR(val), 'Sales']}
                    contentStyle={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '12px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="totalSales"
                    stroke="#3B0FA0"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorSales)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                No recent transaction data found.
              </div>
            )}
          </div>
        </div>

        {/* Top Selling Products (25% / 3 columns) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-3 flex flex-col">
          <h3 className="font-heading font-extrabold text-base text-slate-800 mb-1">Top Products</h3>
          <p className="text-slate-400 text-[11px] font-medium mb-5">Monthly volume leaders</p>
          <div className="space-y-4 flex-1 overflow-y-auto max-h-64 pr-1">
            {data.topProducts && data.topProducts.length > 0 ? (
              data.topProducts.map((p: any, idx: number) => (
                <div key={p._id || idx} className="flex items-center gap-3">
                  <ProductImage imageUrl={p.imageUrl} name={p.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{p.name}</p>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">{p.totalSold} units sold</p>
                  </div>
                  <span className="text-xs font-bold text-slate-800">{formatINR(p.revenue)}</span>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                No selling stats available yet.
              </div>
            )}
          </div>
        </div>

        {/* Low Stock Alerts (25% / 3 columns) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-3 flex flex-col">
          <h3 className="font-heading font-extrabold text-base text-slate-800 mb-1">Low Stock Alerts</h3>
          <p className="text-slate-400 text-[11px] font-medium mb-5">Immediate reorders needed</p>
          <div className="space-y-3.5 flex-1 overflow-y-auto max-h-64 pr-1">
            {data.lowStockProducts && data.lowStockProducts.length > 0 ? (
              data.lowStockProducts.map((p: any) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between p-3 bg-amber-50/50 border border-amber-100 rounded-xl"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">{p.name}</p>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">Threshold: {p.lowStockThreshold}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-extrabold text-amber-600 block">{p.stock} left</span>
                    <button
                      onClick={() => navigate(`/inventory?reorder=${p._id}`)}
                      className="text-[9px] font-bold text-[#3B0FA0] hover:underline mt-0.5"
                    >
                      Reorder
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center text-emerald-600 text-xs font-medium">
                ✓ All products are healthy!
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==========================================
          SECOND GRID ROW (Recent Bills, Categories, Insights)
          ========================================== */}
      <section className="grid gap-6 grid-cols-1 lg:grid-cols-12">
        {/* Recent Bills Table (35% / 4 columns) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-5 flex flex-col">
          <h3 className="font-heading font-extrabold text-base text-slate-800 mb-1">Recent Bills</h3>
          <p className="text-slate-400 text-[11px] font-medium mb-5">Latest checkouts</p>
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="pb-3">Bill No</th>
                  <th className="pb-3">Customer</th>
                  <th className="pb-3 text-right">Total</th>
                  <th className="pb-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.recentBills && data.recentBills.length > 0 ? (
                  data.recentBills.slice(0, 5).map((bill: any) => (
                    <tr
                      key={bill._id}
                      onClick={() => navigate(`/invoices?view=${bill._id}`)}
                      className="text-xs hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 font-semibold text-[#3B0FA0]">{bill.billNumber}</td>
                      <td className="py-3 text-slate-850 truncate max-w-[120px]">{bill.customerName}</td>
                      <td className="py-3 text-right font-extrabold text-slate-800">{formatINR(bill.grandTotal)}</td>
                      <td className="py-3 text-center">
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-bold rounded-full">
                          Paid
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-450 text-xs">
                      No invoices found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sales by Category Pie (30% / 4 columns) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-3 flex flex-col justify-between">
          <div>
            <h3 className="font-heading font-extrabold text-base text-slate-800 mb-1">Sales by Category</h3>
            <p className="text-slate-400 text-[11px] font-medium mb-5">Product breakdown count</p>
          </div>

          <div className="h-44 w-full flex items-center justify-center">
            {data.categoryBreakdown && data.categoryBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.categoryBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="count"
                    nameKey="_id"
                  >
                    {data.categoryBreakdown.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} SKUs`, 'Count']} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-slate-400 text-xs">No categories listed.</div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 justify-center">
            {data.categoryBreakdown?.slice(0, 4).map((entry: any, idx: number) => (
              <div key={entry._id} className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                <span className="truncate max-w-[80px]">{entry._id}</span>
              </div>
            ))}
          </div>
        </div>

        {/* AI Insights (35% / 4 columns) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-5 w-5 text-amber-500 animate-pulse" />
              <h3 className="font-heading font-extrabold text-base text-slate-800">AI Intelligence</h3>
            </div>
            <p className="text-slate-400 text-[11px] font-medium mb-5">Continuous inventory optimization</p>
          </div>

          <div className="space-y-4 flex-1">
            <div className="flex items-start gap-3 text-xs bg-purple-50/50 border border-purple-100 p-3.5 rounded-2xl">
              <div className="p-1.5 bg-purple-100 text-[#3B0FA0] rounded-xl flex-shrink-0">
                🤖
              </div>
              <div>
                <h5 className="font-bold text-slate-850">Inventory Alert</h5>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  {data.lowStockCount > 0
                    ? `${data.lowStockCount} products are running low on stock and need restocking.`
                    : 'All product inventory stocks are within safe limits.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-xs bg-emerald-50/50 border border-emerald-100 p-3.5 rounded-2xl">
              <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-xl flex-shrink-0">
                💰
              </div>
              <div>
                <h5 className="font-bold text-slate-850">Valuation Analytics</h5>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  We are currently tracking {formatINR(data.inventoryValue)} in total catalog stock.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-xs bg-amber-50/50 border border-amber-100 p-3.5 rounded-2xl">
              <div className="p-1.5 bg-amber-100 text-amber-700 rounded-xl flex-shrink-0">
                📈
              </div>
              <div>
                <h5 className="font-bold text-slate-850">Billing Performance</h5>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  You have recorded {formatINR(data.todaySales)} in sales today. Keep going!
                </p>
              </div>
            </div>

            {data.topProducts?.[0] && (
              <div className="flex items-start gap-3 text-xs bg-indigo-50/50 border border-indigo-100 p-3.5 rounded-2xl">
                <div className="p-1.5 bg-indigo-100 text-indigo-700 rounded-xl flex-shrink-0">
                  🔥
                </div>
                <div>
                  <h5 className="font-bold text-slate-850">Top Seller SKU</h5>
                  <p className="text-slate-500 text-[11px] mt-0.5 truncate max-w-[210px]">
                    "{data.topProducts[0].name}" is the top contributor by volume.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
