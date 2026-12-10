import type { Metadata } from 'next';
import { SgrBodyClass } from '@/components/SgrBodyClass';
import { SgrGallery3D } from '@/components/home/SgrGallery3D';
import { buildHomeGraphJsonLd, buildRouteMetadata } from '@/lib/seo';

export const metadata: Metadata = buildRouteMetadata({
  path: '/',
  title: 'CertArt | Turn one design into thousands',
  description:
    'Explore free certificate templates and generate personalized bulk certificates from your own design and CSV list in your browser—free, no sign-up.',
  ogDescription:
    'Discover 24 certificate designs across 12 styles and personalize print-ready batches free in your browser.',
  twitterDescription:
    'Turn one certificate design into thousands in your browser—100% free.',
  ogAlt: 'CertArt by sagarithm',
  keywords: [
    'CertArt',
    'bulk certificate generator',
    'certificate template gallery',
    'free certificate maker',
    'CSV certificate mail merge',
    'multi-page certificate PDF',
    'sagarithm',
  ],
});

export default function HomePage() {
  const homeGraphJsonLd = buildHomeGraphJsonLd();

  return (
    <>
      <SgrBodyClass className="sgr-page-home" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeGraphJsonLd) }}
      />
      <main>
        <SgrGallery3D />
      </main>
    </>
  );
}
