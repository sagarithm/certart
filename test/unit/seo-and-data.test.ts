import { describe, expect, it } from 'vitest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { CERT_FAQS, CERT_GALLERY_ITEMS } from '@/data/showcase';
import { CERT_PRESETS } from '@/lib/cert/presets';
import {
  buildAboutGraphJsonLd,
  buildContactGraphJsonLd,
  buildFaqGraphJsonLd,
  buildHomeGraphJsonLd,
  buildPrivacyGraphJsonLd,
  buildRootGraphJsonLd,
  buildStudioGraphJsonLd,
  buildTermsGraphJsonLd,
} from '@/lib/seo';

describe('showcase gallery, FAQs, sitemap & structured data', () => {
  it('provides 24 unique showcase items mapped cleanly across 12 multi-industry presets', () => {
    expect(Object.keys(CERT_PRESETS)).toHaveLength(12);
    expect(CERT_GALLERY_ITEMS).toHaveLength(24);
    const ids = new Set(CERT_GALLERY_ITEMS.map((item) => item.id));
    expect(ids.size).toBe(24);
    for (const item of CERT_GALLERY_ITEMS) {
      expect(item.presetId in CERT_PRESETS).toBe(true);
      expect(item.src).toMatch(/^\/gallery\/cert-\d{2}-.+\.webp$/);
      expect(item.artworkLink).toContain(`?template=${item.presetId}`);
    }
  });

  it('includes 10 grounded FAQs and 9 prioritized sitemap entries', () => {
    expect(CERT_FAQS).toHaveLength(10);

    const entries = sitemap();
    expect(entries).toHaveLength(9);
    expect(entries.map((e) => e.url)).toEqual([
      'https://certart.sagarithm.me',
      'https://certart.sagarithm.me/studio',
      'https://certart.sagarithm.me/about',
      'https://certart.sagarithm.me/contact',
      'https://certart.sagarithm.me/faq',
      'https://certart.sagarithm.me/llms.txt',
      'https://certart.sagarithm.me/llms-full.txt',
      'https://certart.sagarithm.me/privacy',
      'https://certart.sagarithm.me/terms',
    ]);
  });

  it('blocks private and repo paths in robots.txt without blocking static assets', () => {
    const rb = robots();
    const rules = Array.isArray(rb.rules) ? rb.rules : [rb.rules];
    const wildcard = rules[0];
    expect(wildcard.allow).toBe('/');
    const disallow = Array.isArray(wildcard.disallow) ? wildcard.disallow : [];
    expect(disallow).toContain('/.env');
    expect(disallow).toContain('/docs/');
    expect(disallow).toContain('/scripts/');
    expect(disallow).not.toContain('/_next/static/');
  });

  it('serializes clean JSON-LD graphs with zero placeholder emails', () => {
    const graphs = [
      buildRootGraphJsonLd(),
      buildHomeGraphJsonLd(),
      buildStudioGraphJsonLd(),
      buildFaqGraphJsonLd(),
      buildAboutGraphJsonLd(),
      buildContactGraphJsonLd(),
      buildPrivacyGraphJsonLd(),
      buildTermsGraphJsonLd(),
    ];

    for (const graph of graphs) {
      expect(graph['@context']).toBe('https://schema.org');
      const serialized = JSON.stringify(graph);
      expect(serialized).toContain('@graph');
      expect(serialized.toLowerCase()).not.toContain('gmail.com');
    }

    const studioSerialized = JSON.stringify(buildStudioGraphJsonLd());
    expect(studioSerialized).toContain('https://github.com/sagarithm/certart');
    expect(studioSerialized).toContain('"softwareVersion":"1.0.0"');
  });
});
