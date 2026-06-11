// src/hooks/useProductScanner.ts
import { useState, useRef, useCallback } from 'react';
import api from '../api/client';

export type ScannerState =
  | 'idle'
  | 'camera-active'
  | 'captured'
  | 'scanning'
  | 'match-found'
  | 'low-confidence'
  | 'error';

export interface ScanMatch {
  productId: string;
  name: string;
  code: string;
  brand: string;
  price: number;
  image: string;
  confidence: number;
  similarity: number;
  exactBarcodeMatch?: boolean;
}

const HIGH_CONFIDENCE_THRESHOLD = 90;

export function useProductScanner() {
  const videoRef   = useRef<HTMLVideoElement>(null);
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const streamRef  = useRef<MediaStream | null>(null);

  const [state,          setState]          = useState<ScannerState>('idle');
  const [capturedImage,  setCapturedImage]  = useState<string | null>(null);
  const [matches,        setMatches]        = useState<ScanMatch[]>([]);
  const [selectedMatch,  setSelectedMatch]  = useState<ScanMatch | null>(null);
  const [errorMessage,   setErrorMessage]   = useState<string>('');

  // ── Camera ──────────────────────────────────────────────────────────────────

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width:      { ideal: 1280 },
          height:     { ideal: 720 },
        },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setState('camera-active');
    } catch (err: any) {
      let msg = 'Unable to access camera.';
      if (err.name === 'NotAllowedError')       msg = 'Camera permission denied. Please allow camera access in your browser settings and try again.';
      else if (err.name === 'NotFoundError')    msg = 'No camera found on this device.';
      else if (err.name === 'OverconstrainedError') msg = 'Camera does not support the required settings. Please try a different browser.';
      setErrorMessage(msg);
      setState('error');
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setState('idle');
    setCapturedImage(null);
    setMatches([]);
    setSelectedMatch(null);
  }, []);

  // ── Capture ──────────────────────────────────────────────────────────────────

  const captureFrame = useCallback(() => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCapturedImage(dataUrl);
    setState('captured');
  }, []);

  const retake = useCallback(() => {
    setCapturedImage(null);
    setMatches([]);
    setSelectedMatch(null);
    setState('camera-active');
  }, []);

  // ── Scan ─────────────────────────────────────────────────────────────────────

  const scanProduct = useCallback(async () => {
    if (!capturedImage) return;
    setMatches([]);
    setSelectedMatch(null);
    setState('scanning');

    try {
      const { data } = await api.post('/scanner/recognize', { image: capturedImage });

      if (!data.success || !data.matches?.length) {
        setErrorMessage('No matching products found. Please try a clearer photo.');
        setState('error');
        return;
      }

      const topMatch: ScanMatch = data.matches[0];
      setMatches(data.matches);
      setSelectedMatch(topMatch);

      if (topMatch.confidence >= HIGH_CONFIDENCE_THRESHOLD) {
        setState('match-found');
      } else {
        setState('low-confidence');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message ?? err.message ?? 'Recognition failed. Please try again.';
      setErrorMessage(msg);
      setState('error');
    }
  }, [capturedImage]);

  const retry = useCallback(() => {
    setCapturedImage(null);
    setMatches([]);
    setSelectedMatch(null);
    setErrorMessage('');
    setState('camera-active');
  }, []);

  const reset = useCallback(() => {
    stopCamera();
  }, [stopCamera]);

  return {
    videoRef, canvasRef,
    state, capturedImage, matches, selectedMatch, errorMessage,
    setSelectedMatch,
    startCamera, stopCamera, captureFrame, retake, scanProduct, retry, reset,
  };
}
