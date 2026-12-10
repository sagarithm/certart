'use client';

import { useEffect, useRef } from 'react';
import { SgrDecodeText } from '@/components/SgrDecodeText';

const FOLLOW_LERP = 0.22;

export function SgrViewCursor({ disabled = false }: { disabled?: boolean }) {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const disabledRef = useRef(disabled);

  useEffect(() => {
    disabledRef.current = disabled;
    if (disabled && cursorRef.current) {
      cursorRef.current.classList.remove('on');
    }
  }, [disabled]);

  useEffect(() => {
    const cursorEl = cursorRef.current;
    if (!cursorEl) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let active = false;
    let rafId = 0;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (!active) return;
      curX += (targetX - curX) * FOLLOW_LERP;
      curY += (targetY - curY) * FOLLOW_LERP;
      cursorEl.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!active) {
        curX = targetX;
        curY = targetY;
        cursorEl.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
      }
      const overCard =
        !disabledRef.current &&
        e.target instanceof Element &&
        e.target.closest('[data-sgr-index]') !== null;

      active = overCard;
      cursorEl.classList.toggle('on', overCard);
    };

    const onLeave = () => {
      active = false;
      cursorEl.classList.remove('on');
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, []);

  return (
    <div ref={cursorRef} className="sgr-view-cursor" aria-hidden="true">
      <span>
        <SgrDecodeText plain className="sgr-mono">
          VIEW
        </SgrDecodeText>
      </span>
    </div>
  );
}
