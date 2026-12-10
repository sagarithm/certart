# CertArt Studio Guide

Interactive workbench for turning any certificate background, handwritten signature, and participant list into print-ready batches cleanly inside your browser (`/studio`).

---

## 1. Panel Structure

CertArt Studio groups authoring controls into four expandable sections on Desktop (and four top tabs on Mobile):

| Section / Tab | Purpose |
| --- | --- |
| **01 Template** | Choose one of 12 industry presets, filter by industry, upload custom artwork (**Auto Ink**), set global ink color, or **Save JSON** / **Load JSON** layouts |
| **02 Layers** | Toggle and style `Recipient`, `Citation`, `Date`, and optional `Cred ID`; choose `Sans`/`Mono`/`Serif`/`Italic` or upload custom `.ttf`/`.otf`/`.woff2` fonts; **Center X** & **Reset** |
| **03 Sign & QR** | Upload a signature scan with white-paper luma removal (`whiteThreshold` + tint), draw directly on the auto-cropped pad, or enable optional Verification QR badges |
| **04 Batch** | Paste plain lists or CSV/TSV rosters, load **Sample CSV**, deduplicate (**Clean dupes**), inspect **Longest name**, format dates/times/timezones, **Export CSV** issuer manifest |

---

## 2. Preset Catalogue (12 Presets · 7 Industries)

| Preset ID | Name | Industry Filter | Theme |
| --- | --- | --- | --- |
| `editorial-lilac` | Editorial Lilac | `Design` | Light |
| `terracotta-award` | Warm Sandstone | `Design` | Light |
| `obsidian-noir` | Obsidian Noir | `Tech` | Dark |
| `hackathon-grid` | Cyber Sprint | `Tech` | Light |
| `cyber-security` | ZeroTrust SOC | `Tech` | Dark |
| `summit-ivory` | Summit Ivory | `Executive` | Light |
| `atelier-luxury` | Atelier Champagne | `Executive` | Light |
| `university-chancellor` | Academy Parchment | `Education` | Light |
| `clinical-medical` | Clinical Pearl | `Healthcare` | Light |
| `fintech-compliance` | Vault Compliance | `Finance` | Light |
| `fellowship-mint` | Emerald Laureate | `Community` | Light |
| `sports-athletics` | Apex Championship | `Community` | Light |

---

## 3. CSV / TSV Columns & Template Tokens

CertArt accepts newline-separated names (automatically stripping bullets `-`, `*`, `•` and numbered lists `1.`, `2)`), comma-separated `.csv`, or tab-separated `.tsv` data.

### Recognized Header Aliases (case-insensitive)
- **Recipient Name**: `name`, `fullname`, `participant`, `recipient`, `student`, `attendee`
- **Citation / Subtitle**: `subtitle`, `track`, `role`, `category`, `citation`
- **Date**: `date`, `issuedate`, `issued`
- **Credential ID**: `id`, `credentialid`, `certid`, `serial`
- **Verification URL**: `verify`, `verifyurl`, `url`, `link`

### Dynamic Placeholders
Use curly tokens anywhere in `Citation`, `Date`, `Cred ID`, or `Name`:
- Built-ins: `{name}`, `{subtitle}`, `{track}`, `{date}`, `{id}`, `{credentialId}`, `{index}`
- Custom CSV columns: any extra column header (for example `hours` or `mentor` in `name,track,hours`) exposes clickable `{hours}` and `{mentor}` token pills in Studio.

---

## 4. Canvas Interaction & Keyboard Shortcuts

Focus or click any visible layer directly on the preview canvas (`canvas.sgr-cert-canvas`):

| Input | Behavior |
| --- | --- |
| **Pointer Drag** | Move any visible layer freely; dashed guide snaps cleanly to `0.5` center X/Y |
| `ArrowLeft` / `Right` / `Up` / `Down` | Fine-nudge selected layer by `0.005` normalized units |
| `Shift` + Arrow Key | Coarse-nudge selected layer by `0.02` normalized units |
| `[` / `]` | Step backward or forward across loaded recipients while inspecting preview layout |

---

## 5. Exports & Print Scaling

Base preview geometry is `1400 × 988` (`1.417:1`, A4 landscape aspect ratio):

| Scale | Pixel Dimensions | Recommended Use |
| --- | --- | --- |
| `1×` | `1400 × 988 px` | Fast digital proofs & internal review |
| `2×` | `2800 × 1976 px` | High-DPI social badges & crisp LinkedIn sharing |
| `3×` | `4200 × 2964 px` | `300 DPI` A4 landscape commercial print |

### Available Output Actions
- **Formats**: `PNG`, `WEBP`, `JPG`, `PDF`
- **Single**: Exports the active preview recipient immediately.
- **ZIP (`N`)**: Packages all `N` individual certificates into one streaming UTF-8 ZIP archive (`PNG`, `WEBP`, `JPG`, or per-recipient `PDF`).
- **PDF (`N`)**: When `PDF` is active, exports one combined **Multi-Page PDF** packet containing all `N` certificates in sequence.
- **Save Folder**: On Chromium-based browsers supporting `window.showDirectoryPicker()`, streams certificate files straight into a local directory with progress feedback and live cancellation.

---

## 6. JSON Config Portability & Proofing Tips

- Clicking **Save JSON** downloads a portable layout snapshot (`presetId`, `layers`, `signature`, `qrCode`, `dateFormat`, `idPrefix`, time/timezone settings) containing zero participant PII or private image blobs.
- Clicking **Load JSON** sanitizes coordinates, alignments, font enums, and colors through `parseStudioConfig()` before restoring the template.
- **Before Batch Export Checklist**:
  1. Click **Clean dupes** if the status badge flags duplicate recipient names.
  2. Click **Longest name** to inspect automatic scaling on the widest string in your list.
  3. Test one **Single** PDF/PNG download before generating a large multi-hundred-page packet.
