import React, { useEffect, useState } from 'react';
import {
  Download,
  Calendar,
  Layers,
  FileText,
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Loader2,
  RefreshCw,
  Award
} from 'lucide-react';
import toast from 'react-hot-toast';
import { reportsApi } from '../api/reports';

type TabType = 'Daily Sales' | 'Monthly Sales' | 'Product Stocks' | 'Overall Revenue';

export default function Reports() {
  const [activeTab, setActiveTab] = useState<TabType>('Daily Sales');
  const [loading, setLoading] = useState(true);

  // Loaded Data
  const [dailyData, setDailyData] = useState<any[]>([]);
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [productsData, setProductsData] = useState<any[]>([]);
  const [revenueData, setRevenueData] = useState<any | null>(null);

  // Format Helper for Indian Currency
  const formatINR = (n: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(n || 0);
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const [daily, monthly, products, rev] = await Promise.all([
        reportsApi.daily(),
        reportsApi.monthly(),
        reportsApi.products(),
        reportsApi.revenue()
      ]);

      setDailyData(daily || []);
      setMonthlyData(monthly || []);
      setProductsData(products || []);
      setRevenueData(rev || null);
    } catch (err: any) {
      toast.error('Failed to load real-time database reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // CSV Exporter Helper
  const handleExport = () => {
    let exportData: any[] = [];
    let filename = '';

    if (activeTab === 'Daily Sales') {
      exportData = dailyData.map(d => ({ Date: d.day, 'Revenue (INR)': d.revenue }));
      filename = 'daily_sales_report.csv';
    } else if (activeTab === 'Monthly Sales') {
      exportData = monthlyData.map(m => ({ Month: m.month, 'Revenue (INR)': m.revenue }));
      filename = 'monthly_sales_report.csv';
    } else if (activeTab === 'Product Stocks') {
      exportData = productsData.map(p => ({ 'Product Name': p.name, 'Stock Count': p.stock, 'Inventory Value (INR)': p.value }));
      filename = 'product_stock_report.csv';
    } else if (activeTab === 'Overall Revenue') {
      if (revenueData) {
        exportData = [
          { Metric: 'Total Cumulative Revenue', Value: revenueData.revenue },
          { Metric: 'Average Invoice Value', Value: revenueData.averageBill },
          { Metric: 'Total Invoices Count', Value: revenueData.bills }
        ];
      }
      filename = 'revenue_summary_report.csv';
    }

    if (exportData.length === 0) {
      toast.error('No data available to export');
      return;
    }

    // Generate CSV string
    const headers = Object.keys(exportData[0]).join(',');
    const rows = exportData.map(row =>
      Object.values(row).map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);

    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Successfully exported ${filename}`);
  };

  return (
    <div className="space-y-6">
      {/* Top filter tabs bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {(['Daily Sales', 'Monthly Sales', 'Product Stocks', 'Overall Revenue'] as TabType[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab
                  ? 'bg-[#3B0FA0] text-white shadow-md'
                  : 'bg-slate-50 border border-slate-200 text-slate-655 hover:bg-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchReports}
            className="p-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-500 rounded-xl transition-all"
            title="Refresh database metrics"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={handleExport}
            disabled={loading}
            className="px-4 py-2.5 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm shadow-purple-900/10 transition-all disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-24 bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
          <Loader2 className="h-10 w-10 animate-spin text-[#3B0FA0] mx-auto" />
          <p className="text-slate-400 text-xs mt-2">Compiling real-time business reports...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Metrics summary dependent on selected tab */}
          {activeTab === 'Overall Revenue' && revenueData && (
            <section className="grid gap-6 md:grid-cols-3">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
                <div className="h-10 w-10 bg-purple-50 rounded-xl flex items-center justify-center text-[#3B0FA0]">
                  <DollarSign className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Revenue</p>
                  <p className="font-heading font-extrabold text-xl text-slate-800 mt-1">{formatINR(revenueData.revenue)}</p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
                <div className="h-10 w-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Average Bill Size</p>
                  <p className="font-heading font-extrabold text-xl text-slate-800 mt-1">{formatINR(revenueData.averageBill)}</p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
                <div className="h-10 w-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Orders/Bills</p>
                  <p className="font-heading font-extrabold text-xl text-slate-800 mt-1">{revenueData.bills}</p>
                </div>
              </div>
            </section>
          )}

          {/* Details Tables */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
            <h3 className="font-heading font-extrabold text-sm text-slate-800 mb-4">{activeTab} Details</h3>

            {activeTab === 'Daily Sales' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                      <th className="px-4 py-3">Reporting Day</th>
                      <th className="px-4 py-3 text-right">Daily Revenue (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {dailyData.map((d, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/30">
                        <td className="px-4 py-3.5 font-bold text-slate-700 flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-slate-400" />
                          {new Date(d.day).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
                        </td>
                        <td className="px-4 py-3.5 text-right font-extrabold text-slate-900">{formatINR(d.revenue)}</td>
                      </tr>
                    ))}
                    {dailyData.length === 0 && (
                      <tr>
                        <td colSpan={2} className="text-center text-slate-400 py-10">No daily sales logs found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'Monthly Sales' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                      <th className="px-4 py-3">Reporting Month</th>
                      <th className="px-4 py-3 text-right">Monthly Revenue (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {monthlyData.map((m, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/30">
                        <td className="px-4 py-3.5 font-bold text-slate-700">
                          {new Date(m.month + '-01').toLocaleDateString('en-IN', { year: 'numeric', month: 'long' })}
                        </td>
                        <td className="px-4 py-3.5 text-right font-extrabold text-slate-900">{formatINR(m.revenue)}</td>
                      </tr>
                    ))}
                    {monthlyData.length === 0 && (
                      <tr>
                        <td colSpan={2} className="text-center text-slate-400 py-10">No monthly sales logs found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'Product Stocks' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                      <th className="px-4 py-3">Paint Product Name</th>
                      <th className="px-4 py-3 text-center">Remaining Stock</th>
                      <th className="px-4 py-3 text-right">Inventory Asset Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {productsData.map((p, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/30">
                        <td className="px-4 py-3.5 font-bold text-slate-800">{p.name}</td>
                        <td className="px-4 py-3.5 text-center font-bold text-slate-600">{p.stock} units</td>
                        <td className="px-4 py-3.5 text-right font-extrabold text-slate-900">{formatINR(p.value)}</td>
                      </tr>
                    ))}
                    {productsData.length === 0 && (
                      <tr>
                        <td colSpan={3} className="text-center text-slate-400 py-10">No paint SKUs in stock.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'Overall Revenue' && revenueData && (
              <div className="space-y-4 max-w-lg">
                <div className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-150">
                  <span className="text-xs text-slate-500 font-bold">Total Lifetime Revenue:</span>
                  <span className="text-sm font-extrabold text-[#3B0FA0]">{formatINR(revenueData.revenue)}</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-150">
                  <span className="text-xs text-slate-500 font-bold">Average Invoice Size:</span>
                  <span className="text-sm font-extrabold text-slate-800">{formatINR(revenueData.averageBill)}</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-150">
                  <span className="text-xs text-slate-500 font-bold">Total Invoices Dispatched:</span>
                  <span className="text-sm font-extrabold text-slate-800">{revenueData.bills} bills</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
