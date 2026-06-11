// src/components/scanner/ProductScanner.tsx
import React from 'react';
import { useProductScanner, ScanMatch } from '../../hooks/useProductScanner';
import { useCart } from '../../context/CartContext';
import toast from 'react-hot-toast';
import { Sparkles, Check, RefreshCw, X, AlertTriangle } from 'lucide-react';

const UPLOADS_BASE = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:5000';

const getImageUrl = (imagePath: string | undefined) => {
  if (!imagePath) return '';
  if (imagePath.startsWith('http')) return imagePath;
  const path = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
  return path.startsWith('/uploads/') ? `${UPLOADS_BASE}${path}` : `${UPLOADS_BASE}/uploads${path}`;
};

export default function ProductScanner() {
  const {
    videoRef, canvasRef,
    state, capturedImage, matches, selectedMatch, errorMessage,
    setSelectedMatch,
    startCamera, stopCamera, captureFrame, retake, scanProduct, retry, reset,
  } = useProductScanner();

  const { addToCart } = useCart();

  // ── Confirm: add to bill ─────────────────────────────────────────────────────
  const handleConfirm = () => {
    if (!selectedMatch) return;
    addToCart({
      productId: selectedMatch.productId,
      name:      selectedMatch.name,
      code:      selectedMatch.code,
      price:     selectedMatch.price,
      image:     selectedMatch.image,
      quantity:  1,
    });
    toast.success(`${selectedMatch.name} added to bill`);
    reset();
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-4 w-full max-w-lg mx-auto">

      {/* Hidden canvas used for frame capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* ── IDLE ── */}
      {state === 'idle' && (
        <div className="flex flex-col items-center justify-center gap-4 py-12 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
          <p className="text-slate-450 text-xs">Camera is deactivated</p>
          <button
            onClick={startCamera}
            className="px-6 py-2.5 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white rounded-xl font-bold text-xs shadow-sm shadow-purple-900/10 transition-all"
          >
            Start Camera Scanner
          </button>
        </div>
      )}

      {/* ── CAMERA ACTIVE ── */}
      {state === 'camera-active' && (
        <div className="flex flex-col gap-3">
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-video shadow-inner border border-slate-200">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-56 h-56 border-2 border-dashed border-white/60 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.3)]" />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={stopCamera}
              className="flex-1 py-2.5 border border-slate-200 rounded-xl text-slate-600 text-xs font-bold hover:bg-slate-50 transition-all"
            >
              Turn Off
            </button>
            <button
              onClick={captureFrame}
              className="flex-1 py-2.5 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white rounded-xl text-xs font-bold shadow-sm shadow-purple-900/10 transition-all"
            >
              Capture Frame
            </button>
          </div>
        </div>
      )}

      {/* ── CAPTURED ── */}
      {state === 'captured' && capturedImage && (
        <div className="flex flex-col gap-3">
          <div className="rounded-2xl overflow-hidden aspect-video bg-black border border-slate-200 shadow-inner">
            <img src={capturedImage} alt="Captured frame" className="w-full h-full object-cover" />
          </div>
          <div className="flex gap-3">
            <button
              onClick={retake}
              className="flex-1 py-2.5 border border-slate-200 rounded-xl text-slate-600 text-xs font-bold hover:bg-slate-50 transition-all"
            >
              Retake
            </button>
            <button
              onClick={scanProduct}
              className="flex-1 py-2.5 bg-purple-900 hover:bg-purple-950 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
            >
              Analyze Product
            </button>
          </div>
        </div>
      )}

      {/* ── SCANNING ── */}
      {state === 'scanning' && (
        <div className="flex flex-col items-center gap-4 py-12 bg-slate-50/50 border border-slate-200 rounded-2xl">
          {capturedImage && (
            <div className="w-24 h-24 rounded-xl overflow-hidden opacity-50 border border-slate-250 shadow-sm animate-pulse">
              <img src={capturedImage} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="flex items-center gap-2.5 text-[#3B0FA0] text-xs font-bold">
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            <span className="animate-pulse">Matching features & running OCR...</span>
          </div>
        </div>
      )}

      {/* ── HIGH CONFIDENCE MATCH FOUND ── */}
      {state === 'match-found' && selectedMatch && (
        <div className="flex flex-col gap-4 p-5 bg-emerald-50/60 border border-emerald-150 rounded-2xl shadow-sm">
          {/* Header Status */}
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-xs font-extrabold text-emerald-800 uppercase tracking-wider">
              {selectedMatch.exactBarcodeMatch ? 'Exact Barcode Match' : 'Product Recognized'}
            </span>
            <span className="ml-auto bg-emerald-100 text-emerald-900 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
              {selectedMatch.exactBarcodeMatch ? '100% Match' : 'High Confidence'}
            </span>
          </div>

          {/* Scanner Result Card */}
          <div className="flex items-start gap-4 bg-white p-4 rounded-xl border border-emerald-100/80 shadow-inner">
            <img
              src={getImageUrl(selectedMatch.image)}
              alt={selectedMatch.name}
              className="w-20 h-20 rounded-xl object-cover border border-slate-200/60 bg-slate-50 shadow-sm flex-shrink-0"
              onError={(e) => (e.currentTarget.style.display = 'none')}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-heading font-extrabold text-xs text-slate-800 truncate">{selectedMatch.name}</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{selectedMatch.brand} · Code: {selectedMatch.code}</p>
              <p className="text-sm font-extrabold text-slate-900 pt-1">₹{selectedMatch.price.toLocaleString('en-IN')}</p>
              
              {/* Badges for scores (HIDDEN on exact barcode match) */}
              {!selectedMatch.exactBarcodeMatch && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  <span className="bg-purple-50 border border-purple-100 text-[#3B0FA0] text-[9px] font-extrabold px-2 py-0.5 rounded-md flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-amber-500" />
                    Confidence Score: {selectedMatch.confidence}%
                  </span>
                  <span className="bg-blue-50 border border-blue-100 text-blue-700 text-[9px] font-extrabold px-2 py-0.5 rounded-md">
                    Similarity: {selectedMatch.similarity}%
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              onClick={reset}
              className="flex-1 py-2 text-slate-500 hover:text-slate-700 text-xs font-bold transition-all border border-slate-200 rounded-xl bg-white"
            >
              Cancel
            </button>
            <button
              onClick={retake}
              className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all rounded-xl flex items-center justify-center gap-1"
            >
              <RefreshCw className="h-3 w-3" />
              Retake Scan
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all rounded-xl shadow-sm flex items-center justify-center gap-1"
            >
              <Check className="h-3.5 w-3.5" />
              Add To Bill
            </button>
          </div>
        </div>
      )}

      {/* ── LOW CONFIDENCE MATCH ── */}
      {state === 'low-confidence' && (
        <div className="flex flex-col gap-4 p-5 bg-amber-50/60 border border-amber-150 rounded-2xl shadow-sm">
          {/* Warning Header */}
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span className="text-xs font-extrabold text-amber-800 uppercase tracking-wider">Verify Scanned Matches</span>
            <span className="ml-auto bg-amber-100 text-amber-900 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
              Verify Required
            </span>
          </div>

          {/* Matches List */}
          <div className="flex flex-col gap-2">
            {matches.map((match: ScanMatch) => (
              <button
                key={match.productId}
                onClick={() => setSelectedMatch(match)}
                className={`flex items-center gap-3.5 p-3 rounded-xl border text-left transition-all ${
                  selectedMatch?.productId === match.productId
                    ? 'border-[#3B0FA0] bg-purple-50/50 shadow-sm'
                    : 'border-slate-200/80 bg-white hover:bg-slate-50'
                }`}
              >
                <img
                  src={getImageUrl(match.image)}
                  alt={match.name}
                  className="w-12 h-12 rounded-lg object-cover border border-slate-100 bg-slate-50 flex-shrink-0"
                  onError={(e) => (e.currentTarget.style.display = 'none')}
                />
                <div className="flex-1 min-w-0 space-y-0.5">
                  <p className="text-xs font-bold text-slate-800 truncate">{match.name}</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{match.brand} · Code: {match.code}</p>
                  <p className="text-xs font-extrabold text-slate-900">₹{match.price.toLocaleString('en-IN')}</p>
                </div>
                <div className="text-right flex-shrink-0 space-y-1">
                  <span className={`inline-block text-[9px] font-extrabold px-2 py-0.5 rounded-md ${
                    match.confidence >= 70 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {match.confidence}% match
                  </span>
                  <p className="text-[8px] text-slate-400 font-medium">Sim: {match.similarity}%</p>
                </div>
              </button>
            ))}
          </div>

          {/* Scanner Result Card for currently selected low-confidence item */}
          {selectedMatch && (
            <div className="border border-purple-100 bg-white p-4 rounded-xl shadow-inner mt-1">
              <div className="flex items-center gap-3">
                <img
                  src={getImageUrl(selectedMatch.image)}
                  alt={selectedMatch.name}
                  className="w-14 h-14 rounded-lg object-cover border border-slate-200/60 bg-slate-50"
                  onError={(e) => (e.currentTarget.style.display = 'none')}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-purple-950 truncate">{selectedMatch.name}</p>
                  <p className="text-[9px] text-slate-450 mt-0.5">{selectedMatch.brand} · Code: {selectedMatch.code}</p>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Confidence: <span className="font-bold text-[#3B0FA0]">{selectedMatch.confidence}%</span> | Similarity: <span className="font-bold text-blue-600">{selectedMatch.similarity}%</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-2 mt-1">
            <button
              onClick={reset}
              className="flex-1 py-2 text-slate-500 hover:text-slate-700 text-xs font-bold transition-all border border-slate-200 rounded-xl bg-white"
            >
              Cancel
            </button>
            <button
              onClick={retake}
              className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all rounded-xl flex items-center justify-center gap-1"
            >
              <RefreshCw className="h-3 w-3" />
              Retake Scan
            </button>
            <button
              disabled={!selectedMatch}
              onClick={handleConfirm}
              className="flex-1 py-2 bg-[#3B0FA0] hover:bg-[#5B21B6] text-white text-xs font-bold transition-all rounded-xl shadow-sm flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Add To Bill
            </button>
          </div>
        </div>
      )}

      {/* ── ERROR ── */}
      {state === 'error' && (
        <div className="flex flex-col items-center gap-4 py-8 px-4 bg-red-50 border border-red-150 rounded-2xl">
          <X className="w-8 h-8 text-red-500 bg-red-100 p-1.5 rounded-full" />
          <p className="text-xs text-red-700 text-center font-bold">{errorMessage}</p>
          <button
            onClick={retry}
            className="px-6 py-2 bg-red-650 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}
