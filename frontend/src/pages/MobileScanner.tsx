import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Camera,
  CameraOff,
  Upload,
  Loader2,
  CheckCircle,
  AlertTriangle,
  QrCode,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';
import client from '../api/client';

export default function MobileScanner() {
  const { sessionId = 'demo' } = useParams();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Scanner States
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [scanResult, setScanResult] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Check camera support
  const hostname = window.location.hostname;
  const isSecure = window.isSecureContext || hostname === 'localhost' || hostname === '127.0.0.1';

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.warn('navigator.mediaDevices.getUserMedia is not supported in this context.');
      setErrorMsg('Camera stream unsupported on this connection. Launching native camera...');
      setTimeout(() => {
        fileInputRef.current?.click();
      }, 500);
      return;
    }

    try {
      const constraints = {
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Could not open camera stream. Launching native camera...');
      toast.error('Camera access denied or unsupported. Using native camera...');
      setTimeout(() => {
        fileInputRef.current?.click();
      }, 800);
    }
  };

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const base64ToBlob = (base64: string, mimeType: string) => {
    const parts = base64.split(',');
    const byteCharacters = atob(parts[1] !== undefined ? parts[1] : parts[0]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  };

  const resizeImage = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      // Check if base64 size > ~2MB (approx 2,796,202 characters for 2MB)
      const isLarge = base64Str.length > 2700000;
      const maxDim = isLarge ? 1280 : 1280; // Default to 1280 max
      const quality = isLarge ? 0.85 : 0.95;

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(base64Str);
          return;
        }

        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }

        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => {
        resolve(base64Str);
      };
      img.src = base64Str;
    });
  };

  const handleCapture = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw frame at native stream size first
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const b64 = canvas.toDataURL('image/jpeg', 0.95);
    setCapturedImage(b64);
    stopCamera();
    
    // Resize and upload
    const resizedB64 = await resizeImage(b64);
    uploadAndProcess(resizedB64);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    stopCamera();
    const reader = new FileReader();
    reader.onload = async () => {
      const b64 = String(reader.result || '');
      setCapturedImage(b64);
      
      // Resize and upload
      const resizedB64 = await resizeImage(b64);
      uploadAndProcess(resizedB64);
    };
    reader.readAsDataURL(file);
  };

  const uploadAndProcess = async (base64Data: string, retryCount = 0) => {
    setAnalyzing(true);
    setErrorMsg(null);
    setScanResult(null);

    try {
      // Fallback base64 prefix cleanup
      const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
      const blob = base64ToBlob(cleanBase64, 'image/jpeg');
      const fd = new FormData();
      fd.append('image', blob, `capture-${sessionId}.jpg`);

      const res = await client.post(`/scanner/${sessionId}/upload`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setScanResult(res.data.data);
        if (res.data.data?.matchResult?.matched) {
          toast.success('Product details scanned and matched!');
        } else {
          toast.success('Image captured and analyzed!');
        }
      } else {
        throw new Error(res.data?.error || 'OCR service returned error');
      }
    } catch (err: any) {
      console.error(err);
      if (retryCount < 1) {
        console.log('Retrying upload...');
        setTimeout(() => uploadAndProcess(base64Data, retryCount + 1), 1000);
        return;
      }
      setErrorMsg(err.message || 'Image processing failed. Try again.');
      toast.error(err.message || 'Network error or AI service offline. Please try again.');
    } finally {
      if (retryCount >= 1 || !setErrorMsg) {
         setAnalyzing(false);
      }
    }
  };

  const handleResetScan = () => {
    setCapturedImage(null);
    setScanResult(null);
    setErrorMsg(null);
    startCamera();
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-4 font-body select-none">
      
      {/* Header bar */}
      <header className="flex items-center justify-between py-3 border-b border-slate-900">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🪣</span>
          <div>
            <h1 className="font-heading font-extrabold text-sm tracking-tight leading-none text-white">PaintFlow Mobile</h1>
            <p className="text-[9px] text-purple-400 font-bold uppercase tracking-wider mt-0.5">Linked Scanner session</p>
          </div>
        </div>
        <span className="px-2.5 py-1 bg-purple-900/50 border border-purple-500/20 text-purple-250 text-[9px] font-bold rounded-full">
          ID: {sessionId.substring(0, 8)}...
        </span>
      </header>

      {/* Main interactive area */}
      <div className="flex-1 my-4 flex flex-col justify-center items-center">
        {analyzing ? (
          /* ==========================================
              AI PROCESSING LOADER
              ========================================== */
          <div className="text-center py-14 space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-[#5B21B6] mx-auto" />
            <h4 className="font-heading font-extrabold text-base text-white">Analyzing Paint Can</h4>
            <p className="text-slate-400 text-xs max-w-[240px]">
              Extracting brand text, color numbers, size, and matching paint products in real-time...
            </p>
          </div>
        ) : scanResult ? (
          /* ==========================================
              SCAN RESULT DETAILS DISPLAY
              ========================================== */
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-5">
            <div className="text-center space-y-1.5 pb-4 border-b border-slate-800">
              {scanResult.matchResult?.matched ? (
                <div className="flex flex-col items-center gap-1">
                  <CheckCircle className="h-10 w-10 text-emerald-500" />
                  <span className="text-xs font-extrabold text-emerald-500">✓ Product Captured!</span>
                  <span className="text-[10px] text-slate-400">Match Confidence: {scanResult.matchResult?.confidence}%</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <AlertTriangle className="h-10 w-10 text-amber-500" />
                  <span className="text-xs font-extrabold text-amber-500">Captured for New Product</span>
                  <span className="text-[10px] text-slate-400">Barcode / EAN extracted</span>
                </div>
              )}
            </div>

            {/* Fields table */}
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-800/40">
                <span className="text-slate-450">Detected Name</span>
                <span className="font-bold text-white truncate max-w-[180px]">
                  {scanResult.ocrResult?.productName || scanResult.ocrResult?.rawText || 'Unknown'}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-800/40">
                <span className="text-slate-450">Brand Label</span>
                <span className="font-bold text-white">{scanResult.ocrResult?.brand || 'N/A'}</span>
              </div>
              <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-800/40">
                <span className="text-slate-450">Volume/Size</span>
                <span className="font-bold text-white">{scanResult.ocrResult?.size || 'N/A'}</span>
              </div>
              <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-800/40">
                <span className="text-slate-450">Color Code</span>
                <span className="font-bold text-white">{scanResult.ocrResult?.color || 'N/A'}</span>
              </div>
            </div>

            <button
              onClick={handleResetScan}
              className="w-full bg-[#3B0FA0] hover:bg-[#5B21B6] text-white font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-2 transition-all"
            >
              <RefreshCw className="h-4 w-4" />
              Scan Another Paint Can
            </button>
          </div>
        ) : (
          /* ==========================================
              CAMERA SHUTTER / PREVIEW FEED
              ========================================== */
          <div className="w-full max-w-sm flex flex-col items-center">
            {cameraActive ? (
              <div className="relative w-full h-[400px] bg-black rounded-3xl overflow-hidden border border-slate-800 shadow-md">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                {/* Target overlay guide */}
                <div className="absolute inset-8 border border-white/20 rounded-2xl pointer-events-none flex items-center justify-center">
                  <div className="w-12 h-0.5 bg-purple-500/50 animate-pulse absolute" />
                </div>
              </div>
            ) : (
              <div className="w-full h-[400px] bg-slate-900/50 border border-slate-800 rounded-3xl flex flex-col items-center justify-center text-center p-6 space-y-4">
                <CameraOff className="h-10 w-10 text-slate-500" />
                <h5 className="text-xs font-bold text-slate-400">Camera Feed Blocked / Disabled</h5>
                {errorMsg && <p className="text-[10px] text-slate-500 max-w-[200px]">{errorMsg}</p>}
              </div>
            )}

            {/* Shutter capture controls */}
            <div className="w-full flex items-center justify-center gap-4 mt-6">
              {cameraActive ? (
                <button
                  onClick={handleCapture}
                  className="h-16 w-16 bg-white hover:bg-slate-100 text-slate-950 rounded-full border-4 border-slate-800 flex items-center justify-center transition-all shadow-md"
                >
                  <div className="h-10 w-10 bg-red-600 rounded-full" />
                </button>
              ) : (
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <button
                  onClick={startCamera}
                  className="px-5 py-2.5 bg-purple-900/80 hover:bg-purple-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <Camera className="h-4 w-4" /> Start Video Stream
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-2.5 bg-slate-850 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <Upload className="h-4 w-4" /> Use Native Camera
                </button>
              </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer / Alternate Upload Button */}
      <footer className="border-t border-slate-900 pt-4 flex flex-col items-center space-y-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileUpload}
          className="hidden"
        />
        {!scanResult && !analyzing && (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full max-w-xs py-3 border border-slate-800 hover:bg-slate-900/40 text-slate-400 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <Upload className="h-4 w-4" />
            Upload Picture Directly
          </button>
        )}
        <p className="text-[9px] text-slate-600 font-medium">Powered by PaintFlow EasyOCR AI Engine</p>
      </footer>

      {/* Hidden elements for capture rendering */}
      <canvas ref={canvasRef} className="hidden" />
    </main>
  );
}
