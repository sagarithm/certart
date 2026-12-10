import type { MetadataRoute } from 'next';
import { SGR_SITE } from '@/lib/tokens';

const LAST_MODIFIED = '2026-12-10T09:30:00.000Z';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SGR_SITE.domain,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: SGR_SITE.studioUrl,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: SGR_SITE.aboutUrl,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: SGR_SITE.contactPageUrl,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: SGR_SITE.faqUrl,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${SGR_SITE.domain}/llms.txt`,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: `${SGR_SITE.domain}/llms-full.txt`,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: SGR_SITE.privacyUrl,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: SGR_SITE.termsUrl,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
  ];
}
