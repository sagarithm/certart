# CertArt

> **Turn one certificate design into thousands cleanly in your browser.**

**Live App:** [certart.sagarithm.me](https://certart.sagarithm.me) · **Repository:** [github.com/sagarithm/certart](https://github.com/sagarithm/certart) · **Version:** `1.0.0` · **License:** [MIT (Code)](./LICENSE) · **Creator:** [Sagar Kewat (sagarithm)](https://sagarithm.me)

[![License: MIT](https://img.shields.io/badge/License-MIT-111111?style=flat-square)](./LICENSE)
[![Release v1.0.0](https://img.shields.io/badge/Release-v1.0.0-6F5FF2?style=flat-square)](https://github.com/sagarithm/certart/releases)
[![Codebase Health](https://img.shields.io/badge/sagarithm--kit-100%2F100%20A%2B-111111?style=flat-square)](https://kit.sagarithm.in)

**CertArt** is a zero-upload, privacy-first bulk certificate authoring and batch export studio. Instead of exporting credentials slide-by-slide or sending sensitive participant CSVs and executive signatures to paywalled SaaS tools, CertArt composes deterministic HTML5 Canvas 2D certificates directly inside your browser—with zero accounts, zero watermarks, and zero per-certificate limits.

---

## Overview

| Surface | Route | Purpose |
| --- | --- | --- |
| **3D Showcase** | `/` | Dual-layer Spiral & Orbit 3D gallery displaying 24 certificate compositions across 12 industry presets with Lightbox inspection and one-click `/studio?template=` deep links |
| **CertArt Studio** | `/studio` | Four-stage workbench (`01 Template`, `02 Layers`, `03 Sign & QR`, `04 Batch`) with live draggable canvas preview (`1400×988` grid) and instant multi-format batch exports |
| **Architecture & QA** | `/about`, `/faq` | Client-side Canvas 2D design rationale, zero-upload guarantees, and top 10 workflow Q&As |
| **Trust & Legal** | `/contact`, `/privacy`, `/terms` | Support channels, local-draft disclosure (`sgr-certart-draft-v1`), MIT code license & reserved brand rights |

### Privacy-First Architecture

- **Zero Backend Storage**: Templates, signatures, fonts, participant lists, and exported bundles stay strictly inside browser memory.
- **Pure Client Pipeline**: `csvParser` → `renderer` (`1400×988` Canvas 2D × `1×`–`3×`) → `pdfExporter` (`/DCTDecode` PDF 1.4) / `zipWriter` (streaming CRC32 STORE ZIP).
- **Zero Per-Seat Lock-In**: Share templates cleanly across organizers via portable `.json` layout snapshots (`Save JSON` / `Load JSON`).

---

## Features

- **12 Multi-Industry Templates + Custom Artwork (`01 Template`)**:
  - Built-in starter presets filterable across 7 categories (`Design`, `Tech`, `Executive`, `Education`, `Healthcare`, `Finance`, `Community`): *Editorial Lilac*, *Obsidian Noir*, *Summit Ivory*, *Cyber Sprint*, *Emerald Laureate*, *Warm Sandstone*, *Clinical Pearl*, *Academy Parchment*, *Vault Compliance*, *ZeroTrust SOC*, *Atelier Champagne*, and *Apex Championship*.
  - Drag-and-drop custom `PNG`, `JPG`, `WebP`, or `SVG` artwork with luminance-sampled contrast detection (**Auto Ink**) and custom SV/Hue ink picker (`SgrColorField`).
  - Export and restore studio templates cleanly via **Save JSON** / **Load JSON** (`parseStudioConfig`) with automatic local draft recovery.
- **Interactive Canvas Layers & Custom Typography (`02 Layers`)**:
  - Style and toggle `Recipient`, `Citation`, `Date`, and optional `Cred ID` layers using built-in `General Sans`, `Departure Mono`, `Serif`, `Italic`, or local `.ttf`/`.otf`/`.woff2` custom font uploads (`FontFace` API).
  - Drag any layer directly on preview with `0.5` centerline snap guides, **Center X**, per-layer **Reset**, and keyboard navigation (`Arrow` = `0.005`, `Shift+Arrow` = `0.02`, `[` / `]` recipient stepping).
- **Signature Paper Knockout, Draw Pad & Verification QR (`03 Sign & QR`)**:
  - Remove near-white paper backgrounds from photographed signatures cleanly (`knockoutWhitePixels`) with adjustable luma threshold (`110`–`250`) and ink tinting, or draw directly on the auto-cropping `SgrSignaturePad`.
  - Optionally enable static **Level-M Verification QR** badges (`qrOverlay.ts`) mapped to per-recipient verification URLs or Credential IDs.
- **Smart Roster Merge & 4-Format Batch Export (`04 Batch`)**:
  - Parse newline lists (cleaning bullets/numbering automatically), CSV, or TSV rosters (`name`, `track`, `date`, `id`, `verify` plus custom `{column}` placeholders like `{hours}`).
  - One-click **Sample CSV**, duplicate detection with **Clean dupes**, **Longest name** visual overflow check, custom calendar `SgrDatePicker` / time / timezone tokens, and **Export CSV** issuer manifest download.
  - Export at `1×` (`1400×988 px`), `2×` (`2800×1976 px`), or `3×` (`4200×2964 px`) in **`PNG`**, **`WEBP`**, **`JPG`**, or **`PDF`** — outputting **Single** certificates, streaming UTF-8 **`ZIP`** archives, combined **Multi-Page PDF** packets, or writing directly into a chosen local folder (`showDirectoryPicker`).

---

## Applications

- **Hackathons, Conferences & Meetups**: Batch-generate hundreds of speaker, judge, winner, and attendee certificates with Credential IDs and scannable verification QR badges.
- **Universities, Bootcamps & Fellowships**: Produce cohort graduation certificates offline from CSV exports with institution-specific custom font files and track citations.
- **Healthcare CME, Finance & Compliance**: Deliver medical continuing-education and regulatory audit credentials under strict data-residency privacy.
- **Design Studios & Event Teams**: Hand off pixel-aligned `.json` layout configs cleanly between designers and event operators.

---

## Docs

| Guide | Topics Covered |
| --- | --- |
| [Technical Architecture](./docs/ARCHITECTURE.md) | System diagram, App Router layout, Canvas 2D renderer, PDF `/DCTDecode` & CRC32 ZIP builders, UI primitives |
| [Studio User & Operator Guide](./docs/STUDIO_GUIDE.md) | 12-preset matrix, CSV header aliases, `{token}` interpolation, keyboard shortcuts, and print scaling |
| [Testing & QA Guide](./docs/TESTING.md) | 6-stage `test/full_suite.py` runner, 6 Vitest unit suites, Playwright Desktop/Mobile E2E, CI workflow |
| [Deployment & SEO Runbook](./docs/DEPLOYMENT.md) | Vercel setup, hardened headers, `robots.txt` blocks, Sitemap 0.9 priorities, `llms.txt`, and IndexNow |
| [Brand Guidelines](./BRAND_GUIDELINES.md) | Color tokens, typography rules, SVG mark suite, and trademark reservation |
| [Contributing Guide](./CONTRIBUTING.md) | Contributor setup, `Sgr*` coding conventions, invariants, and PR workflow |
| [Security Policy](./SECURITY.md) | Client-side threat model and responsible vulnerability reporting |
| [Changelog](./CHANGELOG.md) | Initial `v1.0.0` public release notes |

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework & Runtime** | Next.js `16.4.6` (`App Router`, `Turbopack`, `cacheComponents: true`), React `19.3.0`, TypeScript `5` |
| **Styling & Design System** | Tailwind CSS `4.3.3` + scoped `--sgr-*` editorial design tokens (`src/styles/sagarithm.css`) |
| **Typography** | `General Sans` + `Departure Mono` (+ local `FontFace` font uploads) |
| **Rendering & Packaging** | HTML5 Canvas 2D (`renderer.ts`, `signatureProcessor.ts`), `qrcode-generator`, pure TS PDF 1.4 (`pdfExporter.ts`) & CRC32 STORE ZIP (`zipWriter.ts`) |
| **3D Showcase Graphics** | WebGL FBM clouds, cylindrical perspective grid shaders, CSS `preserve-3d` card rig |
| **Verification & Hygiene** | Vitest `5.1`, Playwright `1.65` (Desktop Chrome + Mobile Pixel 5), Python HTTP/SEO suite, [`sagarithm-kit`](https://kit.sagarithm.in) |

---

## Local Development

### Prerequisites

- **Node.js** `22.x` (see [.nvmrc](./.nvmrc)) and **npm**
- **Python `3.10+`** *(for running the unified 6-stage `test/full_suite.py` suite)*

### Quick Start

```bash
git clone https://github.com/sagarithm/certart.git
cd certart
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the 3D gallery or [http://localhost:3000/studio](http://localhost:3000/studio) for CertArt Studio.

### Verification & Codebase Health

```bash
npm run typecheck         # Next.js route typegen + tsc --noEmit
npm run lint              # ESLint
npm test                  # Vitest unit & integration suite (6 files / 27 tests)
npm run build             # Production build (11 static routes)
npm run test:e2e          # Playwright E2E (Desktop Chrome & Mobile Pixel 5)
npm run health            # sagarithm-kit 100-point Codebase Health Index
npm run doctor            # sagarithm-kit workspace compliance check
npm run audit             # sagarithm-kit pre-commit secret & policy scan

# Run all 6 verification stages together:
python test/full_suite.py

# Submit canonical URLs via IndexNow after production deploy:
npm run indexnow
```

---

## Copyright

- **Source Code — MIT License**: All application source code, tests, scripts, and engineering documentation in this repository are released under the **MIT License** — see [LICENSE](./LICENSE).
- **Exported Certificates**: Every certificate exported from CertArt Studio (`PNG`, `WEBP`, `JPG`, `PDF`, `ZIP`) belongs completely to you for personal, educational, or commercial distribution with zero attribution or watermark requirements.
- **Brand Assets & Showcase Media — All Rights Reserved**: The **sagarithm** and **CertArt** names, vector marks (`public/brand/*`), icons, showcase artwork renders (`public/gallery/*`, `public/templates/*`), `public/og-image.jpg`, and [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md) remain **© 2026 Sagar Kewat ([sagarithm.me](https://sagarithm.me)) — All Rights Reserved**.

[Code of Conduct](./CODE_OF_CONDUCT.md) · [Security Policy](./SECURITY.md) · [Report Issue](https://github.com/sagarithm/certart/issues) · [Contact](https://certart.sagarithm.me/contact)
