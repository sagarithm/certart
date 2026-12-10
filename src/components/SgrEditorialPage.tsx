import Link from 'next/link';
import type { ReactNode } from 'react';
import { SgrBackdrop } from '@/components/SgrBackdrop';
import { SgrBodyClass } from '@/components/SgrBodyClass';
import { SgrDecodeLink, SgrDecodeText } from '@/components/SgrDecodeText';
import { SgrHeader } from '@/components/SgrHeader';

interface SgrEditorialPageProps {
  title: string;
  subtitle: string;
  jsonLd: Record<string, unknown>;
  currentPath?: string;
  eyebrow?: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  children: ReactNode;
}

export const EDITORIAL_NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/studio', label: 'Studio' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/faq', label: 'FAQs' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
] as const;

export function SgrEditorialNav({ currentPath }: { currentPath?: string }) {
  return (
    <nav className="sgr-editorial-nav sgr-mono" aria-label="CertArt pages">
      {EDITORIAL_NAV_LINKS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={currentPath === item.href ? 'page' : undefined}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function SgrEditorialPage({
  title,
  subtitle,
  jsonLd,
  currentPath,
  eyebrow,
  primaryCta,
  secondaryCta,
  children,
}: SgrEditorialPageProps) {
  return (
    <div className="sgr-page">
      <SgrBodyClass className="sgr-page-faq" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="sgr-backdrop">
        <SgrBackdrop />
      </div>
      <SgrHeader author />

      <main>
        <section className="sgr-faq-intro">
          {eyebrow ? <span className="sgr-mono sgr-editorial-meta">{eyebrow}</span> : null}
          <h1 className="sgr-title">
            <SgrDecodeText plain as="span">
              {title}
            </SgrDecodeText>
          </h1>
          <p className="sgr-subtitle">{subtitle}</p>
        </section>

        <article className="sgr-editorial">
          <div className="sgr-editorial-card">
            {children}

            {primaryCta || secondaryCta ? (
              <div className="sgr-editorial-actions">
                {primaryCta ? (
                  <Link href={primaryCta.href} className="sgr-make-btn sgr-mono">
                    {primaryCta.label}
                  </Link>
                ) : null}
                {secondaryCta ? (
                  <Link href={secondaryCta.href}>
                    <SgrDecodeLink className="sgr-mono">{secondaryCta.label}</SgrDecodeLink>
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>

          <SgrEditorialNav currentPath={currentPath} />
        </article>
      </main>
    </div>
  );
}
