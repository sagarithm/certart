# CertArt — Technical Architecture

Deterministic, zero-upload certificate composition running natively on browser APIs (`HTML5 Canvas 2D`, `FontFace`, `File System Access API`, and pure TypeScript binary writers).

---

## 1. Stack Overview

- **Framework**: Next.js `16.4.6` (`App Router`, `Turbopack`, `cacheComponents: true`, `partialPrefetching: true`)
- **UI & Language**: React `19.3.0`, TypeScript `5` (strict)
- **Styling**: Tailwind CSS `4.3.3` + `@/styles/sagarithm.css` (`#E0DDEB` Lilac backdrop, `#111111` Ink, `#F2EEE8` Bone, `#6F5FF2` Spark)
- **Typography**: `General Sans` + `Departure Mono` (plus user-loaded custom `FontFace` uploads)
- **Canvas & Graphics**: HTML5 Canvas 2D deterministic certificate pipeline (`src/lib/cert/`) + WebGL showcase shaders (`src/components/home/`)
- **Verification QR**: `qrcode-generator` Type 0 Error Correction Level M (`qrOverlay.ts`)
- **Packaging**: Pure TypeScript multi-page PDF 1.4 (`/DCTDecode`, `pdfExporter.ts`) + streaming CRC32 STORE ZIP writer (`zipWriter.ts`)

---

## 2. Client-Side Rendering & Batch Flow

```mermaid
flowchart LR
  Inputs["Roster CSV / TSV + Custom Font + Background + Signature"] --> Parser["csvParser.ts · Parse & Diagnostics"]
  Inputs --> SigProc["signatureProcessor.ts · Luma Paper Knockout"]
  Inputs --> ConfigIO["configIO.ts · Validate JSON / LocalStorage Draft"]
  Parser --> Renderer["renderer.ts · 1400×988 Canvas 2D (1x–3x)"]
  SigProc --> Renderer
  ConfigIO --> Renderer
  QrMod["qrOverlay.ts · Static Level-M QR"] --> Renderer
  Renderer --> Raster["PNG / WEBP / JPG Blob"]
  Renderer --> PdfMod["pdfExporter.ts · PDF 1.4 /DCTDecode"]
  Raster --> Pack["batchExport.ts · Single · ZIP · Multi-Page PDF · Save Folder"]
  PdfMod --> Pack
```

---

## 3. Directory Structure

```text
src/
├── app/
│   ├── layout.tsx                   # Global fonts, metadata, Vercel Analytics, Root JSON-LD
│   ├── page.tsx                     # / — 3D Certificate Showcase
│   ├── studio/page.tsx              # /studio — Bulk Certificate Studio
│   ├── about/page.tsx               # /about — Architecture & Product Overview
│   ├── contact/page.tsx             # /contact — Creator & Support Channels
│   ├── faq/page.tsx                 # /faq — Top 10 FAQs
│   ├── privacy/page.tsx             # /privacy — Browser-Local Privacy Policy
│   ├── terms/page.tsx               # /terms — MIT Source, Exports & Brand Rights
│   ├── not-found.tsx                # Custom 404 (noindex, follow)
│   ├── robots.ts                    # Search & AI crawler rules (blocks /docs/, /test/, /scripts/)
│   └── sitemap.ts                   # Prioritized Sitemap 0.9 (9 canonical entries)
├── components/
│   ├── home/                        # SgrGallery3D, SgrBackdrop, SgrEdgeAura, SgrPerspectiveGrid,
│   │                                # SgrPixelReveal, SgrViewCursor, SgrViewerModal, SgrAboutCard,
│   │                                # SgrMenuCard, SgrGlitchDrawer
│   ├── studio/                      # SgrCertStudioWorkspace, SgrPortalPopover, SgrColorField,
│   │                                # SgrSelect, SgrDatePicker, SgrTimePicker, SgrFileDropzone,
│   │                                # SgrSegmentedControl, SgrStudioSection, SgrStatusBadge,
│   │                                # SgrRecipientStepper, SgrSignaturePad, SgrTrackSlider, SgrFaqAccordion
│   └── ...                          # SgrHeader, SgrBodyClass, SgrBrandMark, SgrDecodeText, SgrEditorialPage
├── data/
│   └── showcase.ts                  # 24 showcase artworks + 10 FAQs
├── lib/
│   ├── cert/
│   │   ├── types.ts                 # Shared domain types (LayerKey, ExportFormat, RecipientRecord, etc.)
│   │   ├── presets.ts               # 12 industry presets, 7 filters, 8 ink swatches, sample roster
│   │   ├── csvParser.ts             # CSV/TSV/plain parser, diagnostics, dupe cleaner, manifest CSV builder
│   │   ├── renderer.ts              # Canvas 2D renderer, token interpolation, 0.5 snap, hit-test, Auto Ink
│   │   ├── signatureProcessor.ts    # Soft-feather white-paper luma knockout & ink tinting
│   │   ├── qrOverlay.ts             # Level-M static QR badge renderer
│   │   ├── pdfExporter.ts           # Pure TypeScript PDF 1.4 /DCTDecode multi-page writer
│   │   ├── zipWriter.ts             # Streaming CRC32 STORE ZIP writer + safeFileSlug
│   │   ├── batchExport.ts           # Single/Batch orchestrator (ZIP, PDF packet, Save Folder)
│   │   ├── configIO.ts              # Validated & clamped JSON Studio layout serializer/parser
│   │   └── status.ts                # Priority status diagnostics (empty roster, overflow, duplicates)
│   ├── seo.ts                       # Route metadata helper & Schema.org @graph builders
│   ├── tokens.ts                    # Site URLs, repo URL, brand colors & sgr-certart-draft-v1 key
│   └── prng.ts                      # Deterministic mulberry32 PRNG & math utilities
└── styles/
    └── sagarithm.css                # Scoped showcase & studio design system styles
```

---

## 4. Core Rendering & Export Pipelines

### 4.1 Canvas Rendering & Layout Math (`renderer.ts`)

1. **Token Interpolation (`interpolateTemplateTokens`)**: Resolves `{name}`, `{subtitle}` / `{track}`, `{date}`, `{id}` / `{credentialId}`, `{index}`, and arbitrary CSV column placeholders (`{hours}`, etc.) case-insensitively.
2. **Adaptive Font Scaling**: Measures each visible text layer (`subtitle`, `date`, `credentialId`, `name`) against `width * layer.maxWidth`, decrementing in `2px` steps down to `layer.minFontPx` while reporting scaled overflows cleanly to `RenderReport.overflowed`.
3. **Interactive Hit-Testing & Center Snapping**: `hitTestRenderedLayer` inspects bounding boxes in reverse draw order with an `8px` tolerance; `computeSnapCoordinate` clamps normalized `[0.05, 0.95]` coordinates and snaps cleanly to `0.5` centerlines within threshold (`0.012` drag, `0.003` keyboard nudge).

### 4.2 Signature Background Removal (`signatureProcessor.ts`)

- Converts scanned RGB pixels to perceived luma (`0.299R + 0.587G + 0.114B`).
- Clears pixels above `whiteThreshold` (`alpha = 0`), applies a smooth `pow(..., 1.3)` edge feather across a `42`-luma transition band down to transparent background, and optionally tints remaining strokes to `inkTint`.

### 4.3 Binary PDF & Streaming ZIP Writers (`pdfExporter.ts`, `zipWriter.ts`)

- **`buildMultiPagePdf`**: Embeds raw Canvas JPEG blobs directly via `/Filter /DCTDecode` into landscape (`842pt` wide) or portrait (`595pt` wide) PDF 1.4 objects with byte-accurate `xref` offsets—zero external PDF DOM dependencies.
- **`streamZipArchive`**: Emits UTF-8 (`0x0800`) STORE ZIP headers incrementally with lookup-table CRC32 checksums, piping chunks straight to `FileSystemWritableFileStream` (`showSaveFilePicker`) or falling back to an in-memory `Blob`.

### 4.4 Config Sanitization & Draft Recovery (`configIO.ts`)

- `serializeStudioConfig` packages preset selection, layer geometries/typography, signature settings, QR config, and date/time/ID settings as JSON (`version: 1`).
- `parseStudioConfig` clamps every numeric coordinate cleanly against safe bounds (`clampNum`), validates text alignments/font enums/hex codes, and falls back gracefully on malformed or partial JSON imports.

---

## 5. Studio UI Primitives

Self-contained accessible components live under `src/components/studio/`:
- **`SgrPortalPopover`**: React portal with viewport collision clamping for narrow desktop & mobile screens.
- **`SgrColorField`**: Accessible SV gradient square + hue bar + hex input + preset swatches.
- **`SgrSelect` / `SgrDatePicker` / `SgrTimePicker`**: Keyboard-navigable custom dropdown, month calendar grid (`Today` shortcut), and 24-hour time picker.
- **`SgrFileDropzone`, `SgrSegmentedControl`, `SgrStudioSection`, `SgrStatusBadge`, `SgrRecipientStepper`, `SgrTrackSlider`**: Scoped studio primitives styled natively with `--sgr-*` CSS variables.
