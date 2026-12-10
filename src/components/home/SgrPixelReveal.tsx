'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { SGR_COLORS, SGR_GALLERY_REVEALED_EVENT } from '@/lib/tokens';
import { mulberry32 } from '@/lib/prng';

const CELLS_PER_ROW = 16;
const SPREAD = 0.6;
const JITTER = 0.4;
const REVEAL_MS = 900;
const MIN_WAIT_MS = 700;
const MAX_WAIT_MS = 2000;
const READY_THRESHOLD = 0.8;

export function SgrPixelReveal({
  containerRef,
  onReveal,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  onReveal?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const notifyRevealed = () => {
      window.__sgrGalleryRevealedAt = performance.now();
      window.dispatchEvent(new Event(SGR_GALLERY_REVEALED_EVENT));
      onReveal?.();
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      notifyRevealed();
      const hideTimer = window.setTimeout(() => setDone(true), 0);
      return () => clearTimeout(hideTimer);
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      notifyRevealed();
      const hideTimer = window.setTimeout(() => setDone(true), 0);
      return () => clearTimeout(hideTimer);
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let cellSize = Math.ceil(width / CELLS_PER_ROW);
    let cols = CELLS_PER_ROW;
    let rows = Math.ceil(height / cellSize);
    let thresholds: Float32Array = new Float32Array(0);

    const buildGrid = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cellSize = Math.max(8, Math.ceil(width / CELLS_PER_ROW));
      cols = CELLS_PER_ROW;
      rows = Math.ceil(height / cellSize);
      thresholds = new Float32Array(cols * rows);
      const rand = mulberry32(311);
      for (let r = 0; r < rows; r++) {
        const ny = rows > 1 ? 1 - r / (rows - 1) : 0;
        for (let c = 0; c < cols; c++) {
          thresholds[r * cols + c] = ny * SPREAD + rand() * JITTER;
        }
      }
    };

    const drawSolid = () => {
      ctx.fillStyle = SGR_COLORS.revealBg;
      ctx.fillRect(0, 0, width, height);
    };

    buildGrid();
    drawSolid();

    let dissolving = false;
    let dissolveStart = 0;
    let rafId = 0;
    let pollId = 0;
    let doneTimer = 0;
    const mountAt = performance.now();

    const stepDissolve = (now: number) => {
      const progress = Math.min(1, (now - dissolveStart) / REVEAL_MS);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = SGR_COLORS.revealBg;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (progress < thresholds[r * cols + c]) {
            ctx.fillRect(c * cellSize, r * cellSize, cellSize + 0.5, cellSize + 0.5);
          }
        }
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(stepDissolve);
      }
    };

    const beginDissolve = () => {
      if (dissolving) return;
      dissolving = true;
      clearInterval(pollId);
      dissolveStart = performance.now();
      notifyRevealed();
      rafId = requestAnimationFrame(stepDissolve);
      doneTimer = window.setTimeout(() => setDone(true), REVEAL_MS + 80);
    };

    const checkReady = () => {
      const elapsed = performance.now() - mountAt;
      if (elapsed >= MAX_WAIT_MS) {
        beginDissolve();
        return;
      }
      if (elapsed < MIN_WAIT_MS) return;

      const imgs = containerRef.current?.querySelectorAll('img');
      if (!imgs || imgs.length === 0) {
        beginDissolve();
        return;
      }

      let loaded = 0;
      imgs.forEach((img) => {
        if (img.complete && img.naturalWidth > 0) loaded++;
      });

      if (loaded / imgs.length >= READY_THRESHOLD) {
        beginDissolve();
      }
    };

    const onResize = () => {
      if (dissolving) return;
      buildGrid();
      drawSolid();
    };

    window.addEventListener('resize', onResize);
    pollId = window.setInterval(checkReady, 80);

    return () => {
      clearInterval(pollId);
      clearTimeout(doneTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [containerRef, onReveal]);

  if (done) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 950,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
}
