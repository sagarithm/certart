import type { Metadata } from 'next';
import Link from 'next/link';
import { SgrBackdrop } from '@/components/SgrBackdrop';
import { SgrBodyClass } from '@/components/SgrBodyClass';
import { SgrDecodeLink, SgrDecodeText } from '@/components/SgrDecodeText';
import { SgrEditorialNav } from '@/components/SgrEditorialPage';
import { SgrHeader } from '@/components/SgrHeader';
import { SgrFaqAccordion } from '@/components/studio/SgrFaqAccordion';
import { buildFaqGraphJsonLd, buildRouteMetadata } from '@/lib/seo';
import { SGR_SITE } from '@/lib/tokens';

export const metadata: Metadata = buildRouteMetadata({
  path: '/faq',
  title: 'FAQs | CertArt',
  description:
    'Answers to common questions about free bulk certificates in CertArt—CSV import, signature cleanup, custom fonts, privacy, and PDF or ZIP export.',
  ogDescription:
    'Everything you need to know about making free, print-ready certificate batches in CertArt.',
  twitterDescription:
    'Common questions about free bulk certificates, CSV merge, signature cleanup, privacy, and PDF export.',
  ogAlt: 'CertArt FAQs',
  keywords: [
    'CertArt FAQs',
    'bulk certificate generator questions',
    'remove white background signature',
    'client-side PDF certificate generator',
    'CSV mail merge certificates',
    'sagarithm',
  ],
});

export default function FaqPage() {
  const faqGraphJsonLd = buildFaqGraphJsonLd();

  return (
    <div className="sgr-page">
      <SgrBodyClass className="sgr-page-faq" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqGraphJsonLd) }}
      />
      <div className="sgr-backdrop">
        <SgrBackdrop />
      </div>
      <SgrHeader author />

      <main>
        <section className="sgr-faq-intro">
          <span className="sgr-mono sgr-editorial-meta">CERTART FAQS</span>
          <h1 className="sgr-title">
            <SgrDecodeText plain as="span">
              FAQs
            </SgrDecodeText>
          </h1>
          <p className="sgr-subtitle">
            Everything you need to know about making free, personalized certificate batches in
            CertArt—from CSV rosters to PDF export and privacy.
          </p>
        </section>

        <div className="sgr-editorial">
          <SgrFaqAccordion defaultOpen={0} />
          <nav className="sgr-faq-actions" aria-label="Primary actions">
            <Link href="/studio" className="sgr-make-btn sgr-mono">
              OPEN STUDIO
            </Link>
            <Link href="/">
              <SgrDecodeLink className="sgr-mono">EXPLORE 3D GALLERY →</SgrDecodeLink>
            </Link>
          </nav>
          <footer className="sgr-editorial-footer">
            <div className="sgr-editorial-credit sgr-mono">
              <a href={SGR_SITE.authorUrl} target="_blank" rel="noopener noreferrer">
                {`BY ${SGR_SITE.brand.toUpperCase()} ↗`}
              </a>
              <span>{SGR_SITE.copyright}</span>
            </div>
            <SgrEditorialNav currentPath="/faq" />
          </footer>
        </div>
      </main>
    </div>
  );
}
