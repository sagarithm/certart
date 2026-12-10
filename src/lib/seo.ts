import type { Metadata } from 'next';
import { CERT_FAQS, CERT_GALLERY_ITEMS } from '@/data/showcase';
import { SGR_SITE } from '@/lib/tokens';

export const SGR_INDEXNOW_KEY = '9a4c8e12b5d74018b3f0e219c6a4d812';

interface RouteMetaInput {
  path: string;
  title: string;
  description: string;
  ogDescription: string;
  twitterDescription: string;
  ogAlt: string;
  keywords: string[];
}

export function buildRouteMetadata({
  path,
  title,
  description,
  ogDescription,
  twitterDescription,
  ogAlt,
  keywords,
}: RouteMetaInput): Metadata {
  const fullUrl = path === '/' ? SGR_SITE.domain : `${SGR_SITE.domain}${path}`;
  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: path,
      languages: {
        'en-US': fullUrl,
        'x-default': fullUrl,
      },
    },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      siteName: SGR_SITE.name,
      url: fullUrl,
      title,
      description: ogDescription,
      images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: ogAlt }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: twitterDescription,
      images: ['/og-image.jpg'],
    },
  };
}

const CREATOR_ID = `${SGR_SITE.domain}/#creator`;
const WEBSITE_ID = `${SGR_SITE.domain}/#website`;

export function buildRootGraphJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': CREATOR_ID,
        name: SGR_SITE.creatorName,
        alternateName: SGR_SITE.brand,
        url: SGR_SITE.authorUrl,
        sameAs: [SGR_SITE.authorUrl, SGR_SITE.githubUrl, SGR_SITE.xUrl],
        memberOf: {
          '@type': 'Organization',
          name: SGR_SITE.brand,
          url: SGR_SITE.authorUrl,
        },
      },
      {
        '@type': 'Organization',
        '@id': `${SGR_SITE.authorUrl}/#org`,
        name: SGR_SITE.brand,
        url: SGR_SITE.authorUrl,
        founder: { '@id': CREATOR_ID },
        contactPoint: {
          '@type': 'ContactPoint',
          url: SGR_SITE.contactPageUrl,
          email: SGR_SITE.contactEmail,
          contactType: 'customer support',
          availableLanguage: 'English',
        },
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: SGR_SITE.name,
        alternateName: ['CertArt Studio', 'certart.sagarithm.me'],
        url: SGR_SITE.domain,
        description:
          'MIT open-source client-side bulk certificate generator and template showcase by sagarithm.',
        inLanguage: 'en-US',
        publisher: { '@id': `${SGR_SITE.authorUrl}/#org` },
        creator: { '@id': CREATOR_ID },
      },
    ],
  };
}

export function buildHomeGraphJsonLd() {
  const galleryId = `${SGR_SITE.domain}/#gallery`;
  const pageId = `${SGR_SITE.domain}/#webpage`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': pageId,
        url: SGR_SITE.domain,
        name: 'CertArt | Turn one design into thousands',
        description:
          'Explore free certificate templates and generate personalized bulk certificates from your own design and CSV list in your browser—free, no sign-up.',
        inLanguage: 'en-US',
        isPartOf: { '@id': WEBSITE_ID },
        mainEntity: { '@id': galleryId },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: `${SGR_SITE.domain}/og-image.jpg`,
          width: 1200,
          height: 630,
        },
        creator: { '@id': CREATOR_ID },
      },
      {
        '@type': 'ImageGallery',
        '@id': galleryId,
        name: 'CertArt Showcase Gallery',
        description:
          '24 curated certificate designs across 12 industry presets rendered in interactive 3D by CertArt.',
        url: SGR_SITE.domain,
        numberOfItems: CERT_GALLERY_ITEMS.length,
        creator: { '@id': CREATOR_ID },
        associatedMedia: CERT_GALLERY_ITEMS.map((item) => ({
          '@type': 'ImageObject',
          name: item.artwork,
          contentUrl: `${SGR_SITE.domain}${item.src}`,
          thumbnailUrl: `${SGR_SITE.domain}/gallery/480/${item.id}.webp`,
          encodingFormat: 'image/webp',
          width: 800,
          height: 800,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${SGR_SITE.domain}/#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: SGR_SITE.domain,
          },
        ],
      },
    ],
  };
}

export function buildStudioGraphJsonLd() {
  const pageId = `${SGR_SITE.studioUrl}#webpage`;
  const appId = `${SGR_SITE.studioUrl}#app`;
  const howToId = `${SGR_SITE.studioUrl}#howto`;
  const breadcrumbId = `${SGR_SITE.studioUrl}#breadcrumb`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': pageId,
        url: SGR_SITE.studioUrl,
        name: `${SGR_SITE.name} Studio | Free Bulk Certificate Generator`,
        description:
          'Upload a template, clean white signatures, merge CSV names with custom fonts, and export PNG, WebP, or multi-page PDF free with zero uploads.',
        inLanguage: 'en-US',
        isPartOf: { '@id': WEBSITE_ID },
        mainEntity: { '@id': appId },
        breadcrumb: { '@id': breadcrumbId },
      },
      {
        '@type': ['WebApplication', 'SoftwareApplication'],
        '@id': appId,
        name: `${SGR_SITE.name} Studio`,
        url: SGR_SITE.studioUrl,
        applicationCategory: 'DesignApplication',
        operatingSystem: 'Any (Runs locally in the web browser)',
        browserRequirements: 'Requires HTML5 Canvas 2D and JavaScript',
        isAccessibleForFree: true,
        license: 'https://opensource.org/licenses/MIT',
        softwareVersion: SGR_SITE.version,
        codeRepository: SGR_SITE.repoUrl,
        screenshot: `${SGR_SITE.domain}/og-image.jpg`,
        featureList: [
          '100% client-side bulk certificate rendering with zero server uploads or watermarks',
          '12 industry starter templates plus PNG, JPG, WebP, and SVG custom upload',
          'Built-in Sans, Mono, Serif, and Italic typefaces plus local .ttf, .otf, and .woff2 custom fonts',
          'CSV, TSV, and plain roster mail merge with {token} placeholders and duplicate/overflow diagnostics',
          'Custom calendar date picker, issue time & timezone tokens, and optional Credential IDs',
          'Signature white-paper background removal, ink tinting, and built-in drawing pad',
          'Optional static verification QR badge and batch export to PNG, WebP, JPG, PDF, multi-page PDF, ZIP, or local folder',
        ],
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
        },
        creator: { '@id': CREATOR_ID },
      },
      {
        '@type': 'HowTo',
        '@id': howToId,
        name: 'How to generate bulk certificates in your browser',
        description:
          'Turn any certificate template, handwritten signature, and CSV list into personalized certificates free with CertArt Studio.',
        totalTime: 'PT1M',
        tool: [{ '@type': 'HowToTool', name: `${SGR_SITE.name} Studio` }],
        step: [
          {
            '@type': 'HowToStep',
            position: 1,
            name: 'Choose or upload a template',
            text: 'Select one of 12 starter industry presets or upload your own high-resolution PNG, JPG, WebP, or SVG template.',
          },
          {
            '@type': 'HowToStep',
            position: 2,
            name: 'Position fields, fonts, signature, and optional QR badge',
            text: 'Drag name, citation, date & time, optional credential ID, cleaned signature, and optional QR badge into place using built-in or uploaded fonts.',
          },
          {
            '@type': 'HowToStep',
            position: 3,
            name: 'Paste or import your participant list',
            text: 'Paste one recipient name per line or upload a CSV/TSV roster, map columns or {token} placeholders, and jump to the longest name to verify fit.',
          },
          {
            '@type': 'HowToStep',
            position: 4,
            name: 'Export multi-page PDF or streaming ZIP',
            text: 'Choose PNG, WebP, JPG, or PDF and download a single file, streaming ZIP, combined multi-page PDF, or local folder free.',
          },
        ],
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SGR_SITE.domain },
          { '@type': 'ListItem', position: 2, name: 'Studio', item: SGR_SITE.studioUrl },
        ],
      },
    ],
  };
}

export function buildFaqGraphJsonLd() {
  const pageId = `${SGR_SITE.faqUrl}#webpage`;
  const breadcrumbId = `${SGR_SITE.faqUrl}#breadcrumb`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FAQPage',
        '@id': pageId,
        url: SGR_SITE.faqUrl,
        name: `FAQs | ${SGR_SITE.name}`,
        description:
          'Answers to common questions about free bulk certificates in CertArt—CSV import, signature cleanup, custom fonts, privacy, and PDF or ZIP export.',
        inLanguage: 'en-US',
        isPartOf: { '@id': WEBSITE_ID },
        breadcrumb: { '@id': breadcrumbId },
        mainEntity: CERT_FAQS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SGR_SITE.domain },
          { '@type': 'ListItem', position: 2, name: 'FAQs', item: SGR_SITE.faqUrl },
        ],
      },
    ],
  };
}

interface EditorialGraphInput {
  url: string;
  pageType: 'AboutPage' | 'ContactPage' | 'WebPage';
  name: string;
  description: string;
  breadcrumbName: string;
  extraFields?: Record<string, unknown>;
}

function buildEditorialPageGraphJsonLd({
  url,
  pageType,
  name,
  description,
  breadcrumbName,
  extraFields = {},
}: EditorialGraphInput) {
  const pageId = `${url}#webpage`;
  const breadcrumbId = `${url}#breadcrumb`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': pageType,
        '@id': pageId,
        url,
        name,
        description,
        inLanguage: 'en-US',
        isPartOf: { '@id': WEBSITE_ID },
        breadcrumb: { '@id': breadcrumbId },
        ...extraFields,
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SGR_SITE.domain },
          { '@type': 'ListItem', position: 2, name: breadcrumbName, item: url },
        ],
      },
    ],
  };
}

export function buildAboutGraphJsonLd() {
  return buildEditorialPageGraphJsonLd({
    url: SGR_SITE.aboutUrl,
    pageType: 'AboutPage',
    name: `About | ${SGR_SITE.name}`,
    description:
      'Learn how CertArt renders bulk certificates locally in your browser using HTML5 Canvas, signature knockout, custom fonts, CSV merge, and zero uploads.',
    breadcrumbName: 'About',
    extraFields: {
      about: { '@id': WEBSITE_ID },
      author: { '@id': CREATOR_ID },
    },
  });
}

export function buildContactGraphJsonLd() {
  return buildEditorialPageGraphJsonLd({
    url: SGR_SITE.contactPageUrl,
    pageType: 'ContactPage',
    name: `Contact | ${SGR_SITE.name}`,
    description:
      'Get in touch with CertArt and sagarithm for bug reports, commercial partnerships, custom certificate templates, or open-source inquiries.',
    breadcrumbName: 'Contact',
    extraFields: {
      mainEntity: { '@id': `${SGR_SITE.authorUrl}/#org` },
    },
  });
}

export function buildPrivacyGraphJsonLd() {
  return buildEditorialPageGraphJsonLd({
    url: SGR_SITE.privacyUrl,
    pageType: 'WebPage',
    name: `Privacy Policy | ${SGR_SITE.name}`,
    description:
      'CertArt Privacy Policy: certificate rendering, CSV parsing, signature cleanup, and PDF/ZIP exports run 100% locally in your browser with zero uploads.',
    breadcrumbName: 'Privacy Policy',
  });
}

export function buildTermsGraphJsonLd() {
  return buildEditorialPageGraphJsonLd({
    url: SGR_SITE.termsUrl,
    pageType: 'WebPage',
    name: `Terms of Use | ${SGR_SITE.name}`,
    description:
      'CertArt Terms of Use: MIT open-source terms, free personal and commercial rights for certificate exports, template ownership, and batch proofing guidelines.',
    breadcrumbName: 'Terms of Use',
  });
}
