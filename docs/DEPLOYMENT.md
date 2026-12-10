# CertArt — Deployment & SEO Runbook

## 1. Hosting & Branching

- **Primary Domain**: `https://certart.sagarithm.me`
- **Repository**: `https://github.com/sagarithm/certart` (`main`)
- **Creator**: [sagarithm.me](https://sagarithm.me)
- **Deployment Platform**: Vercel (`@vercel/analytics` enabled in `src/app/layout.tsx`)

Pull requests generate Vercel Preview URLs and trigger `.github/workflows/ci.yml` validation prior to merge.

---

## 2. Security & Caching Headers (`next.config.ts`)

- **All routes (`/(.*)`)**:
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- **Static assets (`/gallery/*`, `/templates/*`, `/fonts/*`, `/brand/*`)**: `Cache-Control: public, max-age=31536000, immutable`
- **LLM context endpoints (`/llms.txt`, `/llms-full.txt`)**: `Cache-Control: public, max-age=3600` + `X-Robots-Tag: all`
- **Internal/repository artifacts (`/*.json`, `/*.map`, `/*.md`, `/*.py`, `/*.mjs`, `/api/*`, `/.well-known/*`, `/site.webmanifest`, IndexNow key)**: `X-Robots-Tag: noindex, nofollow, noarchive`

---

## 3. Search & AI Crawler Optimization

- **Canonical Priority Order (`src/app/sitemap.ts`)**:
  1. `/` (`1.0`, `daily`)
  2. `/studio` (`0.95`, `daily`)
  3. `/about` (`0.90`, `weekly`)
  4. `/contact` (`0.85`, `monthly`)
  5. `/faq` (`0.80`, `weekly`)
  6. `/llms.txt` (`0.60`, `weekly`)
  7. `/llms-full.txt` (`0.60`, `weekly`)
  8. `/privacy` (`0.40`, `monthly`)
  9. `/terms` (`0.30`, `monthly`)
- **Robots (`src/app/robots.ts`)**: Explicitly welcomes major search & AI bots (`Googlebot`, `Bingbot`, `GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Applebot`, `DuckAssistBot`, `cohere-ai`, etc.) on public pages while disallowing `/docs/`, `/scripts/`, `/test/`, `/api/`, `/_next/data/`, `/_vercel/`, `/.git/`, `/.github/`, `/.env*`, and raw source extensions (`*.json$`, `*.md$`, etc.) without blocking `/_next/static/`.
- **IndexNow Submission**: After production deployments to `certart.sagarithm.me`, notify search engines using:

```bash
npm run indexnow
```

This posts all 9 canonical URLs via `scripts/indexnow-submit.mjs` verified against `public/9a4c8e12b5d74018b3f0e219c6a4d812.txt`.
