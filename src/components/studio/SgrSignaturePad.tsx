'use client';

import { useEffect, useRef, useState } from 'react';

interface SgrSignaturePadProps {
  onApply: (signatureCanvas: HTMLCanvasElement, label: string) => void;
  onClose: () => void;
}

export function SgrSignaturePad({ onApply, onClose }: SgrSignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const [hasStrokes, setHasStrokes] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 760;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const toCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
    };
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    lastPtRef.current = null;
    drawingRef.current = false;
    setHasStrokes(false);
  };

  const handleApply = () => {
    const src = canvasRef.current;
    if (!src || !hasStrokes) return;
    const srcCtx = src.getContext('2d', { willReadFrequently: true });
    if (!srcCtx) return;

    const { data, width, height } = srcCtx.getImageData(0, 0, src.width, src.height);
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let found = false;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 8) {
          found = true;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (!found) return;
    const pad = 12;
    const cropX = Math.max(0, minX - pad);
    const cropY = Math.max(0, minY - pad);
    const cropW = Math.min(width - cropX, maxX - minX + 1 + pad * 2);
    const cropH = Math.min(height - cropY, maxY - minY + 1 + pad * 2);

    const trimmed = document.createElement('canvas');
    trimmed.width = Math.max(24, cropW);
    trimmed.height = Math.max(24, cropH);
    const trimCtx = trimmed.getContext('2d');
    if (trimCtx) {
      trimCtx.drawImage(src, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
    }
    onApply(trimmed, 'Drawn Signature.png');
  };

  return (
    <div className="sgr-signpad-box" role="region" aria-label="Draw signature pad">
      <div className="sgr-labelrow">
        <span>Draw Signature</span>
        <span className="sgr-value">{hasStrokes ? 'READY' : 'SIGN BELOW'}</span>
      </div>
      <canvas
        ref={canvasRef}
        className="sgr-signpad-canvas"
        aria-label="Signature drawing canvas"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          drawingRef.current = true;
          const pt = toCanvasPoint(e.clientX, e.clientY);
          lastPtRef.current = pt;
          const ctx = canvasRef.current?.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#111111';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
            ctx.fill();
            setHasStrokes(true);
          }
        }}
        onPointerMove={(e) => {
          if (!drawingRef.current) return;
          const pt = toCanvasPoint(e.clientX, e.clientY);
          const prev = lastPtRef.current ?? pt;
          const ctx = canvasRef.current?.getContext('2d');
          if (ctx) {
            ctx.strokeStyle = '#111111';
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = e.pressure && e.pressure > 0 ? 4 + e.pressure * 4 : 6;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(pt.x, pt.y);
            ctx.stroke();
            setHasStrokes(true);
          }
          lastPtRef.current = pt;
        }}
        onPointerUp={() => {
          drawingRef.current = false;
          lastPtRef.current = null;
        }}
        onPointerCancel={() => {
          drawingRef.current = false;
          lastPtRef.current = null;
        }}
      />
      <div className="flex items-center justify-between gap-2 mt-2">
        <div className="flex items-center gap-1.5">
          <button type="button" className="sgr-pill-btn" onClick={handleClear}>
            Clear
          </button>
          <button type="button" className="sgr-pill-btn" onClick={onClose}>
            Close
          </button>
        </div>
        <button
          type="button"
          className="sgr-pill-btn active"
          disabled={!hasStrokes}
          onClick={handleApply}
        >
          Apply Signature
        </button>
      </div>
    </div>
  );
}
