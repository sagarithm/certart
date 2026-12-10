'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { CertGalleryItem } from '@/data/showcase';

const CLOSE_MS = 200;

interface SgrViewerModalProps {
  item: CertGalleryItem;
  index: number;
  total: number;
  onClose: () => void;
  onStep: (delta: number) => void;
}

export function SgrViewerModal({ item, index, total, onClose, onStep }: SgrViewerModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number>(0);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const handleClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      onCloseRef.current();
    }, CLOSE_MS);
  }, []);

  useEffect(() => {
    return () => clearTimeout(closeTimerRef.current);
  }, []);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => modalRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onStep(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onStep(1);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [handleClose, onStep]);

  const countLabel = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

  return (
    <div
      ref={modalRef}
      className={closing ? 'sgr-viewer closing' : 'sgr-viewer'}
      role="dialog"
      aria-modal="true"
      aria-label={item.artwork}
      tabIndex={-1}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
    >
      <p className="sgr-viewer-count sgr-mono">{countLabel}</p>

      <button
        type="button"
        className="sgr-viewer-close sgr-mono"
        onClick={handleClose}
        aria-label="Close certificate viewer"
      >
        CLOSE ×
      </button>

      <div className="sgr-viewer-body">
        <div className="sgr-viewer-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.src} alt={`${item.artwork} certificate template preview`} />
        </div>

        <div className="sgr-viewer-meta">
          <p className="sgr-viewer-title">{item.artwork}</p>
        </div>

        <div className="sgr-viewer-actions">
          <button
            type="button"
            className="sgr-viewer-step sgr-mono"
            onClick={() => onStep(-1)}
          >
            ← PREV
          </button>

          <Link href={`/studio?template=${item.presetId}`} className="sgr-viewer-cta sgr-mono">
            MAKE ONE LIKE THIS
          </Link>

          <button
            type="button"
            className="sgr-viewer-step sgr-mono"
            onClick={() => onStep(1)}
          >
            NEXT →
          </button>
        </div>
      </div>
    </div>
  );
}
