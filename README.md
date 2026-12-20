# ترويسة · Tarwissa

A privacy-first web app that generates administrative letterhead headers (ترويسات) for Moroccan schools as PNG/JPG images. Built with **Vite+** (React 19 + TypeScript + Vitest/Oxlint/Oxfmt) and packaged for **Cloudflare Workers Static Assets** with the Cloudflare Vite plugin and `cf` CLI.

![Official wide lockup on a school header](docs/samples/header-official-wide.png)

![Official square lockup, Arabic + French](docs/samples/header-official-square.png)

![Classic layout](docs/samples/header-classic.png)

## What it does

### Vector-first brand system

- The ministry emblem and typography are **real vector paths**, split from the official `men.gov.ma` theme SVGs (`ar`, `fr`, `amz`) into reusable fragments. There are no raster brand assets in the bundle.
- **Two shapes:** wide horizontal lockup (emblem centred between two language columns; single-language versions follow the official left/right placement) and square vertical lockup (country lines → emblem → ministry text(s) with gold divider).
- **Five language sets:** Arabic + Amazigh (Tifinagh), Arabic + French, Arabic only, French only, Amazigh only.
- **Kingdom line toggle:** hide/show «المملكة المغربية» / «Royaume du Maroc» / Tifinagh equivalent; the lockup recomputes its layout without it.
- **Custom logo upload:** PNG/JPG/WebP/SVG up to 4 MB replaces the official logo in either layout; the official variant controls are disabled while a custom logo is active.
- **No brand image files wasted:** the selected lockup SVG is composed from fragments and cached per variant; 20 shape × language × country variants are available without storing 20 copies of the emblem.

### Regional content, integrated into the identity

- **12 regional academies and 82 provincial directorates** with Arabic, French and (where attested) Tifinagh names. French names cover all 12 regions and all 82 directorates; Tifinagh directorate names are provided for the six Souss-Massa directorates and the major cities where an attested form was available.
- Selecting a region updates its directorate list and generates the academy/directorate lines in every active language; every line stays editable, with one click to restore automatic wording.
- **Academy, directorate and school lines are styled as a continuation of the official lockup**: Cairo (the closest freely available match to the official Arabic/Latin typography) at 700/600 weights for Arabic and French, Noto Sans Tifinagh for Tifinagh, black text and gold accent rule, green school name. With the default vector lockup this reads as one official block, as in the reference layout.
- **Three-level progressive settings** (built so a first-time, non-technical user only sees the minimum):
  1. **Level 1 — section switch:** «إظهار سطر الأكاديمية», «إظهار سطر المديرية», «إظهار اسم المؤسسة». Turning one off hides the whole section from the header.
  2. **Level 2 — the simple inputs:** turning a section on reveals only its selector or field — region select for the academy, directorate select for the directorate, school name input for the school. If the academy is hidden while the directorate stays on, the region select moves under the directorate switch so directorates remain selectable.
  3. **Level 3 — extra edit button:** a dashed «تعديل نص الأكاديمية» / «تعديل نص المديرية» button opens a nested editor with the actual Arabic, French and/or Tifinagh text fields and a per-line «استعادة النص التلقائي» action. It is closed by default. Customised lines show a small «نص مخصص» badge when collapsed, and turning a section off closes its editor. School-name fields in the second language (French for Arabic+French, Tifinagh for Arabic+Amazigh) are also behind an optional «إضافة اسم المؤسسة…» button so the default school section has one input only.

### Layout, export and privacy

- **Two styles in one grouped «الهوية البصرية والنمط» section:** official 2026 identity or classic centred emblem with Arabic/Tifinagh columns. Classic keeps the four-font picker (Noto Naskh Arabic, Noto Kufi Arabic, Cairo, Amiri); official automatically uses the identity-matching Cairo + Tifinagh fonts.
- **Artboards:** official wide 1700 × 520, official square 1700 × 640, classic 1700 × 300, each with A4 print (2480 px wide) and web (1200 px wide) presets, plus free width/height inputs. Anything is rendered by uniform scale + centring, so non-preset dimensions never clip.
- **Exports:** PNG (white or transparent), JPG (white forced, quality 0.94), and copy-PNG-to-clipboard, all generated at exact target pixels in the browser.
- **Arabic RTL interface**, responsive from 320 px, keyboard-focusable controls, semantic labels, reduced-motion support and a horizontally pannable preview on phones.
- **No backend, no uploads, no analytics.** State is saved in `localStorage` with a 180 ms debounce; oversized custom logos (over 1.5 M characters) work for the session but are intentionally not persisted, with a visible warning.

## Research

The need, domain findings, alternatives, sources and engineering rationale are in [`docs/research.md`](docs/research.md).

Key points:

- The current official name is **وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل** (2026–2027 identity `v19Oct2026`). Older headers keep circulating with previous names, so wording must be current and editable.
- Hierarchy: Kingdom → Ministry → Regional Academy (AREF) → Provincial Directorate (المديرية الإقليمية) → School. Official guidance says the ministry lockup must stay intact when academy, directorate or school names are added — hence the official layout keeps vector lockup pieces untouched while the classic layout is a separate style.
- Official SVGs already include standalone Arabic, French and Amazigh lockups; bilingual and square versions are composed from their official vector fragments rather than invented lettering. See [`brand-src/README.md`](brand-src/README.md) for provenance and checksums.

## Quick start

Requirements: Node.js 22.18+ (24/26 supported) and pnpm 12. Vite+ manages its own toolchain when needed.

```bash
pnpm install
pnpm dev        # Vite dev server with the Cloudflare plugin
pnpm check      # Oxfmt + Oxlint (type-aware) + TypeScript
pnpm test       # 22 unit tests
pnpm build      # type-check + production Build Output
pnpm preview    # serve the built site in the Workers runtime
```

## Deploying to Cloudflare

The project uses the current Cloudflare toolchain: `@cloudflare/vite-plugin` 2.x + `cloudflare.config.ts` + the `cf` CLI. Wrangler config is not needed.

```bash
pnpm exec cf auth login     # one-time login
pnpm deploy                 # pnpm build && cf deploy --prebuilt --mode production
pnpm deploy:dry-run         # build + validate Build Output without uploading
```

`pnpm build` writes the deployable output to `.cloudflare/output/v1/`. The site is static assets only; no Worker script is needed.

```ts
// cloudflare.config.ts
import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "tarwissa",
    compatibilityDate: "2026-12-20",
    assets: { notFoundHandling: "single-page-application" },
  },
});
```

> Change `worker.name` in `cloudflare.config.ts` if `tarwissa` is already taken in your account. Publishing requires a Cloudflare login or `CLOUDFLARE_API_TOKEN`; the repository itself is deployment-ready and the dry run succeeds.

## Scripts

| Script                | What it does                                                  |
| --------------------- | ------------------------------------------------------------- |
| `pnpm dev`            | Vite dev server through `vp dev` with the Cloudflare plugin   |
| `pnpm build`          | `tsc -b && vp build` → `.cloudflare/output/v1/`               |
| `pnpm preview`        | Preview the production Build Output locally in workerd        |
| `pnpm check`          | Vite+ check: formatting, Oxlint + type-aware lint, TypeScript |
| `pnpm test`           | Unit tests via Vitest (`vite-plus/test`)                      |
| `pnpm deploy`         | Build, then `cf deploy --prebuilt --mode production`          |
| `pnpm deploy:dry-run` | Build + validate the upload without credentials               |

Regenerating the vector fragments from `brand-src/` (only needed if upstream files change):

```bash
python3 scripts/build_brand_fragments.py   # requires lxml + svgpathtools
```

## Project structure

```text
.
├── cloudflare.config.ts        # Worker name + static assets SPA fallback
├── vite.config.ts              # Vite+ / React / Cloudflare plugin / tests
├── pnpm-workspace.yaml         # Vite+ catalog + approved native builds
├── brand-src/
│   ├── README.md               # provenance, checksums, what is official vs composed
│   └── official/               # official men.gov.ma ar / fr / amz SVGs
├── scripts/
│   └── build_brand_fragments.py
├── public/
│   ├── favicon.svg
│   └── zellige.svg             # subtle page background tile
├── src/
│   ├── App.tsx                 # state, asset loading, exports, page shell
│   ├── index.css               # design system + responsive RTL layout
│   ├── main.tsx                # font imports + React root
│   ├── brand/
│   │   ├── fragments.json      # generated vector fragments (emblem + text blocks)
│   │   ├── languages.ts        # 5 language sets + labels/badges
│   │   ├── lockups.ts          # official SVG lockup composer + asset cache
│   │   └── lockups.test.ts     # 20-variant matrix tests
│   ├── components/
│   │   ├── ControlPanel.tsx    # 5-step settings panel
│   │   ├── PreviewPanel.tsx    # live canvas, mobile centring, export buttons
│   │   └── Icons.tsx           # inline SVG icons + brand mark
│   ├── data/
│   │   ├── ministry.ts         # ministry strings, Tifinagh text, export fonts
│   │   └── education.ts        # 12 regions, 82 directorates, AR/FR/TIF line builders
│   └── lib/
│       ├── header-config.ts    # state, sanitising, persistence, boards, geometry
│       ├── header-canvas.ts    # unified official layout + classic layout + export
│       ├── image.ts            # image loader
│       └── header-config.test.ts
└── docs/
    ├── research.md
    └── samples/                # example exports and UI screenshots
```

## How it renders

1. **Vector lockup composer** (`src/brand/lockups.ts`) places normalized fragments from official SVGs into a self-contained SVG for the chosen `{shape, language, showCountry}`. The SVG is turned into a cached Blob URL/image; Canvas draws it at the destination pixel scale, so even 2480 px exports use vector source geometry.
2. **Unified official header** (artboard 1700 × 520 wide or 1700 × 640 square): the lockup sits at the top; below it, academy/directorate lines are laid out in matching typography and colours (right column primary, left column secondary for bilingual sets; centred for single-language sets). Long bilingual lines wrap to at most two lines rather than shrinking unevenly. A gold diamond divider and one or two school-name lines follow.
3. **Classic header** (artboard 1700 × 300): vector emblem centred, Arabic column on the right and Tifinagh column on the left using the chosen classic font, school name below.
4. **Fonts before drawing:** `ensureHeaderFonts` awaits `document.fonts.load()` for weights 500/600/700 of the active Arabic family plus Noto Sans Tifinagh before painting. Official always uses Cairo, which is loaded alongside all UI/classic fonts.
5. **Exports** always re-render a fresh offscreen canvas from current state (never grab a stale preview). PNG preserves alpha; JPG forces white. Clipboard writes PNG via `ClipboardItem`; unsupported browsers get an actionable message.
6. **Asset loading** is keyed by lockup variant so switching shape/language/country never shows a stale image; failed uploaded logos fall back to the official logo with a toast.

## Data and accuracy notes

- Region and directorate names are editable everywhere. French forms follow standard Moroccan administrative usage (`Direction Provinciale de…` / `d’…`, `Académie Régionale d’Éducation et de Formation de la Région de…`). A local directorate may use a slightly different spelling — edit the field once.
- French line labels in the UI remain Arabic because the interface is Arabic; selecting French-only switches the selects and text fields to French content.
- Tifinagh toponyms are not standardised in one accessible source for all 82 directorates. Rather than invent them, the app prefills country/ministry (inside the official vectors), all 12 region names, and attested directorate names; the rest are editable fields with a clear note. An Arabic-only fallback is never auto-translated into Tifinagh.

## Independence, branding and licences

This is an independent tool and is **not affiliated with or endorsed by** the Ministry of National Education, Preschool, Vocational Training and Qualification. It helps prepare a header; it does not replace the model officially adopted by a school or directorate. Verify wording and respect the official logo usage guide before sending an official document.

- Official vector files: `men.gov.ma` public theme SVGs (`logo-ar.svg`, `logo-fr.svg`, `logo-amz.svg`), corresponding to the `v19Oct2026` identity package. Usage guidance referenced from [e-tice](https://www.e-tice.com/logo-ministere-education-nationale-2026/) and [Minhaj Jadid](https://www.minhaj-jadid.com/logo-ministere-education-nationale-17763.html). The marks remain the property of their rights holder.
- Fonts: Fontsource packages under SIL OFL 1.1 — Noto Naskh Arabic, Noto Kufi Arabic, Cairo, Amiri, Reem Kufi, Noto Sans Tifinagh, IBM Plex Sans Arabic.
- Code: no licence file has been added yet; add one before public distribution.

## Verification

- `pnpm check` — formatting, type-aware lint and TypeScript pass with zero warnings.
- `pnpm test` — 22 unit tests covering the 12/82 dataset, Arabic/French/Tifinagh line builders, the 20-lockup variant matrix, fragment counts, state sanitising, persistence rules, boards, geometry and export names.
- Playwright (Chromium) end-to-end exercised on dev and production preview: the full three-level flow (section switch → simple input → extra edit editor, including auto-close and «نص مخصص» badges), all five language sets and both shapes, country toggle, custom logo upload/disabled states/removal, classic layout + font picker, dimensions/presets, transparent PNG + white JPG downloads, clipboard copy, reload persistence, invalid uploads and reset. No console errors.
- Visual checks at 1440, 1024, 820, 390 and 320 px; all layouts keep page width and export proper margins. Stress checks with the longest Casablanca names and 120 % text scale pass.
- `pnpm deploy:dry-run` validates 39 Build Output assets.
