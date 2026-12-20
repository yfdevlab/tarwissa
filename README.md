# ترويسة · Tarwissa

A privacy-first web app and SEO static website that generates administrative letterhead headers (ترويسات) for Moroccan schools as PNG/JPG/Word files, plus a pre-generated catalogue of ministry logos and regional/directorate headers. Built with **Vite+** (React 19 + TypeScript + Vitest/Oxlint/Oxfmt) and packaged for **Cloudflare Workers Static Assets** with the Cloudflare Vite plugin and `cf` CLI.

![Wide mode on a school header](docs/samples/header-official-wide.png)

![Centered mode](docs/samples/header-official-centered.png)

![Square mode](docs/samples/header-official-square.png)

## Website structure

- **`/` — landing page:** product details, multilingual SEO copy (Arabic / French / English keywords), links to `/logos/`, `/regions/`, featured regional pages, FAQ and a big «خصّص ترويستك الآن» CTA to `/customize/`.
- **`/customize/` — the generator app:** the interactive React app (three modes, languages, three-level section settings, width slider, font scale, PNG/JPG/Word export).
- **`/logos/` — non-regional catalogue:** 9 pre-generated official ministry logo/header variants (square, centered, wide × Arabic only, Arabic+French, Arabic+Amazigh) with preview, PNG, JPG and Word downloads.
- **`/regions/` — directory:** all 12 regional academies and 82 provincial directorates, linking to every regional page.
- **`/regions/<region>/<directorate>/` — 82 regional pages:** 5 pre-generated variants per page (wide Arabic+French, wide Arabic+Amazigh, centered Arabic only, centered French only, centered Amazigh only), each with preview, PNG, JPG and Word downloads, related directorate links, breadcrumbs and a big customize CTA.
- **SEO:** every page has a unique Arabic title/description, multilingual keywords (ترويسة، ورق ممهر، en-tête، papier à en-tête، header، letterhead، logo ministry…), canonical URL, Open Graph/Twitter tags, JSON-LD (WebPage, ItemList, BreadcrumbList, FAQPage, CreativeWork/ImageObject/DigitalDocument), descriptive image filenames/alts/dimensions, plus `sitemap.xml`, `robots.txt` and `llms.txt`.

Pre-generated assets live in `public/media/` (419 variants × PNG/JPG/DOCX = 1257 files) and are built by `scripts/generate-site.mjs` using the app's own canvas renderer and docx builder. Set `SITE_URL` when regenerating if the production domain differs from the default `https://tarwissa.yfdevlab.com`.

## What it does

### Vector-first brand system

- The ministry emblem and typography are **real vector paths**, split from the official `men.gov.ma` theme SVGs (`ar`, `fr`, `amz`) into reusable fragments. There are no raster brand assets in the bundle.
- **Shared navbar across the site:** the static SEO pages and `/customize/` use the same sticky topbar with the BrandMark logo, tabs (الرئيسية، شعارات جاهزة، الجهات والمديريات) and a prominent customize CTA on static pages.
- **Three official modes, one identity:**
  - **مربّع (square):** vertical square lockup (country lines → emblem → ministry text(s)), roomier spacing and slightly larger type.
  - **في الوسط (centered):** standard horizontal official lockup centred with natural spacing.
  - **عريض (wide):** the same horizontal lockup with extra spacing added on both sides of the central emblem so the side text — and the regional lines below — reach the lockup edges.
- **Five language sets:** Arabic + Amazigh (Tifinagh), Arabic + French, Arabic only, French only, Amazigh only.
- **Kingdom line toggle:** hide/show «المملكة المغربية» / «Royaume du Maroc» / Tifinagh equivalent; the lockup recomputes its layout without it.
- **Official logo only:** no logo upload and no logo-preview row; the header always carries the vector ministry identity.
- **No brand image files wasted:** the selected lockup SVG is composed from fragments and cached per variant; 30 shape × language × country variants are available without storing 30 copies of the emblem.

### Regional content, integrated into the identity

- **12 regional academies and 82 provincial directorates** with Arabic, French and (where attested) Tifinagh names. French names cover all 12 regions and all 82 directorates; Tifinagh directorate names are provided for the six Souss-Massa directorates and the major cities where an attested form was available.
- Selecting a region updates its directorate list and generates the academy/directorate lines in every active language; every line stays editable, with one click to restore automatic wording.
- **Friendly school name examples:** quick level chips (ابتدائية، مجموعة مدارس، ثانوية إعدادية، ثانوية تأهيلية، مركز تكوين مهني) fill realistic Arabic/French school examples inspired by the reference tool, with friendly placeholders.
- **Academy, directorate and school lines are styled as a continuation of the official lockup**: Cairo (the closest freely available match to the official Arabic/Latin typography) at 700/600 weights for Arabic and French, Noto Sans Tifinagh for Tifinagh, black text and gold accent rule, green school name. With the default vector lockup this reads as one official block, as in the reference layout.
- **Three-level progressive settings** (built so a first-time, non-technical user only sees the minimum):
  1. **Level 1 — section switch:** «إظهار سطر الأكاديمية», «إظهار سطر المديرية», «إظهار اسم المؤسسة». Turning one off hides the whole section from the header.
  2. **Level 2 — the simple inputs:** turning a section on reveals only its selector or field — region select for the academy, directorate select for the directorate, school name input for the school. If the academy is hidden while the directorate stays on, the region select moves under the directorate switch so directorates remain selectable.
  3. **Level 3 — extra edit button:** a dashed «تعديل نص الأكاديمية» / «تعديل نص المديرية» button opens a nested editor with the actual Arabic, French and/or Tifinagh text fields and a per-line «استعادة النص التلقائي» action. It is closed by default. Customised lines show a small «نص مخصص» badge when collapsed, and turning a section off closes its editor. School-name fields in the second language (French for Arabic+French, Tifinagh for Arabic+Amazigh) are also behind an optional «إضافة اسم المؤسسة…» button so the default school section has one input only.

### Layout, export and privacy

- **Mode selector inside «الهوية البصرية والنمط»:** three illustrated option cards — «مربّع», «في الوسط», «عريض» — side by side on large screens and stacked one per line on phones, each with a one-line description. All three use the official theme; typography is fixed to Cairo + Noto Sans Tifinagh, and centered vs wide differ only in horizontal spacing. The Amazigh language badge uses the Tifinagh yaz ⵣ.
- **Header size and content scale are separate controls:**
  - **حجم الترويسة** (in «الهوية البصرية والنمط») merges the three presets (standard / A4 / web) with a simple width slider. Dragging the width slider changes width only and leaves height untouched; presets apply their width and height values. Height changes with the content/font scale below (and, in logo-only mode, follows the cropped lockup ratio).
  - **حجم الشعار والنصوص** (in «الخط والحجم») scales the official lockup and the added academy/directorate/school lines together; canvas height scales with it while width stays fixed.
  - **Logo-only crop:** hiding all three sections (academy, directorate, school) crops the canvas around the official lockup at its own aspect ratio and fills the chosen width. In square mode this produces a clean square logo image (for example 1200 × 1200) instead of a wide white header.
- **Artboards:** square 1700 × 640, centered 1700 × 520 and wide 1700 × 520, each with standard, A4 print (2480 px wide) and web (1200 px wide) presets, plus a width-only slider (800–3200 px). Anything is rendered by uniform scale + centring, so non-preset dimensions never clip.
- **Exports:** PNG (white background), JPG (quality 0.94), copy-PNG-to-clipboard, and **Word (.docx)** — all generated at exact target pixels in the browser. The preview's dashed border marks the exact bounds of the image that will be downloaded and is never included in the export.
- **Ready-to-edit Word document:** «تنزيل Word» packages the rendered header PNG into a standards-compliant A4 `.docx` (zero-dependency stored-ZIP OOXML builder) with the header at the top of the page and an RTL body paragraph ready for typing.
- **Document-context preview:** the header sits on a white document sheet with subtle skeleton lines below it to show real page context; the skeleton is decorative and never exported.
- **Preview height is capped** (300 px on desktop, 240 px on mobile) while width follows the image aspect ratio, so tall/square exports and the download buttons stay visible without scrolling. «الهوية البصرية والنمط» is the first settings section.
- **Arabic RTL interface**, responsive from 320 px, keyboard-focusable controls, semantic labels, reduced-motion support and a horizontally pannable preview on phones.
- **No backend, no uploads, no analytics.** State is saved in `localStorage` with a 180 ms debounce.

## Research

The need, domain findings, alternatives, sources and engineering rationale are in [`docs/research.md`](docs/research.md).

Key points:

- The current official name is **وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل** (2026–2027 identity `v19Oct2026`). Older headers keep circulating with previous names, so wording must be current and editable.
- Hierarchy: Kingdom → Ministry → Regional Academy (AREF) → Provincial Directorate (المديرية الإقليمية) → School. Official guidance says the ministry lockup must stay intact when academy, directorate or school names are added — hence both wide and centered modes keep the official vector lockup untouched.
- Official SVGs already include standalone Arabic, French and Amazigh lockups; bilingual and square versions are composed from their official vector fragments rather than invented lettering. See [`brand-src/README.md`](brand-src/README.md) for provenance and checksums.

## Quick start

Requirements: Node.js 22.18+ (24/26 supported) and pnpm 12. Vite+ manages its own toolchain when needed.

```bash
pnpm install
pnpm dev        # Vite dev server with the Cloudflare plugin
pnpm check      # Oxfmt + Oxlint (type-aware) + TypeScript
pnpm test       # 30 unit tests
pnpm build      # type-check + production Build Output
pnpm preview    # serve the built site in the Workers runtime
```

## Deploying to Cloudflare

The project uses the current Cloudflare toolchain: `@cloudflare/vite-plugin` 2.x + `cloudflare.config.ts` + the `cf` CLI. Wrangler config is not needed.

```bash
pnpm exec cf auth login     # one-time login
pnpm deploy                 # pnpm build && cf deploy --prebuilt --mode production
pnpm deploy:dry-run         # build + validate Build Output without uploading
pnpm generate:site          # regenerate static SEO pages + media (add --force to rebuild assets)
```

`pnpm build` writes the deployable output to `.cloudflare/output/v1/`. It regenerates the static SEO pages and pre-rendered media first so the catalogue is always in sync with the app. The site is static assets only; no Worker script is needed.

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

| Script                | What it does                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `pnpm dev`            | Vite dev server through `vp dev` with the Cloudflare plugin                               |
| `pnpm build`          | Type-check, regenerate SEO pages + media (`generate-site.mjs --force`), then `vp build`   |
| `pnpm preview`        | Preview the production Build Output locally in workerd                                    |
| `pnpm check`          | Vite+ check: formatting, Oxlint + type-aware lint, TypeScript                             |
| `pnpm test`           | Unit tests via Vitest (`vite-plus/test`)                                                  |
| `pnpm deploy`         | Build, then `cf deploy --prebuilt --mode production`                                      |
| `pnpm deploy:dry-run` | Build + validate the upload without credentials                                           |
| `pnpm generate:site`  | Regenerate landing, SEO pages, sitemap and pre-rendered media (`--force` rebuilds assets) |

Regenerating the vector fragments from `brand-src/` (only needed if upstream files change):

```bash
python3 scripts/build_brand_fragments.py   # requires lxml + svgpathtools
```

## Project structure

```text
.
├── index.html                  # generated SEO landing page
├── customize/index.html        # generator app entry (/customize/)
├── cloudflare.config.ts        # Worker name + static assets SPA fallback
├── vite.config.ts              # Vite+ / React / Cloudflare plugin / multi-page inputs
├── pnpm-workspace.yaml         # Vite+ catalog + approved native builds
├── brand-src/
│   ├── README.md               # provenance, checksums, what is official vs composed
│   └── official/               # official men.gov.ma ar / fr / amz SVGs
├── scripts/
│   ├── build_brand_fragments.py
│   └── generate-site.mjs       # static SEO site + media generator (Playwright)
├── tools/generator/            # dev-only browser renderer bridge
├── public/
│   ├── site.css, fonts/        # static SEO pages styles + self-hosted fonts
│   ├── logos/ regions/         # generated SEO pages (landing root index.html)
│   ├── media/                  # 419 PNG/JPG/DOCX variants + manifest.json
│   ├── sitemap.xml robots.txt llms.txt
│   ├── favicon.svg
│   └── zellige.svg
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
│   │   ├── ministry.ts         # ministry strings, Tifinagh text, official fonts
│   │   └── education.ts        # 12 regions, 82 directorates, line builders, school examples
│   └── lib/
│       ├── header-config.ts    # state, sanitising, persistence, boards, geometry
│       ├── header-canvas.ts    # official square/centered/wide layout + export
│       ├── docx.ts             # zero-dependency A4 Word (.docx) builder
│       ├── docx.test.ts        # ZIP/OOXML packaging tests
│       ├── image.ts            # image loader
│       └── header-config.test.ts
└── docs/
    ├── research.md
    └── samples/                # example exports and UI screenshots
```

## How it renders

1. **Vector lockup composer** (`src/brand/lockups.ts`) places normalized fragments from official SVGs into a self-contained SVG for the chosen `{shape, language, showCountry}` (`square`, `centered`, `wide`). The SVG is turned into a cached Blob URL/image; Canvas draws it at the destination pixel scale, so even 2480 px exports use vector source geometry.
2. **Unified official header:** the lockup sits at the top; below it, academy/directorate lines are laid out in matching typography and colours (right column primary, left column secondary for bilingual sets; centred for single-language sets). Long bilingual lines wrap to at most two lines rather than shrinking unevenly. A gold diamond divider and one or two school-name lines follow. Square mode (1700 × 640) uses the square lockup with roomier gaps and slightly larger type; centered (1700 × 520) uses the compact horizontal lockup; wide (1700 × 520) stretches the horizontal lockup to 1560 units so its side text and the regional lines share the same left/right edges.
3. **Fonts before drawing:** `ensureHeaderFonts` awaits `document.fonts.load()` for weights 500/600/700 of Cairo plus Noto Sans Tifinagh before painting.
4. **Exports** always re-render a fresh offscreen canvas from current state (never grab a stale preview). PNG preserves alpha; JPG forces white. Clipboard writes PNG via `ClipboardItem`; unsupported browsers get an actionable message.
5. **Asset loading** is keyed by lockup variant so switching mode/language/country never shows a stale image.

## Data and accuracy notes

- Region and directorate names can be edited from each section's «تعديل النص» button. French forms follow standard Moroccan administrative usage (`Direction Provinciale de…` / `d’…`, `Académie Régionale d’Éducation et de Formation de la Région de…`). A local directorate may use a slightly different spelling — edit the field once.
- French line labels in the UI remain Arabic because the interface is Arabic; selecting French-only switches the selects and text fields to French content.
- Tifinagh toponyms are not standardised in one accessible source for all 82 directorates. Rather than invent them, the app prefills country/ministry (inside the official vectors), all 12 region names, and attested directorate names; the rest are editable fields with a clear note. An Arabic-only fallback is never auto-translated into Tifinagh.

## Independence, branding and licences

This is an independent tool and is **not affiliated with or endorsed by** the Ministry of National Education, Preschool, Vocational Training and Qualification. It helps prepare a header; it does not replace the model officially adopted by a school or directorate. Verify wording and respect the official logo usage guide before sending an official document.

- Official vector files: `men.gov.ma` public theme SVGs (`logo-ar.svg`, `logo-fr.svg`, `logo-amz.svg`), corresponding to the `v19Oct2026` identity package. Usage guidance referenced from [e-tice](https://www.e-tice.com/logo-ministere-education-nationale-2026/) and [Minhaj Jadid](https://www.minhaj-jadid.com/logo-ministere-education-nationale-17763.html). The marks remain the property of their rights holder.
- Fonts: Fontsource packages under SIL OFL 1.1 — Cairo, Reem Kufi, Noto Sans Tifinagh, IBM Plex Sans Arabic.
- Code: no licence file has been added yet; add one before public distribution.

## Verification

- `pnpm check` — formatting, type-aware lint and TypeScript pass with zero warnings.
- `pnpm test` — 30 unit tests covering the 12/82 dataset, school examples, Arabic/French/Tifinagh line builders, the 30-lockup variant matrix, fragment counts, state sanitising, square/centered/wide mode switching, width-only resizing, font-scale height changes, coat-of-arms scaling, logo-only cropping, boards, geometry, export names and Word .docx packaging.
- Playwright (Chromium) end-to-end exercised on dev and production preview: the full three-level flow (section switch → simple input → extra edit editor, including auto-close and «نص مخصص» badges), all five language sets and all three modes (square / centered / wide), country toggle, width slider + auto height, presets, logo-only square crop, content scale, white PNG/JPG downloads, Word (.docx) download, clipboard copy, reload persistence and reset. The static SEO site is also tested: landing, `/logos/` (9 variants), `/regions/` (82 links), a regional page (5 variants: wide AR+FR/AR+AM, centered AR/FR/AM only), all images loading, PNG/JPG/DOCX downloads, canonical/keywords/JSON-LD, and `/customize/` app + school example chips. No console errors.
- Visual checks at 1440, 1024, 820, 390 and 320 px; all layouts keep page width and export proper margins. Stress checks with the longest Casablanca names and 120 % text scale pass.
- `pnpm deploy:dry-run` validates 39 Build Output assets.

---

صُنع بواسطة [YF Dev Lab](https://yfdevlab.com) — تواصل معنا على [contact@yfdevlab.com](mailto:contact@yfdevlab.com).
