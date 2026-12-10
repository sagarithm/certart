import type { Metadata } from 'next';
import Link from 'next/link';
import { SgrBackdrop } from '@/components/SgrBackdrop';
import { SgrBodyClass } from '@/components/SgrBodyClass';
import { SgrDecodeLink, SgrDecodeText } from '@/components/SgrDecodeText';
import { SgrHeader } from '@/components/SgrHeader';

export const metadata: Metadata = {
  title: 'Page Not Found | CertArt',
  description: 'This CertArt page could not be found.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <div className="sgr-page">
      <SgrBodyClass className="sgr-page-faq" />
      <div className="sgr-backdrop">
        <SgrBackdrop />
      </div>
      <SgrHeader author />

      <main>
        <section className="sgr-notfound" aria-labelledby="sgr-404-title">
          <SgrDecodeText className="sgr-mono sgr-notfound-code">ERROR 404</SgrDecodeText>
          <h1 id="sgr-404-title" className="sgr-title">
            <SgrDecodeText plain as="span">
              Page not found.
            </SgrDecodeText>
          </h1>
          <p className="sgr-subtitle">
            This credential route doesn&apos;t exist. Head back to the 3D showcase or design a
            certificate batch in the studio.
          </p>
          <div className="sgr-notfound-actions">
            <Link href="/" className="sgr-make-btn sgr-mono">
              BACK TO GALLERY
            </Link>
            <Link href="/studio">
              <SgrDecodeLink className="sgr-mono">OPEN STUDIO ↗</SgrDecodeLink>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
