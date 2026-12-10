import type { Metadata } from 'next';
import '@/styles/sagarithm.css';
import { SgrBackdrop } from '@/components/SgrBackdrop';
import { SgrBodyClass } from '@/components/SgrBodyClass';
import { SgrHeader } from '@/components/SgrHeader';
import { SgrCertStudioWorkspace } from '@/components/studio/SgrCertStudioWorkspace';
import { buildRouteMetadata, buildStudioGraphJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildRouteMetadata({
  path: '/studio',
  title: 'CertArt Studio | Free Bulk Certificate Generator',
  description:
    'Upload a template, clean white signatures, merge CSV names with custom fonts, and export PNG, WebP, or multi-page PDF free with zero uploads.',
  ogDescription:
    'Turn any certificate template, handwritten signature, and CSV list into print-ready batches in your browser. Free PDF, PNG & ZIP export.',
  twitterDescription:
    'Personalize and batch export certificates in your browser. Free PDF, ZIP & PNG, no sign-up.',
  ogAlt: 'CertArt Studio by sagarithm',
  keywords: [
    'CertArt Studio',
    'free bulk certificate generator',
    'CSV certificate mail merge',
    'remove signature white background',
    'custom font certificate maker',
    'multi-page PDF certificate export',
    'batch ZIP certificates',
    'no watermark certificate generator',
    'sagarithm',
  ],
});

export default function StudioPage() {
  const studioGraphJsonLd = buildStudioGraphJsonLd();

  return (
    <div className="sgr-page">
      <SgrBodyClass className="sgr-page-studio" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(studioGraphJsonLd) }}
      />
      <div className="sgr-backdrop">
        <SgrBackdrop />
      </div>
      <SgrHeader author />
      <section className="sagarithm-tool">
        <h1 className="sgr-sr-only">Design and export batch certificates locally</h1>
        <SgrCertStudioWorkspace />
      </section>
    </div>
  );
}
