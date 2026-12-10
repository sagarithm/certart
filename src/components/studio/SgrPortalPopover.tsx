'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

interface SgrPortalPopoverProps {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  minWidth?: number;
  width?: number;
  align?: 'left' | 'right';
  className?: string;
  children: ReactNode;
}

export function SgrPortalPopover({
  open,
  anchorRef,
  onClose,
  minWidth,
  width,
  align = 'left',
  className = '',
  children,
}: SgrPortalPopoverProps) {
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    minW?: number;
    maxW: number;
    width?: number;
    ready: boolean;
  }>({
    top: 0,
    left: 0,
    minW: undefined,
    maxW: 320,
    width: undefined,
    ready: false,
  });

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popEl = popoverRef.current;
    const margin = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxW = Math.max(160, vw - margin * 2);

    const targetW = width ? Math.min(width, maxW) : undefined;
    const targetMinW = width ? undefined : Math.min(minWidth ?? rect.width, maxW);
    const measuredW = targetW ?? Math.min(maxW, Math.max(targetMinW ?? rect.width, popEl?.offsetWidth ?? 0));
    const measuredH = Math.min(vh - margin * 2, popEl?.offsetHeight || 260);

    let left = align === 'right' ? rect.right - measuredW : rect.left;
    left = Math.max(margin, Math.min(left, vw - measuredW - margin));

    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const top =
      spaceBelow >= measuredH + 6 || spaceBelow >= spaceAbove
        ? Math.min(rect.bottom + 6, vh - measuredH - margin)
        : Math.max(margin, rect.top - measuredH - 6);

    setCoords({
      top: Math.round(Math.max(margin, top)),
      left: Math.round(left),
      minW: targetMinW ? Math.round(targetMinW) : undefined,
      maxW: Math.round(maxW),
      width: targetW ? Math.round(targetW) : undefined,
      ready: true,
    });
  }, [align, anchorRef, minWidth, width]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    const ro =
      typeof ResizeObserver !== 'undefined' && popoverRef.current
        ? new ResizeObserver(updatePosition)
        : null;
    if (ro && popoverRef.current) ro.observe(popoverRef.current);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (anchorRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, anchorRef, onClose, updatePosition]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="sagarithm sgr-popover-portal">
      <div
        ref={popoverRef}
        className={`sgr-popover${coords.ready ? ' ready' : ''}${className ? ` ${className}` : ''}`}
        style={{
          top: coords.top,
          left: coords.left,
          width: coords.width,
          minWidth: coords.minW,
          maxWidth: coords.maxW,
        }}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
