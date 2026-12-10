import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';
import { buildRootGraphJsonLd } from '@/lib/seo';
import { SGR_SITE } from '@/lib/tokens';

const departureMono = localFont({
  src: '../../public/fonts/DepartureMono-Regular.woff2',
  weight: '400',
  style: 'normal',
  variable: '--font-sgr-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#E0DDEB',
  colorScheme: 'light',
};

export const metadata: Metadata = {
  metadataBase: new URL(SGR_SITE.domain),
  title: {
    default: 'CertArt | Turn one design into thousands',
    template: '%s',
  },
  description:
    'Generate personalized, print-ready certificates in bulk in your browser for free. No sign-up, no watermark, no uploads.',
  applicationName: SGR_SITE.name,
  authors: [{ name: SGR_SITE.brand, url: SGR_SITE.authorUrl }],
  creator: SGR_SITE.brand,
  publisher: SGR_SITE.brand,
  category: 'Design & Utilities',
  keywords: [
    'bulk certificate generator',
    'free certificate maker',
    'certificate template gallery',
    'CSV certificate mail merge',
    'multi-page PDF certificates',
    'signature background remover',
    'custom font certificate studio',
    'CertArt',
    'sagarithm',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-light.png', media: '(prefers-color-scheme: light)' },
      { url: '/favicon-dark.png', media: '(prefers-color-scheme: dark)' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: SGR_SITE.name,
    url: SGR_SITE.domain,
    title: 'CertArt | Turn one design into thousands',
    description:
      'Discover certificate templates across 12 styles and turn CSV lists and signatures into print-ready batches free.',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'CertArt by sagarithm' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CertArt | Turn one design into thousands',
    description:
      'Turn one certificate design into thousands in your browser—100% free.',
    images: ['/og-image.jpg'],
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  const rootGraphJsonLd = buildRootGraphJsonLd();

  return (
    <html lang="en" className={departureMono.variable}>
      <head>
        <link
          rel="preload"
          href="/fonts/GeneralSans-Variable.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/DepartureMono-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLMs Context" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(rootGraphJsonLd) }}
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
