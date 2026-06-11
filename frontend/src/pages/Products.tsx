import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Grid2X2,
  List,
  Edit,
  Trash2,
  AlertTriangle,
  Upload,
  Loader2,
  Sparkles,
  Package
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct
} from '../api/products';
import client from '../api/client';
import ProductImage from '../components/ProductImage';

const PRODUCT_CATEGORIES = ['Interior', 'Exterior', 'Primer', 'Enamel', 'Putty', 'Special Finish', 'Floor Paint', 'Tools', 'Chemical'];
const PRODUCT_BRANDS = ['Asian Paints', 'Berger', 'Nerolac', 'Dulux', 'Nippon', 'JK Cement', 'Shalimar', 'Crisscross', 'Other'];
const PAINT_TYPES = ['Emulsion', 'Acrylic', 'Primer', 'Enamel', 'Putty', 'Polish', 'Epoxy', 'Cement', 'Tool', 'Chemical'];
const FINISH_TYPES = ['Matte', 'Silk', 'Gloss', 'Satin', 'Velvet', 'Metallic', 'N/A'];
const SIZE_OPTIONS = ['1 L', '4 L', '10 L', '20 L', '500 ml', '200 ml', 'Other'];
const GST_OPTIONS = [0, 5, 12, 18, 28];

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // State
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filtering & Pagination State
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [view, setView] = useState<'grid' | 'table'>('table');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<any | null>(null);

  // Fetch product list
  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, any> = {
        page,
        limit: 12,
        search: search.trim() || undefined,
        category: selectedCategory !== 'All' ? selectedCategory : undefined,
        brand: selectedBrand !== 'All' ? selectedBrand : undefined
      };
      const res = await getProducts(params);
      if (res.success) {
        setProducts(res.data.products || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalProducts(res.data.total || 0);
      } else {
        setError(res.error || 'Failed to fetch products');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred while fetching products.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger fetch when parameters change
  useEffect(() => {
    fetchProducts();
  }, [page, selectedCategory, selectedBrand]);

  // Debounced search trigger (or simple button search/input keyUp)
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchProducts();
  };

  // Listen to URL Action Parameters (e.g. ?action=add)
  useEffect(() => {
    const action = searchParams.get('action');
    if (action === 'add') {
      setEditingProduct(null);
      setModalOpen(true);
      // Clean up URL query
      searchParams.delete('action');
      setSearchParams(searchParams);
    }
  }, [searchParams]);

  // Handle delete operation
  const handleDeleteConfirm = async () => {
    if (!deletingProduct) return;
    try {
      const res = await deleteProduct(deletingProduct._id);
      if (res.success !== false) {
        toast.success('Product deleted successfully');
        setDeletingProduct(null);
        fetchProducts();
      } else {
        toast.error(res.error || 'Failed to delete product');
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred during deletion.');
    }
  };

  const formatINR = (n: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(n || 0);
  };

  const getStockBadge = (stock: number, threshold: number) => {
    if (stock <= 0) {
      return <span className="px-2.5 py-1 bg-red-50 text-red-600 text-xs font-bold rounded-full border border-red-100">Out of Stock</span>;
    }
    if (stock <= threshold) {
      return <span className="px-2.5 py-1 bg-amber-50 text-amber-600 text-xs font-bold rounded-full border border-amber-100">Low Stock ({stock})</span>;
    }
    return <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-full border border-emerald-100">In Stock ({stock})</span>;
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <h2 className="font-heading font-extrabold text-lg text-slate-800">Product Catalog</h2>
            <p className="text-slate-400 text-xs mt-0.5">Manage stock levels, brands, taxes and upload item specifications.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setView(view === 'table' ? 'grid' : 'table')}
              className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5 transition-all"
            >
              {view === 'table' ? <Grid2X2 className="h-4 w-4" /> : <List className="h-4 w-4" />}
              <span>{view === 'table' ? 'Grid View' : 'Table View'}</span>
            </button>
            <button
              onClick={() => {
                setEditingProduct(null);
                setModalOpen(true);
              }}
              className="bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm shadow-purple-950/10 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>Add Product</span>
            </button>
          </div>
        </div>

        {/* Filters Grid */}
        <form onSubmit={handleSearchSubmit} className="grid gap-4 md:grid-cols-4 items-end">
          <div className="md:col-span-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Search Catalog</label>
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, brand, or barcode..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
              />
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Brand</label>
            <select
              value={selectedBrand}
              onChange={(e) => {
                setSelectedBrand(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
            >
              <option value="All">All Brands</option>
              {PRODUCT_BRANDS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
            >
              <option value="All">All Categories</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </form>
      </section>

      {/* Main List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-4 bg-white border border-slate-200 rounded-2xl">
          <Loader2 className="h-10 w-10 animate-spin text-[#3B0FA0]" />
          <p className="text-slate-500 font-medium">Fetching product inventory...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center p-6 bg-white border border-slate-200 rounded-2xl">
          <AlertTriangle className="h-12 w-12 text-rose-500 mb-4" />
          <h3 className="font-heading font-bold text-lg text-slate-800">Failed to Load</h3>
          <p className="text-slate-500 text-sm max-w-md mt-1 mb-6">{error}</p>
          <button
            onClick={fetchProducts}
            className="bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-all"
          >
            Retry
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center p-8 bg-white border border-slate-200 rounded-2xl">
          <Package className="h-14 w-14 text-slate-350 mb-4 animate-bounce" />
          <h3 className="font-heading font-bold text-lg text-slate-800">No Products Found</h3>
          <p className="text-slate-500 text-sm max-w-sm mt-1 mb-6">
            Try adjusting search term or brand filters, or create a new catalog item.
          </p>
          <button
            onClick={() => {
              setEditingProduct(null);
              setModalOpen(true);
            }}
            className="bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-semibold px-5 py-2.5 rounded-xl text-sm flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Plus className="h-4 w-4" /> Add Product Now
          </button>
        </div>
      ) : view === 'grid' ? (
        /* ==========================================
            GRID VIEW
            ========================================== */
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <div key={product._id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between">
              <div>
                <div className="relative h-44 overflow-hidden bg-slate-50 flex items-center justify-center">
                  <ProductImage imageUrl={product.imageUrl} name={product.name} size="full" />
                  <div className="absolute top-4 right-4">
                    {getStockBadge(product.stock, product.lowStockThreshold)}
                  </div>
                </div>
                <div className="p-5 space-y-3">
                  <div>
                    <h4 className="font-heading font-bold text-sm text-slate-850 truncate">{product.name}</h4>
                    <p className="text-[10px] font-bold text-slate-400 mt-0.5">{product.brand} · {product.category}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wide block">Price</span>
                      <span className="font-extrabold text-slate-800">{formatINR(product.price)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wide block">Tax (GST)</span>
                      <span className="font-semibold text-slate-800">{product.gst}%</span>
                    </div>
                    <div className="col-span-2 border-t border-slate-200/50 mt-1 pt-1 flex justify-between">
                      <span className="text-slate-400">Size: {product.size}</span>
                      <span className="font-semibold text-slate-650 truncate max-w-[80px]" style={{ color: product.color || undefined }}>
                        {product.color || 'No Color'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-5 pt-0 flex gap-2">
                <button
                  onClick={() => {
                    setEditingProduct(product);
                    setModalOpen(true);
                  }}
                  className="flex-1 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all"
                >
                  <Edit className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => setDeletingProduct(product)}
                  className="p-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200/60 rounded-xl transition-all"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* ==========================================
            TABLE VIEW (default)
            ========================================== */
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                  <th className="px-6 py-4">Product Details</th>
                  <th className="px-6 py-4">Brand</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Size</th>
                  <th className="px-6 py-4">Stock Status</th>
                  <th className="px-6 py-4 text-right">Price</th>
                  <th className="px-6 py-4 text-center">GST</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {products.map((product) => (
                  <tr key={product._id} className="hover:bg-slate-50/55 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <ProductImage imageUrl={product.imageUrl} name={product.name} size="sm" />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate max-w-[200px]">{product.name}</p>
                          <p className="text-[10px] text-slate-400 font-medium mt-0.5">{product.paintType} · {product.finishType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-700">{product.brand}</td>
                    <td className="px-6 py-4 text-slate-600">{product.category}</td>
                    <td className="px-6 py-4 text-slate-500 font-mono text-xs">{product.size}</td>
                    <td className="px-6 py-4">
                      {getStockBadge(product.stock, product.lowStockThreshold)}
                    </td>
                    <td className="px-6 py-4 text-right font-extrabold text-slate-800">{formatINR(product.price)}</td>
                    <td className="px-6 py-4 text-center font-semibold text-slate-600">{product.gst}%</td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2.5">
                        <button
                          onClick={() => {
                            setEditingProduct(product);
                            setModalOpen(true);
                          }}
                          className="p-1.5 hover:bg-purple-50 text-purple-650 rounded-lg transition-all"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeletingProduct(product)}
                          className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition-all"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Controls */}
      {!loading && products.length > 0 && (
        <div className="flex justify-between items-center bg-white border border-slate-200 rounded-2xl p-5 shadow-sm text-xs font-semibold text-slate-500">
          <span>
            Showing {((page - 1) * 12) + 1} - {Math.min(page * 12, totalProducts)} of {totalProducts} products
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 border border-slate-200 hover:bg-slate-55 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Previous
            </button>
            <span className="font-bold text-slate-750">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1.5 border border-slate-200 hover:bg-slate-55 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <ProductFormModal
          product={editingProduct}
          onClose={() => setModalOpen(false)}
          onSuccess={() => {
            setModalOpen(false);
            fetchProducts();
          }}
          onOpenEdit={(prod) => {
            setEditingProduct(prod);
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {deletingProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-sm text-center shadow-lg">
            <AlertTriangle className="h-12 w-12 text-rose-500 mx-auto mb-4" />
            <h3 className="font-heading font-extrabold text-base text-slate-800">Confirm Deletion</h3>
            <p className="text-slate-500 text-xs mt-1.5">
              Are you sure you want to delete <span className="font-bold text-slate-700">"{deletingProduct.name}"</span>? This action cannot be undone.
            </p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setDeletingProduct(null)}
                className="flex-1 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 font-bold text-xs rounded-xl text-slate-700 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
              >
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   ADD/EDIT MODAL WITH IMAGE FILE UPLOAD AND LIVE DUPLICATE CHECKS
   ========================================================================= */
interface ProductModalProps {
  product: any | null;
  onClose: () => void;
  onSuccess: () => void;
  onOpenEdit: (product: any) => void;
}

function ProductFormModal({ product, onClose, onSuccess, onOpenEdit }: ProductModalProps) {
  const navigate = useNavigate();

  // Form Fields State
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('Asian Paints');
  const [category, setCategory] = useState('Interior');
  const [paintType, setPaintType] = useState('Emulsion');
  const [size, setSize] = useState('10 L');
  const [finishType, setFinishType] = useState('Matte');
  const [color, setColor] = useState('');
  const [price, setPrice] = useState('');
  const [gst, setGst] = useState(18);
  const [stock, setStock] = useState('0');
  const [lowStockThreshold, setLowStockThreshold] = useState('10');
  const [barcode, setBarcode] = useState('');
  const [description, setDescription] = useState('');

  // Image Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Status State
  const [saving, setSaving] = useState(false);
  const [generatingDesc, setGeneratingDesc] = useState(false);

  // Duplicate check state
  const [duplicateWarning, setDuplicateWarning] = useState<any | null>(null);

  // Initialize fields if editing
  useEffect(() => {
    if (product) {
      setName(product.name || '');
      setBrand(product.brand || 'Asian Paints');
      setCategory(product.category || 'Interior');
      setPaintType(product.paintType || 'Emulsion');
      setSize(product.size || '10 L');
      setFinishType(product.finishType || 'Matte');
      setColor(product.color || '');
      setPrice(String(product.price || ''));
      setGst(product.gst || 18);
      setStock(String(product.stock || '0'));
      setLowStockThreshold(String(product.lowStockThreshold || '10'));
      setBarcode(product.barcode || '');
      setDescription(product.description || '');
      
      if (product.imageUrl) {
        const getBackendBase = () => {
          const savedBackend = localStorage.getItem('PF_BACKEND_URL');
          if (savedBackend) return savedBackend.replace('/api', '');
          const viteBase = import.meta.env.VITE_API_BASE_URL as string;
          if (viteBase) return viteBase.replace('/api', '');
          return window.location.origin;
        };
        const BASE = getBackendBase();
        const src = product.imageUrl.startsWith('http') ? product.imageUrl : `${BASE}${product.imageUrl}`;
        setPreviewUrl(src);
      }
    } else {
      // Auto-fill next barcode
      const fetchLatestBarcode = async () => {
        try {
          const res = await client.get('/products?limit=1');
          if (res.data?.success && res.data.data?.products?.length > 0) {
            const latest = res.data.data.products[0];
            const lastCode = latest.code || latest.barcode;
            if (lastCode && lastCode.startsWith('PNT')) {
              const num = parseInt(lastCode.replace('PNT', ''), 10);
              if (!isNaN(num)) {
                setBarcode(`PNT${String(num + 1).padStart(6, '0')}`);
              } else {
                setBarcode('PNT000001');
              }
            } else {
              setBarcode('PNT000001');
            }
          } else {
            setBarcode('PNT000001');
          }
        } catch (err) {
          setBarcode('PNT000001');
        }
      };
      fetchLatestBarcode();
    }
  }, [product]);

  // Duplicate Check logic: When Name AND Brand are typed/changed
  useEffect(() => {
    if (product) return; // Skip check when editing an existing product
    if (name.trim().length < 3) {
      setDuplicateWarning(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await client.get('/products/check-duplicate', {
          params: { name: name.trim(), brand }
        });
        if (res.data?.success && res.data.data?.hasDuplicates) {
          // Check if there is an exact case-insensitive name match
          const duplicates = res.data.data.duplicates || [];
          const exact = duplicates.find(
            (d: any) => d.name.toLowerCase() === name.trim().toLowerCase() && d.brand.toLowerCase() === brand.toLowerCase()
          );
          if (exact) {
            setDuplicateWarning(exact);
          } else {
            setDuplicateWarning(null);
          }
        } else {
          setDuplicateWarning(null);
        }
      } catch (err) {
        console.error(err);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [name, brand, product]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const localUrl = URL.createObjectURL(file);
      setPreviewUrl(localUrl);
    }
  };

  const handleAIDescription = async () => {
    if (!name) {
      toast.error('Product Name is required to generate description');
      return;
    }
    setGeneratingDesc(true);
    try {
      const res = await client.post('/description/generate', {
        name,
        brand,
        category,
        paintType
      });
      if (res.data?.success) {
        setDescription(res.data.description);
        toast.success('Description generated by AI ✓');
      } else {
        toast.error('Failed to generate description');
      }
    } catch (err: any) {
      toast.error(err.message || 'AI generation failed');
    } finally {
      setGeneratingDesc(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price || gst === undefined) {
      toast.error('Please fill name, price, and GST fields');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      if (selectedFile) {
        fd.append('image', selectedFile);
      }
      
      fd.append('code', barcode || `PNT${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`);
      fd.append('name', name.trim());
      fd.append('brand', brand);
      fd.append('category', category);
      fd.append('paintType', paintType);
      fd.append('size', size);
      fd.append('finishType', finishType);
      fd.append('color', color);
      fd.append('price', price);
      fd.append('gst', String(gst));
      fd.append('stock', stock);
      fd.append('lowStockThreshold', lowStockThreshold);
      fd.append('barcode', barcode);
      fd.append('description', description);

      let res;
      if (product?._id) {
        res = await updateProduct(product._id, fd);
      } else {
        res = await createProduct(fd);
      }

      if (res.success) {
        toast.success(product?._id ? 'Product updated successfully' : 'Product created successfully');
        onSuccess();
      } else {
        toast.error(res.error || 'Failed to save product');
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred while saving.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-y-auto p-8 shadow-2xl flex flex-col gap-6">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-heading font-extrabold text-xl text-slate-800">
              {product ? 'Edit Paint Product' : 'Add New Paint SKU'}
            </h3>
            <p className="text-slate-400 text-xs mt-1">Configure pricing, details, and inventory triggers.</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-105 rounded-lg border border-slate-200 text-slate-500 font-bold"
          >
            Cancel
          </button>
        </div>

        {/* Duplicate Warning Warning Box */}
        {duplicateWarning && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 text-amber-500 flex-shrink-0" />
              <div>
                <h5 className="font-bold text-amber-800 text-sm">⚠️ Existing Product Found: {duplicateWarning.name}</h5>
                <p className="text-amber-700 text-xs mt-0.5">
                  A paint product matching this brand and name already exists in MongoDB.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onOpenEdit(duplicateWarning)}
                className="bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all"
              >
                Update Existing
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  // We can search list or highlight
                  navigate(`/products?search=${duplicateWarning.name}`);
                }}
                className="bg-white border border-amber-200 text-amber-900 text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all"
              >
                View Product
              </button>
              <button
                type="button"
                onClick={() => navigate(`/billing?add=${duplicateWarning._id}`)}
                className="bg-purple-900 hover:bg-purple-950 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all"
              >
                Add to Bill
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Left Col - Basic / Info */}
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Product Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Royale Gold Luxury Emulsion"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Brand</label>
                  <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                  >
                    {PRODUCT_BRANDS.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                  >
                    {PRODUCT_CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Paint Type</label>
                  <select
                    value={paintType}
                    onChange={(e) => setPaintType(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                  >
                    {PAINT_TYPES.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Finish Type</label>
                  <select
                    value={finishType}
                    onChange={(e) => setFinishType(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                  >
                    {FINISH_TYPES.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Color Specification</label>
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="e.g. Classic White, Pale Blue"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Pack Size</label>
                  <select
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                  >
                    {SIZE_OPTIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Right Col - Pricing, Stock, Image Upload */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Unit Price (₹)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Rate excluding GST"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">GST Rate (%)</label>
                  <select
                    value={gst}
                    onChange={(e) => setGst(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                  >
                    {GST_OPTIONS.map(g => (
                      <option key={g} value={g}>{g}%</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Opening Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="Qty available"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Low Stock Threshold</label>
                  <input
                    type="number"
                    min="1"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Product Image</label>
                <div className="flex gap-4 items-center">
                  <div className="flex flex-col items-center gap-2 flex-shrink-0">
                    <div className="w-20 h-20 bg-slate-50 border border-slate-250 rounded-2xl flex items-center justify-center overflow-hidden">
                      {previewUrl ? (
                        <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xl text-slate-400">🖼️</span>
                      )}
                    </div>
                    {previewUrl && barcode && (
                      <div className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded w-full text-center truncate shadow-sm border border-slate-200">
                        {barcode}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-1">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                      id="upload-image-file-modal"
                    />
                    <button
                      type="button"
                      onClick={() => document.getElementById('upload-image-file-modal')?.click()}
                      className="px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5 transition-all"
                    >
                      <Upload className="h-4 w-4" />
                      Upload Can Photo
                    </button>
                    <p className="text-[10px] text-slate-400 font-medium">JPEG, PNG up to 5MB</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Barcode / EAN</label>
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="Scan or enter code"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Description & Specs</label>
              <button
                type="button"
                onClick={handleAIDescription}
                disabled={generatingDesc}
                className="text-[10px] font-bold text-purple-750 hover:underline flex items-center gap-1 transition-all disabled:opacity-50"
              >
                {generatingDesc ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin text-purple-750" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
                    AI Generate Specs
                  </>
                )}
              </button>
            </div>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed formulation, warranty, coat recommendation..."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {product ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
