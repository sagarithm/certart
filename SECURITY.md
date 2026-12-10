# Security Policy

## Client-Side Privacy & Threat Model

**CertArt** (`https://certart.sagarithm.me`) is designed as a zero-upload client-side web application:

- All certificate rendering (`HTML5 Canvas 2D`), signature background knockout (`signatureProcessor.ts`), QR code encoding (`qrOverlay.ts`), multi-page PDF creation (`pdfExporter.ts`), and ZIP streaming (`zipWriter.ts`) run strictly in the user's browser.
- No uploaded certificate templates, participant CSV/TSV rows, handwritten signatures, or font files are transmitted to or stored by backend servers.
- Optional Studio draft state (`sgr-certart-draft-v1`) persists solely in browser `localStorage`; exported configuration snapshots (`.json`) are sanitized cleanly by `parseStudioConfig()` (`src/lib/cert/configIO.ts`) against invalid numbers, aligns, font names, and hex colors before restoring into state.
- `next.config.ts` enforces strict transport and frame protections across routes (`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) and disables `X-Powered-By`.

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.x` (`main`) | Yes |

## Reporting a Vulnerability

If you discover a security or privacy issue (such as unsafe SVG/font handling, cross-site injection in exported manifests/configs, prototype pollution in config import, or accidental network data leakage):

- **Do not** open a public GitHub issue with exploit details.
- Email **certart@sagarithm.me** or reach out via [sagarithm.me/contact](https://sagarithm.me/contact) with:
  - A clear description of the issue and affected file/route
  - Minimal reproduction steps or proof of concept
  - Impact assessment

You will receive an acknowledgment as soon as possible, and confirmed fixes will be coordinated before public disclosure.
