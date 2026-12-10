'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { SgrPortalPopover } from '@/components/studio/SgrPortalPopover';

export interface SgrColorSwatch {
  id: string;
  label: string;
  hex: string;
}

const DEFAULT_COLOR_SWATCHES: readonly SgrColorSwatch[] = [
  { id: 'deep-ink', label: 'Deep Ink', hex: '#111111' },
  { id: 'warm-bone', label: 'Warm Bone', hex: '#F2EEE8' },
  { id: 'studio-spark', label: 'Studio Spark', hex: '#6F5FF2' },
  { id: 'navy-ink', label: 'Oxford Navy', hex: '#17284A' },
  { id: 'emerald-ink', label: 'Laurel Green', hex: '#184A38' },
  { id: 'medical-teal', label: 'Clinical Teal', hex: '#0D4C5C' },
  { id: 'crimson-ink', label: 'Academic Crimson', hex: '#6B1D2F' },
  { id: 'terracotta', label: 'Terracotta', hex: '#6B2F23' },
];

interface SgrColorFieldProps {
  label: string;
  ariaLabel: string;
  title?: string;
  value: string;
  swatches?: readonly SgrColorSwatch[];
  onChange: (hex: string) => void;
}

function normalizeHex(raw: string): string | null {
  const clean = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toUpperCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase()}`;
  }
  return null;
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const norm = normalizeHex(hex) ?? '#111111';
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return {
    h: Math.round(h * 360),
    s: max === 0 ? 0 : d / max,
    v: max,
  };
}

function hsvToHex(h: number, s: number, v: number): string {
  const hue = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = v - c;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hue < 60) [rp, gp, bp] = [c, x, 0];
  else if (hue < 120) [rp, gp, bp] = [x, c, 0];
  else if (hue < 180) [rp, gp, bp] = [0, c, x];
  else if (hue < 240) [rp, gp, bp] = [0, x, c];
  else if (hue < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];

  const toByte = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toByte(rp)}${toByte(gp)}${toByte(bp)}`;
}

export function SgrColorField({
  label,
  ariaLabel,
  title,
  value,
  swatches = DEFAULT_COLOR_SWATCHES,
  onChange,
}: SgrColorFieldProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const svPadRef = useRef<HTMLDivElement | null>(null);
  const hueBarRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState<{ h: number; s: number; v: number }>(() => hexToHsv(value));
  const [hexDraft, setHexDraft] = useState<string>(() => normalizeHex(value) ?? '#111111');

  useEffect(() => {
    const norm = normalizeHex(value);
    if (!norm) return;
    if (hsvToHex(hsv.h, hsv.s, hsv.v) !== norm) {
      queueMicrotask(() => {
        setHsv((prev) => {
          const parsed = hexToHsv(norm);
          return {
            h: parsed.s === 0 ? prev.h : parsed.h,
            s: parsed.s,
            v: parsed.v,
          };
        });
        setHexDraft(norm);
      });
    } else {
      queueMicrotask(() => setHexDraft(norm));
    }
  }, [value, hsv.h, hsv.s, hsv.v]);

  const applyHsv = useCallback(
    (next: { h: number; s: number; v: number }) => {
      setHsv(next);
      const hex = hsvToHex(next.h, next.s, next.v);
      setHexDraft(hex);
      onChange(hex);
    },
    [onChange]
  );

  const updateSvFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const box = svPadRef.current?.getBoundingClientRect();
      if (!box) return;
      const s = Math.max(0, Math.min(1, (clientX - box.left) / Math.max(1, box.width)));
      const v = Math.max(0, Math.min(1, 1 - (clientY - box.top) / Math.max(1, box.height)));
      applyHsv({ h: hsv.h, s, v });
    },
    [applyHsv, hsv.h]
  );

  const updateHueFromPointer = useCallback(
    (clientX: number) => {
      const box = hueBarRef.current?.getBoundingClientRect();
      if (!box) return;
      const ratio = Math.max(0, Math.min(1, (clientX - box.left) / Math.max(1, box.width)));
      applyHsv({ h: Math.round(ratio * 359), s: hsv.s, v: hsv.v });
    },
    [applyHsv, hsv.s, hsv.v]
  );

  const pureHueHex = hsvToHex(hsv.h, 1, 1);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`sgr-color-pick${open ? ' open' : ''}`}
        aria-label={ariaLabel}
        title={title}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sgr-color-dot" style={{ background: value }} aria-hidden="true" />
        <span>{label}</span>
      </button>

      <SgrPortalPopover
        open={open}
        anchorRef={triggerRef}
        onClose={() => setOpen(false)}
        width={252}
        align="right"
      >
        <div className="sgr-cpick" role="dialog" aria-label={ariaLabel}>
          <div
            ref={svPadRef}
            className="sgr-cpick-sv"
            style={{ backgroundColor: pureHueHex }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              updateSvFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                updateSvFromPointer(e.clientX, e.clientY);
              }
            }}
          >
            <i
              className="sgr-cpick-reticle"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: value,
              }}
            />
          </div>

          <div
            ref={hueBarRef}
            className="sgr-cpick-hue"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              updateHueFromPointer(e.clientX);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                updateHueFromPointer(e.clientX);
              }
            }}
          >
            <i className="sgr-cpick-thumb" style={{ left: `${(hsv.h / 360) * 100}%` }} />
          </div>

          <div className="sgr-cpick-row">
            <span className="sgr-color-dot" style={{ background: value }} />
            <input
              type="text"
              size={7}
              className="sgr-cpick-hex"
              aria-label="Hex color code"
              value={hexDraft}
              maxLength={7}
              onChange={(e) => {
                const raw = e.target.value;
                setHexDraft(raw);
                const norm = normalizeHex(raw);
                if (norm) onChange(norm);
              }}
            />
            <button type="button" className="sgr-pill-btn" onClick={() => setOpen(false)}>
              Done
            </button>
          </div>

          {swatches.length > 0 && (
            <div className="sgr-cpick-presets">
              {swatches.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  className="sgr-swatch"
                  title={sw.label}
                  aria-label={sw.label}
                  aria-pressed={value.toUpperCase() === sw.hex.toUpperCase()}
                  style={{ background: sw.hex }}
                  onClick={() => onChange(sw.hex)}
                />
              ))}
            </div>
          )}
        </div>
      </SgrPortalPopover>
    </>
  );
}
