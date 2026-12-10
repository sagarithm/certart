'use client';

import Link from 'next/link';
import { useCallback, useRef } from 'react';
import { SGR_COLORS, SGR_SITE } from '@/lib/tokens';
import { SgrGlitchDrawer, scrambleGlitchText } from '@/components/home/SgrGlitchDrawer';

const PRIMARY_MENU_ITEMS = [
  { href: '/', label: 'Home', hint: '3D gallery' },
  { href: '/studio', label: 'Studio', hint: 'Batch maker' },
  { href: '/about', label: 'About', hint: 'How CertArt works' },
  { href: '/contact', label: 'Contact', hint: 'Support & credits' },
  { href: '/faq', label: 'FAQs', hint: 'Batch & PDF tips' },
] as const;

export function SgrMenuCard() {
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const handleAnimateFrame = useCallback((decodeT: number, tick: number) => {
    PRIMARY_MENU_ITEMS.forEach((item, idx) => {
      const span = labelRefs.current[idx];
      if (!span) return;
      span.textContent =
        decodeT >= 1 ? item.label : scrambleGlitchText(item.label, decodeT, tick + idx * 4);
    });
  }, []);

  const handleAnimateReset = useCallback(() => {
    PRIMARY_MENU_ITEMS.forEach((item, idx) => {
      const span = labelRefs.current[idx];
      if (span) span.textContent = item.label;
    });
  }, []);

  return (
    <SgrGlitchDrawer
      align="left"
      wrapClassName="sgr-menu"
      panelId="sgr-menu-panel"
      dialogLabel={`${SGR_SITE.name} navigation menu`}
      closedLabel="MENU"
      openAriaLabel={`Open ${SGR_SITE.name} menu`}
      closeAriaLabel="Close navigation menu"
      keepMounted
      onAnimateFrame={handleAnimateFrame}
      onAnimateReset={handleAnimateReset}
    >
      <nav aria-label="Primary navigation" className="sgr-menu-nav">
        <ul className="sgr-menu-list">
          {PRIMARY_MENU_ITEMS.map((item, idx) => (
            <li key={item.href}>
              <Link href={item.href} className="sgr-menu-item">
                <span
                  ref={(el) => {
                    labelRefs.current[idx] = el;
                  }}
                  className="sgr-menu-label"
                >
                  {item.label}
                </span>
                <span className="sgr-mono sgr-menu-hint">{item.hint}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div
          className="sgr-mono sgr-menu-footer"
          style={{
            borderTop: '1px solid rgba(242, 238, 232, 0.14)',
            color: SGR_COLORS.muted,
          }}
        >
          <div className="sgr-menu-legal">
            <Link href="/privacy" style={{ color: SGR_COLORS.bone }}>
              PRIVACY
            </Link>
            <Link href="/terms" style={{ color: SGR_COLORS.bone }}>
              TERMS
            </Link>
          </div>
          <span>{SGR_SITE.name.toUpperCase()}</span>
        </div>
      </nav>
    </SgrGlitchDrawer>
  );
}
