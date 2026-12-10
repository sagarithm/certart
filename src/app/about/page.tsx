import type { Metadata } from 'next';
import Link from 'next/link';
import { SgrEditorialPage } from '@/components/SgrEditorialPage';
import { buildAboutGraphJsonLd, buildRouteMetadata } from '@/lib/seo';
import { SGR_SITE } from '@/lib/tokens';

export const metadata: Metadata = buildRouteMetadata({
  path: '/about',
  title: 'About | CertArt',
  description:
    'Learn how CertArt renders bulk certificates locally in your browser using HTML5 Canvas, signature knockout, custom fonts, CSV merge, and zero uploads.',
  ogDescription:
    'About CertArt by sagarithm: open-source bulk certificate generation built cleanly in your browser.',
  twitterDescription:
    'How CertArt generates print-ready certificate batches right in your browser with zero uploads.',
  ogAlt: 'About CertArt by sagarithm',
  keywords: [
    'about CertArt',
    'bulk certificate generator',
    'open source certificate studio',
    'Sagar Kewat',
    'sagarithm',
    'client-side CSV certificates',
  ],
});

export default function AboutPage() {
  const aboutGraphJsonLd = buildAboutGraphJsonLd();

  return (
    <SgrEditorialPage
      eyebrow="ABOUT CERTART"
      title="About"
      subtitle="Bulk certificate personalization engineered cleanly in your browser—so event organizers never trade participant privacy or visual craft for speed."
      jsonLd={aboutGraphJsonLd}
      currentPath="/about"
      primaryCta={{ label: 'OPEN STUDIO', href: '/studio' }}
      secondaryCta={{ label: 'EXPLORE 3D GALLERY →', href: '/' }}
    >
      <section className="sgr-editorial-section">
        <h2>Why CertArt exists</h2>
        <p>
          Issuing certificates after a hackathon, workshop, fellowship, or university cohort
          usually forces a tedious choice: manually exporting slides one name at a time, or
          uploading sensitive participant CSVs and organizer signatures into paid SaaS tools capped by
          credit limits. CertArt replaces that with a fast, MIT open-source browser studio that
          handles 10 or 5,000 recipients offline on your own device.
        </p>
      </section>

      <section className="sgr-editorial-section">
        <h2>Engineered for precision and speed</h2>
        <p>
          Every file generated in{' '}
          <Link href="/studio" className="sgr-editorial-inline-link">
            CertArt Studio
          </Link>{' '}
          is composed deterministically with HTML5 Canvas 2D—giving you real-time visual feedback
          and native batch packaging without backend bottlenecks.
        </p>
        <ul className="sgr-editorial-list">
          <li>
            <strong>Drag-and-Drop Layers &amp; Snap Guides:</strong> Move recipient names,
            citations, dates, credential IDs, signatures, and verification QR codes directly on
            canvas with automatic center snapping.
          </li>
          <li>
            <strong>Signature White-Paper Knockout:</strong> Upload photos of ink signatures on white
            paper or draw on the built-in pad, strip white pixels via soft-feather luma keying, and
            tint strokes cleanly to match light or dark layouts.
          </li>
          <li>
            <strong>Roster Diagnostics &amp; Auto Fit:</strong> Parse plain lists, CSV, or TSV
            rosters, detect duplicates automatically, jump to the longest recipient name to check fit,
            and auto-scale text safely within column bounds.
          </li>
        </ul>
      </section>

      <section className="sgr-editorial-section">
        <h2>Built by Sagarithm</h2>
        <p>
          CertArt is designed and engineered by{' '}
          <a
            href={SGR_SITE.authorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sgr-editorial-inline-link"
          >
            Sagar Kewat (sagarithm)
          </a>{' '}
          and released as MIT open source at{' '}
          <a
            href={SGR_SITE.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sgr-editorial-inline-link"
          >
            github.com/sagarithm/certart
          </a>{' '}
          alongside companion open tools like QRArt. Explore workflows in the{' '}
          <Link href="/faq" className="sgr-editorial-inline-link">
            FAQs
          </Link>{' '}
          or reach out via{' '}
          <Link href="/contact" className="sgr-editorial-inline-link">
            Contact
          </Link>
          .
        </p>
      </section>
    </SgrEditorialPage>
  );
}
