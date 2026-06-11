import React, { useEffect, useState, useMemo } from 'react';
import {
  PlusCircle,
  MinusCircle,
  Filter,
  Loader2,
  Calendar,
  Layers,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getProducts } from '../api/products';
import { getLogs, inventoryApi } from '../api/inventory';

interface InventoryLog {
  _id: string;
  productId: {
    _id: string;
    name: string;
    brand: string;
  } | null;
  productName: string;
  transactionType: 'IN' | 'OUT' | 'ADJUSTMENT';
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  createdAt: string;
}

export default function Inventory() {
  // Data States
  const [logs, setLogs] = useState<InventoryLog[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  
  // Loading & Modals
  const [loading, setLoading] = useState(true);
  const [actionType, setActionType] = useState<'IN' | 'OUT' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields
  const [selectedProductId, setSelectedProductId] = useState('');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('');

  // Filters
  const [typeFilter, setTypeFilter] = useState<'All' | 'IN' | 'OUT'>('All');
  const [productFilter, setProductFilter] = useState('All');

  // Format Helper
  const formatINR = (n: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(n || 0);
  };

  // 1. Fetch Logs and Products
  const loadData = async () => {
    setLoading(true);
    try {
      const [logsRes, prodRes] = await Promise.all([
        getLogs(),
        getProducts({ limit: 100 })
      ]);

      if (logsRes.success) {
        setLogs(logsRes.data || []);
      }
      if (prodRes.success) {
        const prodList = prodRes.data.products || [];
        setProducts(prodList);
        if (prodList.length > 0) {
          setSelectedProductId(prodList[0]._id);
        }
      }
    } catch (err: any) {
      toast.error('Failed to load inventory logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 2. Compute dynamic stats from catalog products
  const stats = useMemo(() => {
    const totalSkus = products.length;
    const totalValue = products.reduce((sum, p) => sum + (p.price || 0) * (p.stock || 0), 0);
    const lowStockCount = products.filter(p => p.stock <= (p.lowStockThreshold || 10)).length;
    return { totalSkus, totalValue, lowStockCount };
  }, [products]);

  // 3. Filtered logs
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesType = typeFilter === 'All' || log.transactionType === typeFilter;
      const logProdId = log.productId?._id || '';
      const matchesProduct = productFilter === 'All' || logProdId === productFilter;
      return matchesType && matchesProduct;
    });
  }, [logs, typeFilter, productFilter]);

  // 4. Save stock adjustment
  const handleAdjustmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedQty = parseInt(qty);
    if (!selectedProductId || isNaN(parsedQty) || parsedQty <= 0) {
      toast.error('Please enter a valid product and positive quantity');
      return;
    }

    setSubmitting(true);
    try {
      let res;
      const payload = {
        productId: selectedProductId,
        quantity: parsedQty,
        reason: reason.trim() || `Manual stock ${actionType?.toLowerCase()}`
      };

      if (actionType === 'IN') {
        res = await inventoryApi.stockIn(payload);
      } else {
        res = await inventoryApi.stockOut(payload);
      }

      toast.success('Stock level adjusted successfully!');
      setActionType(null);
      setQty('');
      setReason('');
      
      // Reload logs and product stats
      await loadData();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message || 'Failed to adjust stock level';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stat Summary Cards */}
      <section className="grid gap-6 md:grid-cols-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 bg-purple-50 rounded-xl flex items-center justify-center text-[#3B0FA0]">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Catalog SKUs</p>
            <p className="font-heading font-extrabold text-xl text-slate-800 mt-1">{stats.totalSkus}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Inventory Value</p>
            <p className="font-heading font-extrabold text-xl text-slate-800 mt-1">{formatINR(stats.totalValue)}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${
            stats.lowStockCount > 0 ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-400'
          }`}>
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Low Stock Products</p>
            <p className="font-heading font-extrabold text-xl text-slate-800 mt-1">{stats.lowStockCount}</p>
          </div>
        </div>
      </section>

      {/* Primary Actions bar */}
      <div className="flex gap-3">
        <button
          onClick={() => {
            setActionType('IN');
            if (products.length > 0) setSelectedProductId(products[0]._id);
          }}
          className="px-5 py-2.5 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm shadow-purple-900/10 transition-all"
        >
          <PlusCircle className="h-4 w-4" />
          Restock Inwards
        </button>
        <button
          onClick={() => {
            setActionType('OUT');
            if (products.length > 0) setSelectedProductId(products[0]._id);
          }}
          className="px-5 py-2.5 bg-slate-850 hover:bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
        >
          <MinusCircle className="h-4 w-4" />
          Dispatch Outwards
        </button>
      </div>

      {/* Log list with filters */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-heading font-extrabold text-sm text-slate-800">Transaction Logs</h3>
            <p className="text-slate-400 text-xs mt-0.5">Audit history of all inward and outward inventory changes.</p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="bg-transparent text-xs font-bold text-slate-600 outline-none cursor-pointer"
              >
                <option value="All">All Types</option>
                <option value="IN">Restock Inward</option>
                <option value="OUT">Dispatch Outward</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <select
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-600 outline-none cursor-pointer max-w-[200px]"
              >
                <option value="All">All Paint Products</option>
                {products.map(p => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Logs Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-[#3B0FA0] mx-auto" />
              <p className="text-slate-400 text-xs mt-2">Loading transactions...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <p className="text-center text-slate-400 text-xs py-10">No stock history matches your filter.</p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Product Spec</th>
                  <th className="px-3 py-3 text-center">Type</th>
                  <th className="px-3 py-3 text-center">Qty</th>
                  <th className="px-4 py-3">Audit Reason</th>
                  <th className="px-3 py-3 text-right">Before</th>
                  <th className="px-4 py-3 text-right">After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/40">
                    <td className="px-4 py-3.5 text-slate-500 font-medium whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-800">{log.productName}</p>
                      <span className="text-[9px] text-slate-400 block mt-0.5">
                        {log.productId?.brand || 'Other Brand'}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <span className={`inline-flex items-center gap-1 text-[9px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                        log.transactionType === 'IN'
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-amber-50 text-amber-600'
                      }`}>
                        {log.transactionType === 'IN' ? (
                          <>
                            <ArrowUpRight className="h-3 w-3" />
                            Inward
                          </>
                        ) : (
                          <>
                            <ArrowDownLeft className="h-3 w-3" />
                            Outward
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-center font-bold text-slate-700">
                      {log.quantity}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium">
                      {log.reason}
                    </td>
                    <td className="px-3 py-3.5 text-right font-medium text-slate-400">
                      {log.previousStock}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-slate-800">
                      {log.newStock}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Adjust Modal dialog */}
      {actionType && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div>
              <h3 className="font-heading font-extrabold text-base text-slate-800">
                Log Stock {actionType === 'IN' ? 'Inward Entry' : 'Outward Dispatch'}
              </h3>
              <p className="text-slate-400 text-xs mt-0.5">
                Record manual stock adjustments for audit trail logging.
              </p>
            </div>

            <form onSubmit={handleAdjustmentSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Product SKU</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-750 outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650"
                >
                  {products.map(p => (
                    <option key={p._id} value={p._id}>{p.name} ({p.brand}) - Current: {p.stock}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Adjust Quantity</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="e.g. 10"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Adjustment Reason</label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Received shipment #104 / damaged delivery replacement"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActionType(null)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-500 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Adjust Level
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
