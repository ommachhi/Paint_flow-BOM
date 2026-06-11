import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Upload,
  Camera,
  Loader2,
  Printer,
  Download,
  CheckCircle,
  AlertTriangle,
  QrCode,
  Sparkles,
  Calculator
} from 'lucide-react';
import toast from 'react-hot-toast';
import client from '../api/client';
import { getProducts, getProduct } from '../api/products';
import { createBill } from '../api/bills';
import ProductImage from '../components/ProductImage';
import ProductScanner from '../components/scanner/ProductScanner';
import { CartContext } from '../context/CartContext';
import { QRCodeSVG } from 'qrcode.react';
import { createSession, resetSession } from '../api/scanner';

interface CartItem {
  productId: string;
  name: string;
  brand: string;
  size: string;
  price: number; // Editable Unit Price (excluding GST)
  quantity: number;
  discountPercent: number; // Editable Discount %
  gst: number; // GST rate, e.g., 18
  imageUrl?: string;
}

export default function Billing() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Cart & Customer States
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Card' | 'UPI' | 'Bank Transfer'>('UPI');
  const [flatDiscount, setFlatDiscount] = useState(0); // Flat rupee discount on overall bill

  // Search & Catalog States
  const [search, setSearch] = useState('');
  const [catalogProducts, setCatalogProducts] = useState<any[]>([]);
  const [searchingCatalog, setSearchingCatalog] = useState(false);

  // Invoice Result States
  const [createdBill, setCreatedBill] = useState<any | null>(null);
  const [submittingBill, setSubmittingBill] = useState(false);

  // QR Mobile Scanner States
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const pollingRef = useRef(false);

  // Mobile scan confirmation dialog states
  const [showScannerDialog, setShowScannerDialog] = useState(false);
  const [scannedMatches, setScannedMatches] = useState<any[]>([]);
  const [selectedScanMatch, setSelectedScanMatch] = useState<any | null>(null);
  const [scannerDialogConfidence, setScannerDialogConfidence] = useState(0);

  const UPLOADS_BASE = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:5000';
  const getImageUrl = (imagePath: string | undefined) => {
    if (!imagePath) return '';
    if (imagePath.startsWith('http')) return imagePath;
    const path = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
    return path.startsWith('/uploads/') ? `${UPLOADS_BASE}${path}` : `${UPLOADS_BASE}/uploads${path}`;
  };

  // Format helper for Indian Currency
  const formatINR = (n: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(n || 0);
  };

  // 1. Fetch catalog products on mount for search selection
  const fetchCatalog = async (searchTerm: string) => {
    setSearchingCatalog(true);
    try {
      const res = await getProducts({ search: searchTerm.trim(), limit: 10 });
      if (res.success) {
        setCatalogProducts(res.data.products || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSearchingCatalog(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCatalog(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const addProductToCart = (prod: any) => {
    try {
      const pId = prod._id || prod.productId;
      if (!pId) {
        toast.error('Invalid product data');
        return;
      }
      
      let finalImg = '';
      if (prod.imageUrl && typeof prod.imageUrl === 'string') {
        finalImg = prod.imageUrl;
      } else if (prod.image && typeof prod.image === 'string') {
        finalImg = prod.image;
      }

      if (finalImg && !finalImg.startsWith('http')) {
        if (!finalImg.startsWith('/')) finalImg = `/${finalImg}`;
        if (!finalImg.startsWith('/uploads/')) {
          finalImg = finalImg.replace(/^\/?(products\/.*)/, '/uploads/$1');
        }
      }

      setCart((prev) => {
        const existing = prev.find(item => item.productId === pId);
        if (existing) {
          return prev.map(item =>
            item.productId === pId ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
        return [
          ...prev,
          {
            productId: pId,
            name: prod.name || 'Unknown',
            brand: prod.brand || 'Other',
            size: prod.size || 'Other',
            price: Number(prod.price) || 0,
            quantity: 1,
            discountPercent: 0,
            gst: Number(prod.gst) || 18,
            imageUrl: finalImg
          }
        ];
      });
      
      const alreadyExists = cart.some(item => item.productId === pId);
      if (alreadyExists) {
        toast.success(`Incremented quantity for ${prod.name}`);
      } else {
        toast.success(`Added ${prod.name} to cart`);
      }
    } catch (err: any) {
      console.error('Error adding product to cart:', err);
      toast.error('Failed to add product');
    }
  };

  // 3. Listen to URL param to add product automatically (e.g. ?add=123)
  useEffect(() => {
    const addId = searchParams.get('add');
    if (addId) {
      getProduct(addId)
        .then((res) => {
          if (res.success && res.data) {
            addProductToCart(res.data);
          }
        })
        .catch(console.error);

      // Clean query
      searchParams.delete('add');
      setSearchParams(searchParams);
    }
  }, [searchParams]);

  // 4. Create and Poll QR Session
  const initQrSession = async () => {
    try {
      const res = await createSession();
      if (res.success && res.data) {
        setSessionId(res.data.sessionId);
        
        let ip = res.data.localIp || 'localhost';
        const currentHost = window.location.hostname;
        if (currentHost !== 'localhost' && currentHost !== '127.0.0.1') {
          ip = currentHost;
        }

        const localQrUrl = `http://${ip}:${window.location.port}/scanner/${res.data.sessionId}`;
        setQrCodeUrl(localQrUrl);
      }
    } catch (err) {
      console.error('Failed to initialize mobile QR scanner session', err);
    }
  };

  useEffect(() => {
    initQrSession();
  }, []);

  // Polling interval for mobile QR scanning
  useEffect(() => {
    if (!sessionId) return;

    const interval = setInterval(async () => {
      if (pollingRef.current) return;
      pollingRef.current = true;

      try {
        const res = await client.get(`/scanner/${sessionId}`);
        if (res.data?.success && res.data.data) {
          const session = res.data.data;
          
          if (session.status === 'completed') {
            const matches = session.matchResult?.topMatches || [];
            const confidence = session.matchResult?.confidence || 0;

            if (matches.length > 0) {
              const topMatch = matches[0];
              if (topMatch.exactBarcodeMatch) {
                addProductToCart(topMatch);
                toast.success(`[Mobile Scan] Barcode Match Found! Added ${topMatch.name} to bill.`);
              } else {
                setScannedMatches(matches);
                setSelectedScanMatch(topMatch);
                setScannerDialogConfidence(confidence);
                setShowScannerDialog(true);
                toast.success(`[Mobile Scan] Received scan data (${confidence}% match)`);
              }
            } else {
              toast.error('[Mobile Scan] No matches found. Please try a clearer scan.');
            }

            // Reset the session status back to pending immediately on the backend
            // to prevent multiple poll iterations from processing the same match
            try {
              await resetSession(sessionId);
            } catch (resetErr) {
              console.error('Failed to reset scanner session:', resetErr);
            }
          }
        }
      } catch (err) {
        console.error('Error polling scanner session', err);
      } finally {
        pollingRef.current = false;
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [sessionId]);

  // 6. Calculations
  const cartSummary = useMemo(() => {
    let rawSubtotal = 0;
    let totalGstAmount = 0;
    let totalDiscountAmount = 0;

    cart.forEach(item => {
      const itemSubtotal = item.price * item.quantity;
      const discountAmount = (itemSubtotal * item.discountPercent) / 100;
      const taxableAmount = itemSubtotal - discountAmount;
      const gstAmount = (taxableAmount * item.gst) / 100;

      rawSubtotal += itemSubtotal;
      totalDiscountAmount += discountAmount;
      totalGstAmount += gstAmount;
    });

    const netTaxable = rawSubtotal - totalDiscountAmount;
    const finalGrandTotal = Math.max(0, netTaxable + totalGstAmount - flatDiscount);

    return {
      subtotal: rawSubtotal,
      discount: totalDiscountAmount + flatDiscount,
      gst: totalGstAmount,
      grandTotal: finalGrandTotal
    };
  }, [cart, flatDiscount]);

  // 7. Cart update handlers
  const updateQty = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.productId === id) {
        return { ...item, quantity: Math.max(1, item.quantity + delta) };
      }
      return item;
    }));
  };

  const updatePrice = (id: string, rate: number) => {
    setCart(prev => prev.map(item => {
      if (item.productId === id) {
        return { ...item, price: Math.max(0, rate) };
      }
      return item;
    }));
  };

  const updateDiscount = (id: string, percent: number) => {
    setCart(prev => prev.map(item => {
      if (item.productId === id) {
        return { ...item, discountPercent: Math.max(0, Math.min(100, percent)) };
      }
      return item;
    }));
  };

  const removeItem = (id: string) => {
    setCart(prev => prev.filter(item => item.productId !== id));
    toast.success('Item removed from cart');
  };

  // 8. Filtered catalog search (now powered by server-side search)
  const filteredProducts = search.trim() ? catalogProducts : [];

  // 9. Save checkout bill
  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error('Customer Details (Name and Mobile) are required');
      return;
    }

    setSubmittingBill(true);
    try {
      const payload = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        paymentMethod,
        totalDiscount: cartSummary.discount, // total calculated discount
        items: cart.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.price,
          gstPercent: item.gst
        }))
      };

      const res = await createBill(payload);
      if (res.success) {
        setCreatedBill(res.data);
        toast.success(`Bill generated successfully!`);
        setCart([]); // Clear cart
      } else {
        toast.error(res.error || 'Failed to checkout');
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred during checkout');
    } finally {
      setSubmittingBill(false);
    }
  };

  // Confirm mobile scan selection
  const handleConfirmMobileScan = () => {
    if (!selectedScanMatch) return;
    getProduct(selectedScanMatch.productId)
      .then((res) => {
        if (res.success && res.data) {
          addProductToCart(res.data);
        }
      })
      .catch((err) => {
        console.error('Failed to retrieve matched product details:', err);
      });
    setShowScannerDialog(false);
    setScannedMatches([]);
    setSelectedScanMatch(null);
  };

  // 10. Trigger Print Window
  const handlePrint = () => {
    if (!createdBill) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    // simple professional printable layout
    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice ${createdBill.billNumber}</title>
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
              <p><strong>Customer:</strong> ${createdBill.customerName}</p>
              <p><strong>Phone:</strong> ${createdBill.customerPhone}</p>
            </div>
            <div>
              <p><strong>Bill No:</strong> ${createdBill.billNumber}</p>
              <p><strong>Date:</strong> ${new Date(createdBill.createdAt).toLocaleString('en-IN')}</p>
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
              ${createdBill.items.map((item: any) => `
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
            <p>Subtotal: INR ${createdBill.subtotal}</p>
            <p>GST: INR ${createdBill.totalGST}</p>
            <p>Discount: INR ${createdBill.totalDiscount}</p>
            <p>Grand Total: INR ${createdBill.grandTotal}</p>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // 11. Call Backend Download PDF Kit PDF
  const handleDownloadPdf = () => {
    if (!createdBill) return;
    const getBackendApi = () => {
      const savedBackend = localStorage.getItem('PF_BACKEND_URL');
      if (savedBackend) return savedBackend;
      const viteBase = import.meta.env.VITE_API_BASE_URL as string;
      if (viteBase) return viteBase;
      return `${window.location.origin}/api`;
    };
    const BASE = getBackendApi();
    window.open(`${BASE}/bills/${createdBill._id}/pdf`, '_blank');
  };

  const cartContextValue = {
    addToCart: (item: any) => {
      addProductToCart({
        _id: item.productId,
        name: item.name,
        brand: item.brand || 'Other',
        size: item.size || 'Other',
        price: item.price || 0,
        gst: item.gst ?? 18,
        imageUrl: item.image
      });
    }
  };

  return (
    <CartContext.Provider value={cartContextValue}>
      <div className="space-y-6">
      {/* Search and Cart columns */}
      <section className="grid gap-6 grid-cols-1 xl:grid-cols-12">
        
        {/* Left Col: Search & Add (5 Columns) */}
        <div className="xl:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-heading font-extrabold text-sm text-slate-800">Add Items</h3>
            </div>

            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search catalog by name, brand..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
              />
              <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
            </div>

            {/* Catalog search suggestions */}
            <div className="mt-4 space-y-2">
              {filteredProducts.map(prod => (
                <div key={prod._id} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-150 rounded-xl">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductImage imageUrl={prod.imageUrl} name={prod.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-850 truncate">{prod.name}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{prod.brand} · {formatINR(prod.price)}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => addProductToCart(prod)}
                    className="p-1.5 bg-purple-900 text-white text-[10px] font-bold rounded-lg hover:bg-purple-950 transition-all"
                  >
                    Add
                  </button>
                </div>
              ))}
              {search.trim() && filteredProducts.length === 0 && (
                <p className="text-[10px] text-slate-400 text-center py-2">No matching products.</p>
              )}
            </div>
          </div>

          {/* Live Paint Can Scanner Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="font-heading font-extrabold text-sm text-slate-800 mb-4 flex items-center gap-2">
              <Camera className="h-4 w-4 text-[#3B0FA0]" />
              Live Paint Can Scanner
            </h3>
            <ProductScanner />
          </div>

          {/* QR Scan linked mobile card */}
          <div className="bg-[#1E0A5C] text-white rounded-2xl p-6 shadow-md text-center flex flex-col items-center justify-center space-y-4">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-200">
              <QrCode className="h-4 w-4" />
              <span>Link Smart Scanner</span>
            </div>
            {qrCodeUrl ? (
              <div className="bg-white p-3 rounded-2xl shadow-inner">
                <QRCodeSVG value={qrCodeUrl} size={130} />
              </div>
            ) : (
              <div className="h-32 w-32 bg-purple-950/40 rounded-2xl flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
              </div>
            )}
            <div>
              <h5 className="font-heading font-extrabold text-xs">Scan QR with Mobile Phone</h5>
              <p className="text-[10px] text-purple-300 mt-0.5 max-w-[200px] mx-auto">
                Scan this QR code with your mobile phone camera to scan products on the go.
              </p>
            </div>
          </div>
        </div>

        {/* Right Col: Bill Cart Table (8 Columns) */}
        <div className="xl:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-heading font-extrabold text-base text-slate-800">Checkout Cart</h3>
                <p className="text-slate-400 text-xs mt-0.5">Itemized calculations matching tax guidelines.</p>
              </div>
              <span className="bg-purple-50 text-[#3B0FA0] text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                {cart.length} SKUs added
              </span>
            </div>

            {/* Cart Table */}
            <div className="overflow-x-auto min-h-[220px]">
              {cart.length === 0 ? (
                <div className="text-center py-14 space-y-3">
                  <Calculator className="h-10 w-10 text-slate-300 mx-auto" />
                  <p className="text-slate-450 text-xs">Checkout cart is empty. Scan barcodes or search above.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                      <th className="px-3 py-3 w-16 text-center">Image</th>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-3 py-3 text-center">Qty</th>
                      <th className="px-3 py-3 w-28 text-right">Price (₹)</th>
                      <th className="px-3 py-3 w-20 text-center">GST</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-2 py-3 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {cart.map((item) => {
                      const baseVal = item.price * item.quantity;
                      const discVal = (baseVal * item.discountPercent) / 100;
                      const taxable = baseVal - discVal;
                      const taxVal = (taxable * item.gst) / 100;
                      const totalRow = taxable + taxVal;

                      return (
                        <tr key={item.productId} className="hover:bg-slate-50/40">
                          <td className="px-3 py-3.5 text-center">
                            <div className="flex justify-center">
                              <ProductImage imageUrl={item.imageUrl} name={item.name} size="sm" />
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-slate-800">{item.name}</p>
                            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                              Brand: {item.brand} | Size: {item.size}
                            </span>
                          </td>
                          <td className="px-3 py-3.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => updateQty(item.productId, -1)}
                                className="p-1 border border-slate-200 hover:bg-slate-50 rounded"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="font-bold text-slate-800 w-6 text-center">{item.quantity}</span>
                              <button
                                onClick={() => updateQty(item.productId, 1)}
                                className="p-1 border border-slate-200 hover:bg-slate-50 rounded"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            <div className="flex flex-col items-end gap-1">
                              <input
                                type="number"
                                min="0"
                                value={item.price}
                                onChange={(e) => updatePrice(item.productId, Number(e.target.value))}
                                className="w-20 px-2 py-1 text-right bg-slate-50 border border-slate-200 rounded font-bold"
                              />
                              <div className="flex items-center gap-1">
                                <span className="text-[9px] text-slate-400">Disc%:</span>
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.discountPercent}
                                  onChange={(e) => updateDiscount(item.productId, Number(e.target.value))}
                                  className="w-10 px-1 py-0.5 text-center bg-slate-50 border border-slate-200 rounded text-[10px]"
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3.5 text-center">
                            <span className="font-semibold text-slate-650 block">{item.gst}%</span>
                            <span className="text-[9px] text-slate-400 font-medium block mt-0.5">
                              ({formatINR(taxVal)})
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right font-extrabold text-slate-800">
                            {formatINR(totalRow)}
                          </td>
                          <td className="px-2 py-3.5 text-center">
                            <button
                              onClick={() => removeItem(item.productId)}
                              className="text-red-500 hover:bg-red-50 p-1 rounded"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Customer Details Form */}
            <div className="grid gap-4 md:grid-cols-3 mt-6 pt-6 border-t border-slate-100">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Customer Mobile *</label>
                <input
                  type="text"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e: any) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2"
                >
                  <option value="UPI">UPI / QR Code</option>
                  <option value="Cash">Cash payment</option>
                  <option value="Card">Credit/Debit Card</option>
                  <option value="Bank Transfer">Bank Wire Transfer</option>
                </select>
              </div>
            </div>

            {/* Bill Summary totals */}
            <div className="grid md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-slate-100 items-start">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Overall Bill Discount (₹)</label>
                <input
                  type="number"
                  value={flatDiscount || ''}
                  onChange={(e) => setFlatDiscount(Number(e.target.value) || 0)}
                  placeholder="Flat rupee reduction"
                  className="w-36 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                />
              </div>

              <div className="bg-slate-50 border border-slate-150 p-5 rounded-2xl space-y-2 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal:</span>
                  <span className="font-semibold">{formatINR(cartSummary.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Taxable Discount:</span>
                  <span className="font-semibold text-red-600">- {formatINR(cartSummary.discount)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>CGST & SGST (GST):</span>
                  <span className="font-semibold">{formatINR(cartSummary.gst)}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-slate-800 pt-2 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span>{formatINR(cartSummary.grandTotal)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-slate-150/60">
              <button
                type="button"
                onClick={() => setCart([])}
                className="px-5 py-2.5 border border-slate-250 hover:bg-slate-50 text-slate-500 rounded-xl text-xs font-bold transition-all"
              >
                Clear Cart
              </button>
              <button
                onClick={handleCheckout}
                disabled={submittingBill}
                className="px-6 py-2.5 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold text-xs rounded-xl shadow-md shadow-purple-900/10 flex items-center gap-2 transition-all disabled:opacity-50"
              >
                {submittingBill && <Loader2 className="h-4 w-4 animate-spin" />}
                Checkout Invoice
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Invoice success preview drawer/card */}
      {createdBill && (
        <section className="bg-white border-2 border-purple-100 rounded-3xl p-8 shadow-md">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-8 w-8 text-emerald-500" />
              <div>
                <h4 className="font-heading font-extrabold text-base text-slate-800">Invoice Created: {createdBill.billNumber}</h4>
                <p className="text-slate-400 text-xs mt-0.5">Printed at {new Date(createdBill.createdAt).toLocaleTimeString('en-IN')}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handlePrint}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Printer className="h-4 w-4" />
                Print Bill
              </button>
              <button
                onClick={handleDownloadPdf}
                className="px-4 py-2 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm shadow-purple-900/10 transition-all"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </button>
            </div>
          </div>

          {/* Simple Tax Invoice Structure */}
          <div className="p-6 bg-slate-50/50 border border-slate-150 rounded-2xl mt-6 space-y-6 text-slate-800 text-xs">
            <div className="flex justify-between items-start">
              <div>
                <h5 className="text-sm font-heading font-extrabold text-purple-950">PaintFlow AI Solutions</h5>
                <p className="text-[10px] text-slate-400 mt-0.5">GSTIN: 29AABCU9603R1ZV</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-slate-700">{createdBill.billNumber}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Date: {new Date(createdBill.createdAt).toLocaleDateString('en-IN')}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-b border-slate-200/60 py-4">
              <div>
                <span className="text-[10px] text-slate-450 uppercase font-bold tracking-wide">Customer Name</span>
                <p className="font-bold text-slate-800 mt-0.5">{createdBill.customerName}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-450 uppercase font-bold tracking-wide">Customer Mobile</span>
                <p className="font-bold text-slate-850 mt-0.5">{createdBill.customerPhone}</p>
              </div>
            </div>

            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold uppercase text-slate-450 pb-2">
                  <th className="w-12 text-center pb-2">Image</th>
                  <th className="pb-2">Product</th>
                  <th className="text-center pb-2">Qty</th>
                  <th className="text-right pb-2">Unit Price</th>
                  <th className="text-right pb-2">GST %</th>
                  <th className="text-right pb-2">Row Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {createdBill.items.map((item: any, idx: number) => (
                  <tr key={idx} className="py-2.5">
                    <td className="py-2 text-center flex justify-center mt-1">
                      <ProductImage imageUrl={item.imageUrl} name={item.productName} size="sm" />
                    </td>
                    <td className="py-2 font-semibold text-slate-800">
                      {item.productName}
                      <span className="block text-[10px] text-slate-400 font-normal">{item.brand}</span>
                    </td>
                    <td className="py-2 text-center">{item.quantity}</td>
                    <td className="py-2 text-right">{formatINR(item.unitPrice)}</td>
                    <td className="py-2 text-right">{item.gstPercent}%</td>
                    <td className="py-2 text-right font-bold">{formatINR(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="ml-auto max-w-sm border-t border-slate-200 pt-4 space-y-2 text-right">
              <p className="text-slate-500">Subtotal: <span className="font-semibold text-slate-800">{formatINR(createdBill.subtotal)}</span></p>
              <p className="text-slate-500">GST Collected: <span className="font-semibold text-slate-800">{formatINR(createdBill.totalGST)}</span></p>
              <p className="text-slate-500">Discount Applied: <span className="font-semibold text-slate-800">{formatINR(createdBill.totalDiscount)}</span></p>
              <p className="text-sm font-extrabold text-slate-900 border-t border-dashed border-slate-200 pt-2">
                Grand Total: {formatINR(createdBill.grandTotal)}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Mobile scanner verification dialog */}
      {showScannerDialog && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            
            {/* Header Status */}
            {scannerDialogConfidence >= 90 ? (
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-xs font-extrabold text-emerald-800 uppercase tracking-wider">Mobile Product Recognized</span>
                <span className="ml-auto bg-emerald-100 text-emerald-900 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  High Confidence
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 animate-pulse" />
                <span className="text-xs font-extrabold text-amber-800 uppercase tracking-wider">Verify Mobile Matches</span>
                <span className="ml-auto bg-amber-100 text-amber-900 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Verify Required
                </span>
              </div>
            )}

            {/* If high confidence, show top match card */}
            {scannerDialogConfidence >= 90 && selectedScanMatch && (
              <div className="flex items-start gap-4 bg-emerald-50/20 p-4 rounded-xl border border-emerald-100/50 shadow-inner">
                <img
                  src={getImageUrl(selectedScanMatch.image)}
                  alt={selectedScanMatch.name}
                  className="w-16 h-16 rounded-lg object-cover border border-slate-200/60 bg-slate-50 flex-shrink-0"
                  onError={(e) => (e.currentTarget.style.display = 'none')}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-heading font-extrabold text-xs text-slate-800 truncate">{selectedScanMatch.name}</p>
                  <p className="text-[9px] text-slate-450 font-bold uppercase tracking-wider">{selectedScanMatch.brand} · Code: {selectedScanMatch.code}</p>
                  <p className="text-xs font-extrabold text-slate-900 pt-0.5">₹{selectedScanMatch.price.toLocaleString('en-IN')}</p>
                  
                  <div className="flex gap-1.5 pt-1.5">
                    <span className="bg-purple-50 text-[#3B0FA0] text-[8px] font-extrabold px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      Confidence: {selectedScanMatch.confidence}%
                    </span>
                    <span className="bg-blue-50 text-blue-700 text-[8px] font-extrabold px-2 py-0.5 rounded-md">
                      Similarity: {selectedScanMatch.similarity}%
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* If low confidence, show list of matches */}
            {scannerDialogConfidence < 90 && (
              <div className="flex flex-col gap-2">
                {scannedMatches.map((match: any) => (
                  <button
                    key={match.productId}
                    onClick={() => setSelectedScanMatch(match)}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                      selectedScanMatch?.productId === match.productId
                        ? 'border-[#3B0FA0] bg-purple-50/50 shadow-sm'
                        : 'border-slate-200/80 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <img
                      src={getImageUrl(match.image)}
                      alt={match.name}
                      className="w-11 h-11 rounded-lg object-cover border border-slate-100 bg-slate-50 flex-shrink-0"
                      onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{match.name}</p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{match.brand} · Code: {match.code}</p>
                      <p className="text-xs font-extrabold text-slate-900 mt-0.5">₹{match.price.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`inline-block text-[9px] font-extrabold px-2 py-0.5 rounded-md ${
                        match.confidence >= 70 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {match.confidence}% match
                      </span>
                      <p className="text-[8px] text-slate-400 mt-0.5">Sim: {match.similarity}%</p>
                    </div>
                  </button>
                ))}

                {/* Selected Match Preview Card in Low Confidence */}
                {selectedScanMatch && (
                  <div className="border border-purple-100 bg-slate-50/30 p-3 rounded-xl mt-1 flex items-center gap-3">
                    <img
                      src={getImageUrl(selectedScanMatch.image)}
                      alt={selectedScanMatch.name}
                      className="w-12 h-12 rounded-lg object-cover border border-slate-205 bg-slate-50 flex-shrink-0"
                      onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-purple-950 truncate">{selectedScanMatch.name}</p>
                      <p className="text-[9px] text-slate-400 mt-0.5">Confidence: <span className="font-bold text-[#3B0FA0]">{selectedScanMatch.confidence}%</span> | Similarity: <span className="font-bold text-blue-600">{selectedScanMatch.similarity}%</span></p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Dialog Footer Actions */}
            <div className="flex gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowScannerDialog(false);
                  setScannedMatches([]);
                  setSelectedScanMatch(null);
                }}
                className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedScanMatch}
                onClick={handleConfirmMobileScan}
                className="flex-1 py-2 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white text-xs font-bold rounded-xl transition-all disabled:opacity-50"
              >
                Add to Bill
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
    </CartContext.Provider>
  );
}
