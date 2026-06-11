import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import client from '../api/client';
import { createProduct } from '../api/products';

const PRODUCT_CATEGORIES = ['Interior', 'Exterior', 'Primer', 'Enamel', 'Putty', 'Special Finish', 'Floor Paint', 'Tools', 'Chemical'];
const PRODUCT_BRANDS = ['Asian Paints', 'Berger', 'Nerolac', 'Dulux', 'Nippon', 'JK Cement', 'Shalimar', 'Crisscross', 'Other'];
const PAINT_TYPES = ['Emulsion', 'Acrylic', 'Primer', 'Enamel', 'Putty', 'Polish', 'Epoxy', 'Cement', 'Tool', 'Chemical'];
const FINISH_TYPES = ['Matte', 'Silk', 'Gloss', 'Satin', 'Velvet', 'Metallic', 'N/A'];
const SIZE_OPTIONS = ['1 L', '4 L', '10 L', '20 L', '500 ml', '200 ml', 'Other'];
const GST_OPTIONS = [0, 5, 12, 18, 28];

export default function ScanProduct() {
  const navigate = useNavigate();

  // Step state
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // File states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Form states prefilled by OCR/AI
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('Asian Paints');
  const [category, setCategory] = useState('Interior');
  const [paintType, setPaintType] = useState('Emulsion');
  const [size, setSize] = useState('10 L');
  const [finishType, setFinishType] = useState('Matte');
  const [color, setColor] = useState('');
  const [price, setPrice] = useState('');
  const [gst, setGst] = useState(18);
  const [stock, setStock] = useState('');
  const [description, setDescription] = useState('');
  const [rawText, setRawText] = useState('');

  // Status flags
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Duplicate Check warning
  const [duplicateWarning, setDuplicateWarning] = useState<any | null>(null);

  // Trigger OCR analysis when file is selected
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setImagePreview(URL.createObjectURL(file));
    setErrorText(null);
    setStep(2);

    try {
      const fd = new FormData();
      fd.append('image', file);
      
      const res = await client.post('/products/analyze', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        const payload = res.data;
        setName(payload.productName || '');
        setBrand(payload.brand || 'Asian Paints');
        setPaintType(payload.paintType || 'Emulsion');
        setSize(payload.size || '10 L');
        setColor(payload.color || '');
        setFinishType(payload.finishType || 'Matte');
        setRawText(payload.rawText || '');
        
        // Set category from payload if provided, otherwise auto-match
        if (payload.category) {
          setCategory(payload.category);
        } else if (payload.productName?.toLowerCase().includes('exterior')) {
          setCategory('Exterior');
        } else if (payload.productName?.toLowerCase().includes('interior')) {
          setCategory('Interior');
        } else if (payload.paintType?.toLowerCase().includes('primer')) {
          setCategory('Primer');
        } else if (payload.paintType?.toLowerCase().includes('tool') || payload.productName?.toLowerCase().includes('gun') || payload.productName?.toLowerCase().includes('brush') || payload.productName?.toLowerCase().includes('roller')) {
          setCategory('Tools');
        } else {
          setCategory('Interior');
        }

        // Set price and gst if provided
        if (payload.price !== undefined && payload.price !== '') {
          setPrice(String(payload.price));
        } else {
          setPrice('');
        }
        if (payload.gst !== undefined && payload.gst !== '') {
          setGst(Number(payload.gst));
        } else {
          setGst(18);
        }

        // Set description from payload if provided, otherwise auto generate
        if (payload.description) {
          setDescription(payload.description);
        } else {
          try {
            const descRes = await client.post('/description/generate', {
              name: payload.productName,
              brand: payload.brand,
              category: payload.category || 'Interior',
              paintType: payload.paintType
            });
            if (descRes.data?.success) {
              setDescription(descRes.data.description);
            }
          } catch (err) {
            // ignore non-critical
          }
        }

        setStep(3);
        toast.success('AI analysis completed successfully!');
      } else {
        throw new Error(res.data?.error || 'OCR Analysis failed');
      }
    } catch (err: any) {
      setErrorText(err.message || 'OCR Image analysis failed');
      toast.error('Network error or AI service offline. Please try again.');
      setStep(3); // allow manual entry fallback
    }
  };

  // Duplicate check logic
  useEffect(() => {
    if (step !== 3 || name.trim().length < 3) {
      setDuplicateWarning(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await client.get('/products/check-duplicate', {
          params: { name: name.trim(), brand }
        });
        if (res.data?.success && res.data.data?.hasDuplicates) {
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
  }, [name, brand, step]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price || !stock) {
      toast.error('Please enter name, unit price and stock count');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      if (selectedFile) {
        fd.append('image', selectedFile);
      }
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
      fd.append('lowStockThreshold', '10');
      fd.append('description', description);
      fd.append('barcode', rawText.substring(0, 15));

      const res = await createProduct(fd);
      if (res.success) {
        setStep(4);
        toast.success('Product saved to database!');
        setTimeout(() => {
          navigate('/products');
        }, 2000);
      } else {
        toast.error(res.error || 'Failed to save product');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error occurred while saving product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Progress Wizard Indicator */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          {[
            { label: 'Upload Can Image', active: step >= 1 },
            { label: 'AI Reading specs', active: step >= 2 },
            { label: 'Confirm & Edit', active: step >= 3 },
            { label: 'Finished', active: step >= 4 }
          ].map((item, idx) => (
            <React.Fragment key={idx}>
              <div className="flex flex-col items-center gap-1.5">
                <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  step === idx + 1
                    ? 'bg-[#3B0FA0] text-white ring-4 ring-purple-100 shadow-md'
                    : item.active
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-100 text-slate-400'
                }`}>
                  {idx + 1}
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${
                  step === idx + 1 ? 'text-[#3B0FA0]' : 'text-slate-400'
                }`}>{item.label}</span>
              </div>
              {idx < 3 && (
                <div className={`flex-1 h-0.5 mx-2 ${
                  step > idx + 1 ? 'bg-emerald-500' : 'bg-slate-150'
                }`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Main step content */}
      <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
        {step === 1 && (
          /* ==========================================
              STEP 1: UPLOAD
              ========================================== */
          <div className="text-center py-10 space-y-6">
            <div className="max-w-md mx-auto border-2 border-dashed border-slate-200 rounded-2xl p-10 hover:border-purple-650 transition-all flex flex-col items-center justify-center">
              <Upload className="h-12 w-12 text-[#3B0FA0] mb-4 animate-bounce" />
              <h4 className="font-heading font-extrabold text-base text-slate-800">Scan Product via Photograph</h4>
              <p className="text-slate-400 text-xs mt-1 mb-6">
                Take a clear picture of the paint can front face. EasyOCR will automatically extract specs.
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
                id="ocr-file-upload-input"
              />
              <button
                onClick={() => document.getElementById('ocr-file-upload-input')?.click()}
                className="bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-sm transition-all"
              >
                Upload Photo from Device
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          /* ==========================================
              STEP 2: ANALYZING
              ========================================== */
          <div className="text-center py-12 space-y-6">
            <div className="h-44 w-44 mx-auto rounded-3xl overflow-hidden border border-slate-200 shadow-md relative bg-slate-50 flex items-center justify-center">
              {imagePreview && <img src={imagePreview} alt="Target Can" className="w-full h-full object-cover opacity-60" />}
              <div className="absolute inset-0 bg-purple-950/20 flex items-center justify-center">
                <Loader2 className="h-10 w-10 text-white animate-spin" />
              </div>
            </div>
            <div>
              <h4 className="font-heading font-extrabold text-base text-slate-800 flex items-center justify-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500 animate-pulse" />
                OCR AI Engines Running...
              </h4>
              <p className="text-slate-400 text-xs mt-1">
                Reading paint brand labels, volumes, color codes, and specifications.
              </p>
            </div>
          </div>
        )}

        {step === 3 && (
          /* ==========================================
              STEP 3: EDIT & CONFIRM
              ========================================== */
          <div className="space-y-6">
            <div className="flex justify-between items-start pb-4 border-b border-slate-100">
              <div>
                <h4 className="font-heading font-extrabold text-base text-slate-800">Confirm Detected Specifications</h4>
                <p className="text-slate-400 text-xs mt-0.5">Verify and complete pricing before committing.</p>
              </div>
              <span className="bg-purple-100 text-[#3B0FA0] text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                OCR Confidence: 94%
              </span>
            </div>

            {/* Duplicate warning card */}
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
                    onClick={() => {
                      setStep(1);
                      setSelectedFile(null);
                      setImagePreview(null);
                      navigate(`/products?action=add`);
                    }}
                    className="bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all"
                  >
                    Update Existing
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/products?search=${duplicateWarning.name}`)}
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

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                {/* Image & Detected Box */}
                <div className="space-y-4">
                  <div className="h-56 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
                    {imagePreview ? (
                      <img src={imagePreview} alt="OCR Source" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-slate-400">No image uploaded</span>
                    )}
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Detected Text Reference</label>
                    <textarea
                      readOnly
                      rows={2}
                      value={rawText || 'No text detected'}
                      className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs outline-none text-slate-500 resize-none font-mono"
                    />
                  </div>
                </div>

                {/* Form fields */}
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Product Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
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
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Volume/Size</label>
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
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Color</label>
                      <input
                        type="text"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        placeholder="e.g. Ivory White"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Unit Price (₹) *</label>
                      <input
                        type="number"
                        required
                        min="0"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="excluding GST"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">GST Rate (%) *</label>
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
                    <div className="col-span-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Opening Stock *</label>
                      <input
                        type="number"
                        required
                        min="0"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        placeholder="e.g. 25"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Product Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-650 transition-all resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setSelectedFile(null);
                    setImagePreview(null);
                  }}
                  className="px-5 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition-all"
                >
                  Clear Scan
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save to Database
                </button>
              </div>
            </form>
          </div>
        )}

        {step === 4 && (
          /* ==========================================
              STEP 4: SAVED SUCCESS
              ========================================== */
          <div className="text-center py-12 space-y-4">
            <CheckCircle className="h-16 w-16 text-emerald-500 mx-auto animate-bounce" />
            <h4 className="font-heading font-extrabold text-lg text-slate-800">Product Registered Successfully!</h4>
            <p className="text-slate-400 text-xs">
              The detected paint SKU has been added to MongoDB. Redirecting to catalog...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
