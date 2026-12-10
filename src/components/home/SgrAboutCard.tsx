'use client';

import { useCallback, useRef } from 'react';
import { SGR_COLORS, SGR_SITE } from '@/lib/tokens';
import { SgrGlitchDrawer, scrambleGlitchText } from '@/components/home/SgrGlitchDrawer';

const COPY_BLOCKS = [
  'Bulk certificates crafted right in your browser. Upload templates, strip signature backgrounds, map CSV rosters, and drag fields cleanly.',
  'Export thousands of print-ready certificates as single multi-page PDFs, streaming ZIPs, PNGs, WebPs, or JPGs with zero server uploads.',
] as const;

export function SgrAboutCard() {
  const copyRefs = useRef<(HTMLParagraphElement | null)[]>([]);

  const handleAnimateFrame = useCallback((decodeT: number, tick: number) => {
    COPY_BLOCKS.forEach((fullText, idx) => {
      const p = copyRefs.current[idx];
      if (!p) return;
      p.textContent =
        decodeT >= 1 ? fullText : scrambleGlitchText(fullText, decodeT, tick + idx * 5);
    });
  }, []);

  const handleAnimateReset = useCallback(() => {
    COPY_BLOCKS.forEach((fullText, idx) => {
      const p = copyRefs.current[idx];
      if (p) p.textContent = fullText;
    });
  }, []);

  return (
    <SgrGlitchDrawer
      align="right"
      wrapClassName="sgr-about"
      panelId="sgr-about-panel"
      dialogLabel={`About ${SGR_SITE.name}`}
      closedLabel="ABOUT"
      openAriaLabel={`About ${SGR_SITE.name}`}
      closeAriaLabel="Close about panel"
      onAnimateFrame={handleAnimateFrame}
      onAnimateReset={handleAnimateReset}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          fontSize: '13.5px',
          lineHeight: 1.48,
        }}
      >
        <p
          ref={(el) => {
            copyRefs.current[0] = el;
          }}
          style={{ margin: 0, color: SGR_COLORS.bone }}
        >
          {COPY_BLOCKS[0]}
        </p>
        <p
          ref={(el) => {
            copyRefs.current[1] = el;
          }}
          style={{ margin: 0, color: SGR_COLORS.muted }}
        >
          {COPY_BLOCKS[1]}
        </p>
        <div
          className="sgr-mono"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '8px',
            borderTop: '1px solid rgba(242, 238, 232, 0.14)',
            color: SGR_COLORS.muted,
            fontSize: '11px',
          }}
        >
          <a
            href={SGR_SITE.authorUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: SGR_COLORS.bone }}
          >
            {`BY ${SGR_SITE.brand.toUpperCase()} ↗`}
          </a>
          <span>
            <span style={{ fontFamily: 'var(--sgr-sans)' }}>©</span>
            {SGR_SITE.copyright.replace('©', '')}
          </span>
        </div>
      </div>
    </SgrGlitchDrawer>
  );
}
