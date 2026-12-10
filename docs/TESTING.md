# CertArt — Testing & QA Guide

## 1. Quick Start

Run all 6 verification stages (TypeScript, ESLint, Vitest, Next.js Build, HTTP/SEO Smoke, and Playwright Desktop + Mobile E2E) in one command:

```bash
python test/full_suite.py
```

Ensure no conflicting `next dev` / `next start` process holds the build `.next/` directory before running `test/full_suite.py`.

---

## 2. Test Layers

| Layer | Tool | Location | Command |
| --- | --- | --- | --- |
| Type Safety | TypeScript (`next typegen` + `tsc`) | `tsconfig.json` | `npm run typecheck` |
| Linting | ESLint (`eslint-config-next`) | `eslint.config.mjs` | `npm run lint` |
| Unit & Integration | Vitest | `test/unit/*.test.ts` | `npm test` |
| Production Build | Next.js Turbopack | `next.config.ts` | `npm run build` |
| HTTP Smoke & SEO | Python `urllib` + `xml.etree` | `test/full_suite.py` | `python test/full_suite.py` |
| E2E & Mobile UI | Playwright (Desktop Chrome + Pixel 5) | `test/e2e/certart.spec.ts` | `npm run test:e2e` |

---

## 3. Unit Test Suite (`test/unit/`)

- **`csv-parser.test.ts`**: Plain text bullet stripping, quoted CSV/TSV columns, custom column token mapping, duplicate detection & deduplication (`deduplicateRosterInput`), longest/shortest diagnostics, credential ID padding, and `buildManifestCsv` formula-escaping/quoting.
- **`config-io.test.ts`**: Round-trip serialization/parsing (`serializeStudioConfig`, `parseStudioConfig`), out-of-range coordinate clamping, invalid preset/hex fallbacks, and JSON robustness.
- **`pdf-and-zip.test.ts`**: Pure TypeScript `/DCTDecode` PDF 1.4 headers & page tree structure (`buildMultiPagePdf`), CRC32 checksums, `safeFileSlug`, and streaming ZIP archive magic headers (`PK\x03\x04`).
- **`status.test.ts`**: Diagnostic status priority rules (`Empty roster`, `Text scaled · check fit`, duplicate name warnings, and healthy hidden state).
- **`renderer-and-signature.test.ts`**: Font stack resolution, `{token}` placeholder interpolation, `computeSnapCoordinate` `0.5` snapping & `[0.05, 0.95]` bounds, reverse z-order `hitTestRenderedLayer`, export extension/filename builders, and `knockoutWhitePixels` paper-removal luminance thresholds & tinting.
- **`seo-and-data.test.ts`**: 24 unique showcase items mapped across all 12 multi-industry presets, 10 FAQs, 9 prioritized `sitemap.ts` URLs, `robots.ts` disallows (`/docs/`, `/scripts/`, `/.env`, `/*.md$`), and clean Schema.org `@graph` serialization.

---

## 4. End-to-End Suite (`test/e2e/certart.spec.ts`)

Executed against production `npx next start -H 127.0.0.1 -p 3196` on both **Desktop Chrome** and **Mobile Chrome (`Pixel 5`)**:

1. **Home 3D Showcase (`/`)**: Spiral/Orbit toggle, Menu drawer open & Escape close, About panel open/close, Lightbox inspect & `MAKE ONE LIKE THIS` deep link to `/studio?template=...`.
2. **CertArt Studio (`/studio`)**:
   - Local font readiness (`General Sans` + `Departure Mono`)
   - Desktop layout geometry audit (`360px` panel width, `+26 / +14` preview header alignment, hidden healthy status)
   - Industry filtering, preset switching, viewport-clamped `SgrColorField` hex editing
   - Typeface switching, `Center X`, `Reset`, `Save JSON` portability, and canvas keyboard nudging (`]` + `ArrowRight`)
   - Custom `SgrDatePicker` calendar, custom `SgrSelect` date format + time text, CSV deduplication (`Clean dupes`), custom column tokens (`{hours}`), `Longest name` jump, and `Export CSV`
   - Interactive `SgrSignaturePad` stroke drawing & crop application
   - Real file downloads verified by magic bytes: **Single PNG** (`89 50 4E 47`), **Batch ZIP** (`50 4B 03 04`), and **Multi-Page PDF** (`%PDF-1.4` with `/Count 3`).
3. **Editorial & Technical Endpoints**: `/faq` accordion, `/contact` (`certart@sagarithm.me`, `sagarithm.me/contact`), `/about`, `/privacy`, `/terms`, Vercel Analytics script presence, custom `404` status, `/sitemap.xml`, and `/robots.txt`.

---

## 5. Codebase Health & CI (`sagarithm-kit` & GitHub Actions)

Contributors can verify structural hygiene, entropy secret checks, and coupling metrics locally via [`sagarithm-kit`](https://kit.sagarithm.in):

```bash
npm run health
npm run doctor
npm run audit
```

Every pull request and push to `main` runs `.github/workflows/ci.yml` on `ubuntu-latest` (`Node 22`): `next typegen`, `tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, Playwright Chromium setup, and `npm run test:e2e`, uploading `playwright-report/` for 7 days on failures.
