import type { Metadata } from 'next';
import Link from 'next/link';
import { SgrEditorialPage } from '@/components/SgrEditorialPage';
import { buildPrivacyGraphJsonLd, buildRouteMetadata } from '@/lib/seo';
import { SGR_SITE } from '@/lib/tokens';

export const metadata: Metadata = buildRouteMetadata({
  path: '/privacy',
  title: 'Privacy Policy | CertArt',
  description:
    'CertArt Privacy Policy: certificate rendering, CSV parsing, signature cleanup, and PDF/ZIP exports run 100% locally in your browser with zero uploads.',
  ogDescription:
    'Zero uploads, zero tracking cookies, 100% client-side bulk certificate privacy policy for CertArt.',
  twitterDescription:
    'How CertArt keeps participant rosters, signatures, and certificates private in your browser.',
  ogAlt: 'CertArt Privacy Policy',
  keywords: [
    'CertArt privacy policy',
    'private certificate generator',
    'no upload bulk certificate maker',
    'client-side CSV certificate tool',
    'sagarithm',
  ],
});

export default function PrivacyPage() {
  const privacyGraphJsonLd = buildPrivacyGraphJsonLd();

  return (
    <SgrEditorialPage
      eyebrow="EFFECTIVE DECEMBER 2026"
      title="Privacy Policy"
      subtitle="CertArt is engineered so participant names, CSV rosters, signature photos, and custom fonts stay strictly inside your browser."
      jsonLd={privacyGraphJsonLd}
      currentPath="/privacy"
      primaryCta={{ label: 'OPEN STUDIO', href: '/studio' }}
      secondaryCta={{ label: 'CONTACT US →', href: '/contact' }}
    >
      <section className="sgr-editorial-section">
        <h2>1. Zero File or Roster Uploads</h2>
        <p>
          Every step in CertArt Studio—template compositing, CSV/TSV roster parsing, custom font
          loading, signature white-background removal, verification QR rendering, PNG/WebP/JPG
          encoding, multi-page PDF assembly, and ZIP archiving—runs 100% locally in your browser via
          HTML5 Canvas 2D and Web APIs. Uploaded participant lists, credential IDs, signatures, and
          background designs are never uploaded to or stored on CertArt servers.
        </p>
      </section>

      <section className="sgr-editorial-section">
        <h2>2. Accounts, Cookies &amp; Local Browser Drafts</h2>
        <ul className="sgr-editorial-list">
          <li>
            <strong>No Accounts:</strong> CertArt requires no sign-up, login, email address, or
            subscription.
          </li>
          <li>
            <strong>No Advertising Trackers:</strong> CertArt does not use third-party ad networks,
            retargeting pixels, or cross-site tracking cookies.
          </li>
          <li>
            <strong>Local Draft Convenience:</strong> The Studio stores non-sensitive UI preferences
            and your working roster text locally inside <code>localStorage</code> (key{' '}
            <code>sgr-certart-draft-v1</code>) so an accidental refresh does not lose your draft.
            You can clear browser site storage at any time.
          </li>
        </ul>
      </section>

      <section className="sgr-editorial-section">
        <h2>3. Cookieless Analytics &amp; Outbound Links</h2>
        <p>
          CertArt uses privacy-first, cookieless Vercel Web Analytics solely to measure anonymous
          aggregate page views and route performance—without storing cookies, IP-based profiles,
          uploaded files, or participant rosters. Links pointing outside{' '}
          <code>certart.sagarithm.me</code>—such as{' '}
          <a
            href={SGR_SITE.authorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sgr-editorial-inline-link"
          >
            sagarithm.me
          </a>
          , GitHub, or X—are governed by those destinations&apos; own privacy policies.
        </p>
      </section>

      <section className="sgr-editorial-section">
        <h2>4. Open-Source Transparency &amp; Questions</h2>
        <p>
          Because CertArt&apos;s source code is openly published at{' '}
          <a
            href={SGR_SITE.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sgr-editorial-inline-link"
          >
            github.com/sagarithm/certart
          </a>
          , anyone can inspect the client-side engine directly. For privacy questions, visit the{' '}
          <Link href="/contact" className="sgr-editorial-inline-link">
            Contact page
          </Link>
          .
        </p>
      </section>
    </SgrEditorialPage>
  );
}
