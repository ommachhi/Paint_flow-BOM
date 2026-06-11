import React, { useEffect, useState, useMemo } from 'react';
import {
  Search,
  FileText,
  Download,
  Printer,
  Calendar,
  Eye,
  Loader2,
  RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getBills } from '../api/bills';

interface BillItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  gstPercent: number;
  lineTotal: number;
}

interface Bill {
  _id: string;
  billNumber: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: 'Cash' | 'Card' | 'UPI' | 'Bank Transfer';
  subtotal: number;
  totalGST: number;
  totalDiscount: number;
  grandTotal: number;
  items: BillItem[];
  createdAt: string;
}

export default function Invoices() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);

  // Format Helper for Indian Currency
  const formatINR = (n: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(n || 0);
  };

  const fetchBills = async () => {
    setLoading(true);
    try {
      const res = await getBills();
      if (res.success) {
        setBills(res.data || []);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to fetch invoices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, []);

  // Filter bills
  const filteredBills = useMemo(() => {
    return bills.filter(b =>
      `${b.billNumber} ${b.customerName} ${b.customerPhone}`.toLowerCase().includes(search.toLowerCase())
    );
  }, [bills, search]);

  const handlePrint = (bill: Bill) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice ${bill.billNumber}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; color: #000; padding: 20px; font-size: 14px; }
            .header { text-align: center; margin-bottom: 20px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px dashed #000; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .totals { text-align: right; margin-top: 20px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>TAX INVOICE</h2>
            <h3>PaintFlow AI Solutions</h3>
            <p>GSTIN: 29AABCU9603R1ZV</p>
          </div>
          <div class="meta">
            <div>
              <p><strong>Customer:</strong> ${bill.customerName}</p>
              <p><strong>Phone:</strong> ${bill.customerPhone}</p>
            </div>
            <div>
              <p><strong>Bill No:</strong> ${bill.billNumber}</p>
              <p><strong>Date:</strong> ${new Date(bill.createdAt).toLocaleString('en-IN')}</p>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Qty</th>
                <th>Price</th>
                <th>GST</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${bill.items.map((item: any) => `
                <tr>
                  <td>${item.productName}</td>
                  <td>${item.quantity}</td>
                  <td>INR ${item.unitPrice}</td>
                  <td>${item.gstPercent}%</td>
                  <td>INR ${item.lineTotal}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="totals">
            <p>Subtotal: INR ${bill.subtotal}</p>
            <p>GST: INR ${bill.totalGST}</p>
            <p>Discount: INR ${bill.totalDiscount}</p>
            <p>Grand Total: INR ${bill.grandTotal}</p>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleDownloadPdf = (bill: Bill) => {
    const getBackendApi = () => {
      const savedBackend = localStorage.getItem('PF_BACKEND_URL');
      if (savedBackend) return savedBackend;
      const viteBase = import.meta.env.VITE_API_BASE_URL as string;
      if (viteBase) return viteBase;
      return `${window.location.origin}/api`;
    };
    const BASE = getBackendApi();
    window.open(`${BASE}/bills/${bill._id}/pdf`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Search and refresh tools */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Bill #, Customer Name or phone..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
          />
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
        </div>

        <button
          onClick={fetchBills}
          className="px-4 py-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-600 flex items-center gap-1.5 transition-all"
        >
          <RefreshCw className="h-4 w-4 text-slate-500" />
          Refresh Registry
        </button>
      </div>

      {/* Main List */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-[#3B0FA0] mx-auto" />
            <p className="text-slate-400 text-xs mt-2">Loading invoice archives...</p>
          </div>
        ) : filteredBills.length === 0 ? (
          <div className="text-center py-20 space-y-2">
            <FileText className="h-12 w-12 text-slate-350 mx-auto" />
            <p className="text-slate-400 text-xs">No invoices found matching your query.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                  <th className="px-5 py-3.5">Bill Number</th>
                  <th className="px-4 py-3.5">Date / Time</th>
                  <th className="px-4 py-3.5">Customer details</th>
                  <th className="px-3 py-3.5 text-center">Payment</th>
                  <th className="px-3 py-3.5 text-center">SKUs</th>
                  <th className="px-3 py-3.5 text-right">CGST+SGST</th>
                  <th className="px-4 py-3.5 text-right font-extrabold">Grand Total</th>
                  <th className="px-5 py-3.5 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredBills.map((bill) => (
                  <tr key={bill._id} className="hover:bg-slate-50/40">
                    <td className="px-5 py-4 font-bold text-slate-800">
                      {bill.billNumber}
                    </td>
                    <td className="px-4 py-4 text-slate-500 font-medium whitespace-nowrap">
                      {new Date(bill.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-bold text-slate-800">{bill.customerName}</p>
                      <span className="text-[10px] text-slate-400 font-medium block mt-0.5">{bill.customerPhone}</span>
                    </td>
                    <td className="px-3 py-4 text-center">
                      <span className="bg-purple-50 text-[#3B0FA0] text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider">
                        {bill.paymentMethod}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-center font-semibold text-slate-700">
                      {bill.items?.length || 0}
                    </td>
                    <td className="px-3 py-4 text-right text-slate-600 font-medium">
                      {formatINR(bill.totalGST)}
                    </td>
                    <td className="px-4 py-4 text-right font-extrabold text-slate-900">
                      {formatINR(bill.grandTotal)}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap space-x-1.5">
                      <button
                        onClick={() => setSelectedBill(bill)}
                        className="p-1.5 border border-slate-200 hover:bg-slate-100 rounded-lg text-slate-600 inline-flex items-center gap-1 transition-all"
                        title="View Details"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handlePrint(bill)}
                        className="p-1.5 border border-slate-200 hover:bg-slate-100 rounded-lg text-slate-600 inline-flex items-center gap-1 transition-all"
                        title="Print Invoice"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDownloadPdf(bill)}
                        className="p-1.5 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white rounded-lg inline-flex items-center gap-1 transition-all"
                        title="Download PDF Invoice"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bill Details Modal Drawer */}
      {selectedBill && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-start pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-heading font-extrabold text-base text-slate-800">Invoice: {selectedBill.billNumber}</h3>
                <p className="text-slate-400 text-xs mt-0.5">
                  Generated on {new Date(selectedBill.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePrint(selectedBill)}
                  className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-bold flex items-center gap-1"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
                <button
                  onClick={() => handleDownloadPdf(selectedBill)}
                  className="px-3 py-1.5 bg-[#3B0FA0] text-white hover:bg-[#5B21B6] rounded-lg text-xs font-bold flex items-center gap-1"
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </button>
              </div>
            </div>

            {/* Content info */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
              <div>
                <p className="text-slate-450 uppercase font-bold text-[9px] tracking-wider">Customer Name</p>
                <p className="font-bold text-slate-800 mt-0.5">{selectedBill.customerName}</p>
              </div>
              <div>
                <p className="text-slate-450 uppercase font-bold text-[9px] tracking-wider">Customer Mobile</p>
                <p className="font-bold text-slate-800 mt-0.5">{selectedBill.customerPhone}</p>
              </div>
            </div>

            {/* Items table */}
            <div className="overflow-x-auto max-h-[220px]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400 py-2">
                    <th>Product Spec</th>
                    <th className="text-center">Qty</th>
                    <th className="text-right">Unit Price</th>
                    <th className="text-right">GST %</th>
                    <th className="text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedBill.items.map((item, idx) => (
                    <tr key={idx} className="py-2.5">
                      <td className="py-2 font-bold text-slate-800">{item.productName}</td>
                      <td className="py-2 text-center font-bold text-slate-700">{item.quantity}</td>
                      <td className="py-2 text-right">{formatINR(item.unitPrice)}</td>
                      <td className="py-2 text-right">{item.gstPercent}%</td>
                      <td className="py-2 text-right font-extrabold text-slate-850">{formatINR(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Summary */}
            <div className="ml-auto max-w-xs border-t border-slate-150 pt-4 space-y-2 text-right text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal:</span>
                <span className="font-bold text-slate-800">{formatINR(selectedBill.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>GST Tax Value:</span>
                <span className="font-bold text-slate-800">{formatINR(selectedBill.totalGST)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Discount Applied:</span>
                <span className="font-bold text-slate-800">- {formatINR(selectedBill.totalDiscount)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-slate-900 border-t border-slate-200 pt-2">
                <span>Grand Total:</span>
                <span>{formatINR(selectedBill.grandTotal)}</span>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button
                onClick={() => setSelectedBill(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
