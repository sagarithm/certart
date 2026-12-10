import type { Metadata } from 'next';
import Link from 'next/link';
import { SgrEditorialPage } from '@/components/SgrEditorialPage';
import { buildRouteMetadata, buildTermsGraphJsonLd } from '@/lib/seo';
import { SGR_SITE } from '@/lib/tokens';

export const metadata: Metadata = buildRouteMetadata({
  path: '/terms',
  title: 'Terms of Use | CertArt',
  description:
    'CertArt Terms of Use: MIT open-source terms, free personal and commercial rights for certificate exports, template ownership, and batch proofing guidelines.',
  ogDescription:
    'Free personal and commercial usage terms for certificates exported from CertArt Studio.',
  twitterDescription:
    'Terms covering free commercial certificate exports, template rights, and batch proofing in CertArt.',
  ogAlt: 'CertArt Terms of Use',
  keywords: [
    'CertArt terms of use',
    'free commercial certificate generator',
    'MIT open source certificate tool',
    'sagarithm',
  ],
});

export default function TermsPage() {
  const termsGraphJsonLd = buildTermsGraphJsonLd();

  return (
    <SgrEditorialPage
      eyebrow="EFFECTIVE DECEMBER 2026"
      title="Terms of Use"
      subtitle="Clear MIT open-source terms for running CertArt Studio and exporting free personal, educational, or commercial certificate batches."
      jsonLd={termsGraphJsonLd}
      currentPath="/terms"
      primaryCta={{ label: 'OPEN STUDIO', href: '/studio' }}
      secondaryCta={{ label: 'PRIVACY POLICY →', href: '/privacy' }}
    >
      <section className="sgr-editorial-section">
        <h2>1. MIT Open Source, Exports &amp; Brand Rights</h2>
        <p>
          CertArt&apos;s source code is released under the MIT License at{' '}
          <a
            href={SGR_SITE.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sgr-editorial-inline-link"
          >
            github.com/sagarithm/certart
          </a>
          . All certificates exported from CertArt Studio (PNG, WebP, JPG, single-page PDF,
          multi-page PDF, or ZIP archives) are yours to distribute for personal, educational,
          hackathon, event, or commercial programs at zero cost with zero watermarks or attribution
          requirement. The sagarithm and CertArt brand names, logos, showcase artwork, and brand
          guidelines remain all rights reserved to{' '}
          <a
            href={SGR_SITE.authorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sgr-editorial-inline-link"
          >
            Sagarithm (sagarithm.me)
          </a>
          .
        </p>
      </section>

      <section className="sgr-editorial-section">
        <h2>2. Responsibility for Templates, Fonts &amp; Signatures</h2>
        <p>
          You are solely responsible for the background artwork, custom font files, signatures,
          verification URLs, and participant records you supply into CertArt Studio. Confirm that
          you hold authorization to reproduce any uploaded brand marks, signatory assets, and font
          licenses before distributing certificates.
        </p>
      </section>

      <section className="sgr-editorial-section">
        <h2>3. Pre-Distribution Proofing</h2>
        <p>
          Always inspect your longest participant name using the Roster Diagnostics shortcut (
          <em>Jump to Longest</em>) and review a sample PDF or PNG before distributing hundreds or
          thousands of credentials. While CertArt warns on duplicate names and text overflow, final
          spelling, dates, credential IDs, and verification links remain your responsibility.
        </p>
      </section>

      <section className="sgr-editorial-section">
        <h2>4. Disclaimer</h2>
        <p>
          CertArt is provided &ldquo;as is&rdquo; under the MIT License without warranty of any kind.
          By using CertArt, you agree to these terms and our{' '}
          <Link href="/privacy" className="sgr-editorial-inline-link">
            Privacy Policy
          </Link>
          .
        </p>
      </section>
    </SgrEditorialPage>
  );
}
