'use client';

import { useEffect, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { SGR_GALLERY_REVEALED_EVENT } from '@/lib/tokens';

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/';
const TRAIL = 6;
const INTRO_DELAY_MS = 450;
const STUDIO_FALLBACK_MS = 3000;
const MOUNT_DURATION_MS = 700;
const HOVER_DURATION_MS = 420;
const STEP_MS = 45;

declare global {
  interface Window {
    __sgrGalleryRevealedAt?: number;
  }
}

function collectTextNodes(el: HTMLElement): Text[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node instanceof Text && node.data.trim()) {
      nodes.push(node);
    }
  }
  return nodes;
}

interface DecodeBaseProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  plain?: boolean;
  interactive?: boolean;
  as?: 'p' | 'span';
}

function SgrDecodeElement({
  children,
  plain = false,
  interactive = false,
  as = 'p',
  className,
  ...rest
}: DecodeBaseProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const textNodes = collectTextNodes(el);
    if (!textNodes.length) return;

    const originals = textNodes.map((n) => n.data);
    const totalLength = originals.join('').length;
    let rafId = 0;
    let active = false;
    let lastKey = '';
    let delayTimer = 0;

    const renderFrame = (progress: number, tick: number) => {
      const revealCount = Math.floor(progress * (totalLength + TRAIL)) - TRAIL;
      const key = `${revealCount}|${tick}`;
      if (key === lastKey) return;
      lastKey = key;

      let offset = 0;
      textNodes.forEach((node, idx) => {
        const text = originals[idx];
        let out = '';
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          const globalPos = offset + i;
          if (ch === ' ' || ch === '.' || ch === ',' || globalPos < revealCount) {
            out += ch;
          } else if (globalPos < revealCount + TRAIL) {
            out += SCRAMBLE_CHARS[(globalPos * 7 + tick * 13) % SCRAMBLE_CHARS.length];
          } else {
            out += ' ';
          }
        }
        node.data = out;
        offset += text.length;
      });
    };

    const runDecode = (durationMs: number, delayMs: number) => {
      cancelAnimationFrame(rafId);
      clearTimeout(delayTimer);
      active = false;

      if (delayMs > 0) {
        delayTimer = window.setTimeout(() => runDecode(durationMs, 0), delayMs);
        return;
      }

      const startAt = performance.now();
      active = true;
      lastKey = '';

      const step = (now: number) => {
        const elapsed = now - startAt;
        const progress = Math.min(1, elapsed / durationMs);
        if (progress >= 1) {
          textNodes.forEach((n, i) => {
            n.data = originals[i];
          });
          active = false;
          return;
        }
        renderFrame(progress, Math.floor(elapsed / STEP_MS));
        rafId = requestAnimationFrame(step);
      };

      rafId = requestAnimationFrame(step);
    };

    const isRevealed = typeof window.__sgrGalleryRevealedAt === 'number';
    if (!plain) {
      if (isRevealed) {
        runDecode(MOUNT_DURATION_MS, INTRO_DELAY_MS);
      } else {
        const onReveal = () => runDecode(MOUNT_DURATION_MS, INTRO_DELAY_MS);
        window.addEventListener(SGR_GALLERY_REVEALED_EVENT, onReveal, { once: true });
        delayTimer = window.setTimeout(() => {
          window.removeEventListener(SGR_GALLERY_REVEALED_EVENT, onReveal);
          runDecode(MOUNT_DURATION_MS, 0);
        }, STUDIO_FALLBACK_MS);
      }
    }

    const onEnter = () => {
      if (!active && interactive) runDecode(HOVER_DURATION_MS, 0);
    };

    if (interactive) {
      el.addEventListener('pointerenter', onEnter);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(delayTimer);
      if (interactive) el.removeEventListener('pointerenter', onEnter);
      textNodes.forEach((n, i) => {
        n.data = originals[i];
      });
    };
  }, [plain, interactive]);

  if (as === 'span') {
    return (
      <span ref={ref as React.RefObject<HTMLSpanElement>} className={className} {...rest}>
        {children}
      </span>
    );
  }
  return (
    <p ref={ref as React.RefObject<HTMLParagraphElement>} className={className} {...rest}>
      {children}
    </p>
  );
}

export function SgrDecodeText(props: DecodeBaseProps) {
  return <SgrDecodeElement {...props} />;
}

export function SgrDecodeLink({ className = 'sgr-mono', children, ...rest }: DecodeBaseProps) {
  return (
    <SgrDecodeElement
      as="span"
      plain
      interactive
      className={className ? `${className} sgr-link-text` : 'sgr-link-text'}
      {...rest}
    >
      {children}
    </SgrDecodeElement>
  );
}
