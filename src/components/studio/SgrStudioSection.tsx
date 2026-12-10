'use client';

import type { CSSProperties, ReactNode } from 'react';

interface SgrStudioSectionProps {
  num: string;
  title: string;
  current: boolean;
  closed: boolean;
  onToggle: () => void;
  style?: CSSProperties;
  children: ReactNode;
}

export function SgrStudioSection({
  num,
  title,
  current,
  closed,
  onToggle,
  style,
  children,
}: SgrStudioSectionProps) {
  return (
    <section
      className={`sgr-section${current ? ' current' : ''}${closed ? ' closed' : ''}`}
      style={style}
    >
      <h2 onClick={onToggle}>
        <button type="button" className="sgr-section-toggle" aria-expanded={!closed}>
          <span className="sgr-num">{num}</span>
          {title}
        </button>
      </h2>
      <div className="sgr-section-body">
        <div>{children}</div>
      </div>
    </section>
  );
}
