# ترويسة · Tarwissa

A small, privacy-first web app that generates administrative letterhead headers (ترويسات) for Moroccan schools as PNG/JPG images.

Built with **Vite+** (React 19 + TypeScript + Vitest/Oxlint/Oxfmt) and packaged for **Cloudflare Workers Static Assets** using the Cloudflare Vite plugin and the `cf` CLI.

![Official 2026 layout](docs/samples/header-official.png)

![Classic layout](docs/samples/header-classic.png)

## What it does

- **Two header layouts**
  - **رسمي 2026** — keeps the official Ministry visual identity (Arabic + Tifinagh lockup, v19Oct2026) intact, with the regional academy, provincial directorate and school name underneath.
  - **كلاسيكي** — inspired by the reference tool: emblem in the centre, Arabic hierarchy on the right, Tifinagh on the left, school name below the emblem.
- **Driven by the real administrative hierarchy** — 12 regional academies (AREF) and 82 provincial directorates; choosing a region refreshes its directorate list and the generated academy/directorate lines. All four lines remain editable, with one click to restore the automatic wording.
- **Custom branding** — use the bundled official emblem/lockup or upload a school logo (PNG, JPG, WebP, SVG, up to 4 MB), then scale it.
- **Bilingual Arabic + Tifinagh** — self-hosted fonts (Noto Naskh Arabic, Noto Kufi Arabic, Cairo, Amiri, Reem Kufi for the interface, Noto Sans Tifinagh). No font installation needed.
- **Print-ready export** — 1700 × 440 / 1700 × 300 artboards, A4 print preset (2480 px wide), web preset (1200 px wide), arbitrary dimensions, white or transparent background, PNG + JPG + copy-to-clipboard.
- **Private by design** — there is no backend, no analytics, and no upload. Images are drawn on a `<canvas>` in the browser. State is persisted in `localStorage`; nothing leaves the device.
- **Arabic RTL interface** — responsive down to 320 px, keyboard-focusable controls, semantic labels, reduced-motion support, and a horizontally pannable preview on phones.

## Why / research

The product brief, domain findings, alternatives and implementation rationale are in [`docs/research.md`](docs/research.md).

Key findings:

- The current official ministry name (2026–2027 identity package `v19Oct2026`) is **وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل**. Older headers circulating online still use previous names, so the header text must be current and editable.
- The school header is a hierarchy: Kingdom → Ministry → Regional Academy (AREF) → Provincial Directorate (المديرية الإقليمية) → School.
- Official brand guidance says the ministry lockup must not be altered when adding academy, directorate or school names. That is why the default layout keeps the full lockup untouched, while the classic layout is offered as a separate style.
- Moroccan schools routinely need consistent headers for letters, reports, minutes and certificates; the existing demand is visible in recurring Word-template downloads and the reference Windows utility. A no-install, no-upload browser tool is the simplest fit.

## Quick start

Requirements: Node.js 22.18+ (or 24+/26+) and pnpm 12 (Vite+ manages its own toolchain if needed).

```bash
pnpm install
pnpm dev        # local dev server with the Cloudflare plugin
pnpm check      # formatting, linting and type checking (Vite+)
pnpm test       # unit tests (15)
pnpm build      # type-check + production Build Output
pnpm preview    # run the built site locally in the Workers runtime
```

## Deploying to Cloudflare

This project uses the current Cloudflare toolchain: `@cloudflare/vite-plugin` 2.x + `cloudflare.config.ts` + the `cf` CLI. Wrangler configuration is no longer needed by the plugin.

```bash
pnpm exec cf auth login     # one-time browser/device login
pnpm deploy                 # pnpm build && cf deploy --prebuilt --mode production
```

Validate the build without uploading anything:

```bash
pnpm deploy:dry-run         # pnpm build && cf deploy --prebuilt --mode production --dry-run
```

`cloudflare.config.ts`:

```ts
import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "tarwissa",
    compatibilityDate: "2026-12-20",
    assets: { notFoundHandling: "single-page-application" },
  },
});
```

`pnpm build` writes the deployable output to `.cloudflare/output/v1/` (client assets + `config.json`). The site is a pure static-assets app; there is no Worker script to maintain. After deploying, `https://tarwissa.<your-subdomain>.workers.dev` is the default URL; add a custom domain from the Cloudflare dashboard if wanted.

> Note: the project is deployment-ready and the dry run succeeds. Publishing to a real Cloudflare account requires a `cf auth login` (or `CLOUDFLARE_API_TOKEN`).

## Scripts

| Script                | What it does                                                                 |
| --------------------- | ---------------------------------------------------------------------------- |
| `pnpm dev`            | Start Vite+ dev server inside the Cloudflare plugin runtime                  |
| `pnpm build`          | `tsc -b && vp build` → `.cloudflare/output/v1/`                              |
| `pnpm preview`        | Preview the production build locally via Workers runtime (Miniflare/workerd) |
| `pnpm check`          | Vite+ check: Oxfmt formatting, Oxlint + type-aware lint, TypeScript          |
| `pnpm test`           | Run unit tests with Vitest through `vite-plus/test`                          |
| `pnpm deploy`         | Build, then `cf deploy --prebuilt --mode production`                         |
| `pnpm deploy:dry-run` | Build + validate the upload without credentials                              |

## Project structure

```text
.
├── cloudflare.config.ts        # Cloudflare Worker + static assets config
├── vite.config.ts              # Vite+ / React / Cloudflare plugin / test config
├── pnpm-workspace.yaml         # Vite+ catalog + approved native builds
├── public/
│   ├── favicon.svg
│   └── zellige.svg             # subtle page background tile
├── src/
│   ├── App.tsx                 # state, uploads, export handlers, page shell
│   ├── index.css               # design system + responsive RTL layout
│   ├── main.tsx                # font imports + React root
│   ├── assets/brand/           # cropped official lockup + emblem (WebP)
│   ├── components/
│   │   ├── ControlPanel.tsx    # 5-step settings panel
│   │   ├── PreviewPanel.tsx    # live canvas, centring, export buttons
│   │   └── Icons.tsx           # inline SVG icons + brand mark
│   ├── data/
│   │   ├── ministry.ts         # ministry strings, Tifinagh text, export fonts
│   │   └── education.ts        # 12 regions, 82 directorates, line builders
│   └── lib/
│       ├── header-config.ts    # state shape, sanitising, persistence, geometry
│       ├── header-canvas.ts    # Canvas 2D layout, rendering, export, clipboard
│       └── header-config.test.ts
└── docs/
    ├── research.md
    └── samples/                # example exports and UI screenshots
```

## How the generator works

1. **Artboard + uniform scaling** — each layout has a fixed 1700 px artboard (440 px tall for official, 300 px for classic). Any requested size is rendered by computing `scale = min(width / 1700, height / baseHeight)` and centring the artboard, so arbitrary dimensions never distort or clip the design. Text sizes are in artboard pixels and stay tuned to the artboard proportions.
2. **Fonts before drawing** — `ensureHeaderFonts()` awaits `document.fonts.load()` for the selected Arabic family (weights 500 + 700) and Noto Sans Tifinagh before a canvas frame is painted. The preview refetches after each change; exports build a fresh offscreen canvas so the downloaded file always equals the current state.
3. **Bidi text on Canvas** — Arabic blocks set `ctx.direction = "rtl"`, Tifinagh blocks use `"ltr"`; blocks are measured and wrapped with `fitText` (binary search for the largest size that respects the line budget, with safe shrinking so long names never clip). Alignment is per-block (`right` for Arabic, `left` for Tifinagh, `center` for the school line).
4. **Persistence** — sanitised state is stored under `tarwissa:header:v1` with a 180 ms debounce. Uploaded logos above 1.5 M characters still work for the session but are intentionally left out of persisted state to avoid quota failures; the UI says so.
5. **Export** — PNG uses `canvas.toBlob("image/png")`; JPG re-renders with a forced white background at quality 0.94 (JPG cannot carry alpha). Clipboard uses `ClipboardItem({ "image/png": blob })` with a clear fallback message when unsupported.
6. **No server rendering** — the PNG is produced at exact pixel dimensions locally. This avoids Cloudflare cold starts, per-image compute and any privacy question around uploaded school data.

## Data accuracy notes

- Regions and directorates follow the 12-region / 82-directorate structure (Decree 2.16.112 and later updates; current listings from 2025–2026 education directories). Names are editable in case a local directorate uses a variant spelling.
- Arabic line formulas match the prevailing administrative style: `الأكاديمية الجهوية للتربية والتكوين لجهة …` and `المديرية الإقليمية بـ…`.
- Tifinagh region names are supplied for all 12 regions; directorate Tifinagh names are only prefilled where an attested form was available (notably the Souss-Massa directorates). For the rest the field is left empty with an explanation instead of inventing an official translation — type the locally used form once and it exports immediately.
- Names are configurable in the UI, including the ministry identity embedded in the bundled official logo. If the ministry changes again, upload the new official lockup or update the strings in `src/data/education.ts` / `ministry.ts` and regenerate the brand WebPs.

## Independence, branding and licences

This is an independent tool and is **not affiliated with or endorsed by** the Ministry of National Education, Preschool, Vocational Training and Qualification. It helps prepare a header; it does not replace the model officially adopted by a school or directorate. Always verify the wording and respect the official logo usage guide before sending an official document.

- Official logo lockup and emblem: derived from the public identity package `Logo Ministère Education Nationale v19Oct2026` (Division de la Communication – Charte Graphique), republished by [e-tice](https://www.e-tice.com/logo-ministere-education-nationale-2026/) and [Minhaj Jadid](https://www.minhaj-jadid.com/logo-ministere-education-nationale-17763.html). The mark remains the property of its respective rights holder and should be used in accordance with the ministry's usage guidance (do not recolour, stretch or redraw it).
- Fonts: [Fontsource](https://fontsource.org/) packages under SIL OFL 1.1 — Noto Naskh Arabic, Noto Kufi Arabic, Cairo, Amiri, Reem Kufi, Noto Sans Tifinagh, IBM Plex Sans Arabic.
- Code: no licence file has been added yet; add one before distributing publicly.

## Verification performed

- `pnpm check` — formatting, Oxlint (type-aware) and TypeScript pass.
- `pnpm test` — 15 unit tests covering the 12 regions / 82 directorates, line builders, state sanitising, persistence rules, geometry, presets and filenames.
- End-to-end in Chromium: region/directorate switching, manual line restore, Tifinagh editing, layout/font switching, custom logo upload/reject/remove, custom dimensions, transparent PNG and JPG downloads, clipboard copy, reload persistence, reset, console-error free. Run against both the dev server and the production `pnpm preview` Workers runtime.
- `pnpm build` + `cf deploy --prebuilt --mode production --dry-run` — build output validates (41 assets, no bindings).
- Visual checks at 1440, 1024, 820, 390 and 320 px widths with no horizontal page overflow.
