'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SGR_COLORS } from '@/lib/tokens';

export const GLITCH_OPEN_MS = 650;
export const GLITCH_DECODE_MS = 1100;
export const GLITCH_CHAR_STEP_MS = 35;

const PANEL_RADIUS = 20;
const BAR_POSITIONS = [0.08, 0.46, 0.83] as const;
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/';

export function scrambleGlitchText(text: string, progress: number, tick: number): string {
  const cutoff = Math.floor(progress * (text.length + 6)) - 6;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === ' ' || ch === '.' || ch === ',' || i < cutoff) {
      out += ch;
    } else if (i < cutoff + 6) {
      out += SCRAMBLE_CHARS[(i * 7 + tick * 13) % SCRAMBLE_CHARS.length];
    } else {
      out += ' ';
    }
  }
  return out;
}

interface SgrGlitchDrawerProps {
  align: 'left' | 'right';
  wrapClassName: string;
  panelId: string;
  dialogLabel: string;
  closedLabel: string;
  openAriaLabel: string;
  closeAriaLabel: string;
  keepMounted?: boolean;
  onAnimateFrame?: (decodeT: number, tick: number) => void;
  onAnimateReset?: () => void;
  children: ReactNode;
}

export function SgrGlitchDrawer({
  align,
  wrapClassName,
  panelId,
  dialogLabel,
  closedLabel,
  openAriaLabel,
  closeAriaLabel,
  keepMounted = false,
  onAnimateFrame,
  onAnimateReset,
  children,
}: SgrGlitchDrawerProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frameCallbackRef = useRef(onAnimateFrame);
  const resetCallbackRef = useRef(onAnimateReset);

  useEffect(() => {
    frameCallbackRef.current = onAnimateFrame;
    resetCallbackRef.current = onAnimateReset;
  }, [onAnimateFrame, onAnimateReset]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!open) {
      if (panel) {
        panel.style.opacity = '';
        panel.style.transform = '';
        panel.style.boxShadow = '';
      }
      resetCallbackRef.current?.();
      return;
    }

    if (!panel) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);

    if (reducedMotion) {
      panel.style.transform = 'none';
      panel.style.boxShadow = '0 20px 50px rgba(17, 17, 17, 0.28)';
      panel.style.opacity = '1';
      resetCallbackRef.current?.();
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('pointerdown', onPointerDown);
      };
    }

    const start = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      const elapsed = now - start;
      const openT = Math.min(1, elapsed / GLITCH_OPEN_MS);
      const eased = 1 - Math.pow(1 - openT, 3);
      const inv = 1 - eased;

      panel.style.opacity = String(Math.min(1, eased * 1.4));
      panel.style.transform = `perspective(700px) translateY(${inv * 70}%) rotateX(${inv * 38}deg) scaleX(${1 + inv * 0.14})`;
      panel.style.boxShadow =
        inv > 0.02
          ? `${inv * -12}px 0 ${inv * 18}px rgba(255, 40, 90, ${inv * 0.55}), ${inv * 12}px 0 ${inv * 18}px rgba(40, 170, 255, ${inv * 0.55})`
          : '0 20px 50px rgba(17, 17, 17, 0.28)';

      const barsVisible = elapsed < GLITCH_OPEN_MS * 0.8;
      barRefs.current.forEach((bar, idx) => {
        if (!bar) return;
        if (!barsVisible) {
          bar.style.opacity = '0';
          return;
        }
        const phase = Math.sin(elapsed * 0.045 + idx * 2.3);
        bar.style.opacity = phase > -0.2 ? String(0.75 * inv) : '0';
        bar.style.transform = `translate3d(${phase * 10}px, 0, 0) scaleX(${0.65 + (idx % 2) * 0.3})`;
      });

      const decodeT = Math.min(1, elapsed / GLITCH_DECODE_MS);
      const tick = Math.floor(elapsed / GLITCH_CHAR_STEP_MS);
      frameCallbackRef.current?.(decodeT, tick);

      if (elapsed < Math.max(GLITCH_OPEN_MS, GLITCH_DECODE_MS)) {
        rafId = requestAnimationFrame(animate);
      } else {
        panel.style.transform = 'none';
        panel.style.boxShadow = '0 20px 50px rgba(17, 17, 17, 0.28)';
        barRefs.current.forEach((bar) => {
          if (bar) bar.style.opacity = '0';
        });
        resetCallbackRef.current?.();
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const shouldRenderPanel = keepMounted || open;

  return (
    <div ref={wrapRef} className={wrapClassName}>
      {shouldRenderPanel && (
        <div
          id={panelId}
          ref={panelRef}
          className={`sgr-glitch-panel${open ? ' open' : ''}`}
          role="dialog"
          aria-label={dialogLabel}
          inert={keepMounted && !open ? true : undefined}
          style={{
            background: SGR_COLORS.ink,
            color: SGR_COLORS.bone,
            borderRadius: `${PANEL_RADIUS}px`,
            padding: '20px',
            overflow: 'hidden',
            transformOrigin: align === 'left' ? 'bottom left' : 'bottom right',
          }}
        >
          {BAR_POSITIONS.map((topRatio, idx) => (
            <div
              key={topRatio}
              ref={(el) => {
                barRefs.current[idx] = el;
              }}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${topRatio * 100}%`,
                height: idx === 1 ? '3px' : '2px',
                background: SGR_COLORS.glitchBar,
                opacity: 0,
                pointerEvents: 'none',
              }}
            />
          ))}
          {children}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? closeAriaLabel : openAriaLabel}
      >
        <span className="sgr-mono sgr-link-text">{open ? 'CLOSE ×' : closedLabel}</span>
      </button>
    </div>
  );
}
