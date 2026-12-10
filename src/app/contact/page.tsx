import type { Metadata } from 'next';
import Link from 'next/link';
import { SgrEditorialPage } from '@/components/SgrEditorialPage';
import { buildContactGraphJsonLd, buildRouteMetadata } from '@/lib/seo';
import { SGR_SITE } from '@/lib/tokens';

export const metadata: Metadata = buildRouteMetadata({
  path: '/contact',
  title: 'Contact | CertArt',
  description:
    'Get in touch with CertArt and sagarithm for bug reports, commercial partnerships, custom certificate templates, or open-source inquiries.',
  ogDescription:
    'Reach CertArt (sagarithm) for product feedback, bug reports, or custom template inquiries.',
  twitterDescription:
    'Contact CertArt by sagarithm for support, feedback, and open-source collaboration.',
  ogAlt: 'Contact CertArt by sagarithm',
  keywords: [
    'contact CertArt',
    'CertArt support',
    'sagarithm contact',
    'Sagar Kewat',
    'custom certificate templates',
  ],
});

export default function ContactPage() {
  const contactGraphJsonLd = buildContactGraphJsonLd();

  return (
    <SgrEditorialPage
      eyebrow="GET IN TOUCH"
      title="Contact"
      subtitle="Reach out for bug reports, custom template collaborations, open-source contributions, or enterprise deployments."
      jsonLd={contactGraphJsonLd}
      currentPath="/contact"
      primaryCta={{ label: 'OPEN STUDIO', href: '/studio' }}
      secondaryCta={{ label: 'READ FAQS →', href: '/faq' }}
    >
      <section className="sgr-editorial-section">
        <h2>Direct Contact Channel</h2>
        <p>
          Reach out directly through{' '}
          <a
            href={SGR_SITE.contactUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sgr-editorial-inline-link"
          >
            sagarithm.me/contact
          </a>{' '}
          or email{' '}
          <a href={`mailto:${SGR_SITE.contactEmail}`} className="sgr-editorial-inline-link">
            {SGR_SITE.contactEmail}
          </a>
          . You can also connect or open issues on{' '}
          <a
            href={SGR_SITE.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sgr-editorial-inline-link"
          >
            GitHub (@sagarithm)
          </a>{' '}
          and{' '}
          <a
            href={SGR_SITE.xUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sgr-editorial-inline-link"
          >
            X (@thesagarithm)
          </a>
          .
        </p>
      </section>

      <section className="sgr-editorial-section">
        <h2>Feedback, Bug Reports &amp; Custom Fonts</h2>
        <p>
          Encountered an edge case with a custom <code>.ttf</code> font, complex CSV delimiter, or
          large multi-page PDF packet? Include your browser version and sample step-by-step details
          so we can reproduce and improve the engine quickly.
        </p>
      </section>

      <section className="sgr-editorial-section">
        <h2>Open Source &amp; Community Presets</h2>
        <p>
          CertArt&apos;s application source code is MIT open source at{' '}
          <a
            href={SGR_SITE.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sgr-editorial-inline-link"
          >
            github.com/sagarithm/certart
          </a>
          . Organizations, university clubs, and event organizers are welcome to self-host or
          contribute clean print-tested presets. Check{' '}
          <Link href="/about" className="sgr-editorial-inline-link">
            About CertArt
          </Link>{' '}
          and the{' '}
          <Link href="/faq" className="sgr-editorial-inline-link">
            FAQs
          </Link>{' '}
          for architecture and privacy guarantees.
        </p>
      </section>
    </SgrEditorialPage>
  );
}
