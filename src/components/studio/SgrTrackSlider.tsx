'use client';

import { useRef, useState } from 'react';

interface SgrTrackSliderProps {
  id: string;
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  unit: 'x' | '%' | 'px';
  onChange: (value: number) => void;
  onInteract?: () => void;
}

export function SgrTrackSlider({
  id,
  label,
  value,
  defaultValue,
  min,
  max,
  step,
  unit,
  onChange,
  onInteract,
}: SgrTrackSliderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const touchState = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    dragging: boolean;
  }>({ pointerId: null, startX: 0, startY: 0, dragging: false });
  const [active, setActive] = useState(false);

  const clamped = Math.min(max, Math.max(min, value));
  const pct = max === min ? 0 : ((clamped - min) / (max - min)) * 100;
  const changed = Math.abs(value - defaultValue) > 1e-6;
  const formatted =
    unit === 'x'
      ? `${value.toFixed(2)}×`
      : unit === 'px'
        ? `${Math.round(value)}`
        : `${Number.isInteger(step) ? Math.round(value) : value.toFixed(1)}%`;

  const applyTouchValue = (clientX: number) => {
    const input = inputRef.current;
    if (!input) return;
    const rect = input.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    const snapped = Math.round((frac * (max - min)) / step) * step + min;
    const next = Number(Math.min(max, Math.max(min, snapped)).toFixed(4));
    if (next !== value) onChange(next);
  };

  return (
    <div
      className={`sgr-slider${changed ? ' changed' : ''}${active ? ' active' : ''}`}
      data-for={id}
      style={{ '--sgr-p': `${pct}%` } as React.CSSProperties}
    >
      <div className="sgr-track">
        <input
          ref={inputRef}
          id={id}
          type="range"
          min={min}
          max={max}
          value={clamped}
          step={step}
          aria-label={label}
          onInput={(e) => {
            onInteract?.();
            onChange(Number((e.target as HTMLInputElement).value));
          }}
          onChange={(e) => {
            onInteract?.();
            onChange(Number(e.target.value));
          }}
          onDoubleClick={() => {
            onInteract?.();
            onChange(defaultValue);
          }}
          onPointerDown={(e) => {
            onInteract?.();
            if (e.pointerType === 'mouse') {
              setActive(true);
              return;
            }
            e.preventDefault();
            touchState.current = {
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              dragging: false,
            };
          }}
          onPointerMove={(e) => {
            const st = touchState.current;
            if (st.pointerId !== e.pointerId) return;
            const dx = e.clientX - st.startX;
            const dy = e.clientY - st.startY;
            if (!st.dragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
              st.dragging = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              setActive(true);
            }
            if (st.dragging) applyTouchValue(e.clientX);
          }}
          onPointerUp={(e) => {
            const st = touchState.current;
            if (e.pointerType === 'mouse') {
              setActive(false);
              return;
            }
            if (st.pointerId === e.pointerId) {
              if (!st.dragging && Math.abs(e.clientX - st.startX) < 8 && Math.abs(e.clientY - st.startY) < 8) {
                applyTouchValue(e.clientX);
              }
              touchState.current.pointerId = null;
              touchState.current.dragging = false;
              setActive(false);
            }
          }}
          onPointerCancel={() => {
            touchState.current.pointerId = null;
            touchState.current.dragging = false;
            setActive(false);
          }}
        />
        <i className="sgr-ticks" aria-hidden="true" />
        <span className="sgr-track-label">{label}</span>
        <span className="sgr-value">{formatted}</span>
        <button
          type="button"
          className="sgr-reset"
          aria-label={`Reset ${label.toLowerCase()}`}
          tabIndex={-1}
          onClick={() => {
            onInteract?.();
            onChange(defaultValue);
          }}
        >
          <i className="sgr-i sgr-i-reset" />
        </button>
      </div>
    </div>
  );
}
