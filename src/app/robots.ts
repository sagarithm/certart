import type { MetadataRoute } from 'next';
import { SGR_SITE } from '@/lib/tokens';

const AI_AND_SEARCH_AGENTS = [
  'Googlebot',
  'Google-Extended',
  'Bingbot',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'PerplexityBot',
  'Applebot',
  'Applebot-Extended',
  'DuckAssistBot',
  'cohere-ai',
];

const DISALLOWED_PATHS = [
  '/api/',
  '/_next/data/',
  '/_vercel/',
  '/.well-known/',
  '/.git/',
  '/.github/',
  '/.env',
  '/.env*',
  '/private/',
  '/admin/',
  '/internal/',
  '/docs/',
  '/scripts/',
  '/test/',
  '/test-results/',
  '/playwright-report/',
  '/*.json$',
  '/*.map$',
  '/*.md$',
  '/*.py$',
  '/*.mjs$',
  '/AGENTS.md',
  '/CHANGELOG.md',
  '/README.md',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: DISALLOWED_PATHS,
      },
      ...AI_AND_SEARCH_AGENTS.map((userAgent) => ({
        userAgent,
        allow: '/',
        disallow: DISALLOWED_PATHS,
      })),
    ],
    sitemap: `${SGR_SITE.domain}/sitemap.xml`,
    host: SGR_SITE.domain,
  };
}
