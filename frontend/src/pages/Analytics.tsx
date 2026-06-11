import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  Gauge,
  AlertTriangle,
  Loader2,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getDashboard } from '../api/analytics';
import { CategoryPieChart } from '../components/charts/CategoryPieChart';
import { RevenueAreaChart } from '../components/charts/RevenueAreaChart';
import { TopProductsBarChart } from '../components/charts/TopProductsBarChart';

export default function Analytics() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<any>({
    totalSales: 0,
    activeProducts: 0,
    totalCustomers: 0,
    totalInvoices: 0
  });
  const [salesTrend, setSalesTrend] = useState<any[]>([]);
  const [categoryMix, setCategoryMix] = useState<any[]>([]);
  const [topSKUs, setTopSKUs] = useState<any[]>([]);
  const [aiInsights, setAiInsights] = useState<any[]>([]);

  // Format Helper for Indian Currency
  const formatINR = (n: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(n || 0);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getDashboard();
      if (res.success && res.data) {
        const payload = res.data;
        setMetrics(payload.metrics || {
          totalSales: 0,
          activeProducts: 0,
          totalCustomers: 0,
          totalInvoices: 0
        });
        
        // Map sales trend
        const trend = (payload.salesTrend || []).map((t: any) => ({
          name: t.date || t.day || '',
          revenue: t.revenue || 0
        }));
        setSalesTrend(trend);

        // Map category distribution
        const mix = (payload.categoryMix || []).map((c: any) => ({
          name: c.name || c.category || 'Other',
          value: c.count || c.value || 0
        }));
        setCategoryMix(mix);

        // Map top products
        const skus = (payload.topSKUs || []).map((s: any) => ({
          name: s.name || '',
          quantity: s.quantity || 0,
          revenue: s.revenue || 0
        }));
        setTopSKUs(skus);

        // Set insights
        setAiInsights(payload.aiInsights || []);
      }
    } catch (err: any) {
      toast.error('Failed to load live analytics dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Page Title & Refresh */}
      <div className="flex justify-between items-center bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div>
          <h2 className="font-heading font-extrabold text-base text-slate-800">Business Analytics</h2>
          <p className="text-slate-400 text-xs mt-0.5">Real-time statistics & business intelligence charts.</p>
        </div>
        <button
          onClick={loadData}
          className="p-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-500 rounded-xl transition-all"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {loading ? (
        <div className="text-center py-24 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <Loader2 className="h-10 w-10 animate-spin text-[#3B0FA0] mx-auto" />
          <p className="text-slate-400 text-xs mt-2">Computing charts & aggregation metrics...</p>
        </div>
      ) : (
        <>
          {/* Top KPI row */}
          <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            <MiniMetric
              icon={<TrendingUp className="h-5 w-5 text-emerald-600" />}
              label="Total Gross Revenue"
              value={formatINR(metrics.totalSales)}
              bg="bg-emerald-50"
            />
            <MiniMetric
              icon={<LineChartIcon className="h-5 w-5 text-[#3B0FA0]" />}
              label="Active SKUs in DB"
              value={`${metrics.activeProducts} items`}
              bg="bg-purple-50"
            />
            <MiniMetric
              icon={<PieChartIcon className="h-5 w-5 text-amber-600" />}
              label="Registered Customers"
              value={`${metrics.totalCustomers} profiles`}
              bg="bg-amber-50"
            />
            <MiniMetric
              icon={<Gauge className="h-5 w-5 text-blue-600" />}
              label="Tax Invoices Created"
              value={`${metrics.totalInvoices} bills`}
              bg="bg-blue-50"
            />
          </section>

          {/* Charts Row 1 */}
          <section className="grid gap-6 xl:grid-cols-2">
            <TopProductsBarChart data={topSKUs} />
            <RevenueAreaChart data={salesTrend} />
          </section>

          {/* Charts Row 2 & AI Forecasting Panel */}
          <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <CategoryPieChart data={categoryMix} />
            
            {/* AI Predictions */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-500 animate-pulse" />
                    AI Prediction Signals
                  </h3>
                  <p className="text-slate-450 text-xs mt-0.5">Automated signals regarding paint supply forecast.</p>
                </div>
                <span className="bg-purple-100 text-[#3B0FA0] text-[9px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Forecast
                </span>
              </div>

              <div className="space-y-4 flex-1 overflow-y-auto max-h-[280px]">
                {aiInsights.map((insight, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-150 p-4 rounded-xl flex gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-bold text-slate-850 text-xs">{insight.title || 'Signal Alert'}</h5>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{insight.description}</p>
                    </div>
                  </div>
                ))}
                {aiInsights.length === 0 && (
                  <p className="text-center text-slate-400 text-xs py-10">No stock forecasts available today.</p>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function MiniMetric({ icon, label, value, bg }: { icon: React.ReactNode; label: string; value: string; bg: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
      <div className={`h-10 w-10 ${bg} rounded-xl flex items-center justify-center`}>
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="font-heading font-extrabold text-lg text-slate-800 mt-1">{value}</p>
      </div>
    </div>
  );
}
