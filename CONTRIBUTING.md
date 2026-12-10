# Contributing to CertArt

Thank you for helping improve **CertArt** (`https://certart.sagarithm.me`). Every feature in CertArt is engineered around one core invariant: **100% client-side execution** — participant rosters, signatures, templates, and custom fonts must stay strictly inside the user's browser without remote uploads.

## Prerequisites

- **Node.js**: `22.x` (see [.nvmrc](./.nvmrc))
- **npm**: Included with Node.js 22
- **Python 3.10+**: Optional, required only for the unified 6-stage runner (`python test/full_suite.py`)

## Local Setup

```bash
git clone https://github.com/sagarithm/certart.git
cd certart
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) for the 3D gallery showcase and [http://localhost:3000/studio](http://localhost:3000/studio) for the interactive certificate workbench.

## Repository Architecture & Coding Standards

Follow **sagarithm** (`Sgr*` / `sgr-*`) coding conventions across every pull request:

1. **Zero Server Uploads**: Never transmit uploaded templates, signatures, CSV/TSV rosters, custom fonts, or generated certificates to an external API or telemetry endpoint.
2. **Pure Core Modules**: Keep parsing, rendering math, PDF/ZIP binary serialization, and diagnostics in pure TypeScript modules under `src/lib/cert/` so they remain testable in Node with Vitest. Avoid generic dumpster directories (`utils/`, `helpers/`, `common/`).
3. **Self-Contained Product UI (`Sgr*`)**: Prefix shared Studio/Gallery components with `Sgr*` (`src/components/studio/`) and CSS classes/tokens with `sgr-*` / `--sgr-*` (`src/styles/sagarithm.css`), keeping all components self-contained within this repository.
4. **Next.js 16 Cache Components Compatibility**: Remember `cacheComponents: true` is active in `next.config.ts` — avoid unguarded non-deterministic time calls (`new Date()`) directly inside prerendered Client Component initial state.
5. **Accessible, Responsive Controls**: Floating popovers (`SgrPortalPopover`, `SgrColorField`, `SgrSelect`, `SgrDatePicker`, `SgrTimePicker`) must clamp cleanly within both Desktop (`1280+`) and Mobile (`Pixel 5` / `393px`) viewports and support keyboard navigation.

## Verification Before Opening a PR

Run every check that CI executes:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
npm run health
npm run doctor
```

Workspace structure and security hygiene are verified using [`sagarithm-kit`](https://kit.sagarithm.in) (`npm run health` / `npm run doctor` / `npm run audit`). Or run all 6 verification stages (static analysis, Vitest, Next.js build, HTTP header/SEO/404 smoke checks, and Playwright Desktop + Mobile E2E) in one command:

```bash
python test/full_suite.py
```

## Pull Request Guidelines

- Keep PRs focused and include updated tests in `test/unit/` and/or `test/e2e/` for behavior changes.
- Update relevant files in `docs/`, `CHANGELOG.md`, `public/llms.txt`, and `public/llms-full.txt` when adding or changing user-facing Studio features or routes.
- Preserve [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md) visual tokens (`#E0DDEB` Lilac, `#111111` Ink, `#F2EEE8` Bone, `#6F5FF2` Spark, `General Sans`, `Departure Mono`).

## Code of Conduct

By participating in this project, you agree to abide by the [Code of Conduct](./CODE_OF_CONDUCT.md).
