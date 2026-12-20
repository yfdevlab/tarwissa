# Research: administrative header generator for Moroccan schools

Date: 20 December 2026
Product working name: **ترويسة / Tarwissa**
Revision: 5 — official-only identity with square/centered/wide modes, width-driven auto-height sizing, unified content scale and no logo upload (20 December 2026).

## 1. The need

### Who it is for

- Teachers and school administrators (directors, secretaries, coordinators) in Moroccan public primary, middle and high schools.
- Staff at regional academies (AREF) and provincial directorates who prepare circulars, reports, minutes and certificates.
- Teacher-training and support communities that redistribute Word templates at the start of every school year.

### The job to be done

A school produces many documents that need a consistent, recognisable administrative header: letters to parents or authorities, reports, meeting minutes, certificates, class records, exam-related notices. The header carries the chain of authority — Kingdom of Morocco, the ministry, the regional academy, the provincial directorate and the school — often with the ministry emblem or the school logo, in Arabic and optionally Tifinagh.

Doing this by hand is repetitive and error-prone:

- Word templates break when logos are resized or text wraps differently on another machine.
- Teachers exchange static screenshots and old templates copied from one school to the next; headers with outdated ministry names keep circulating after each government reshuffle.
- Tifinagh needs a font that is not installed on every Windows machine, so it often renders as empty boxes or gets removed.
- Some schools want their own logo; others want to keep the official emblem and must not distort it.
- The reference tool in the brief is a feature-rich Windows desktop utility (font selection, pixel size, transparent background, export to PNG/JPG, copy to clipboard, open export folder). Its layout — emblem centred, Arabic hierarchy on the right, Tifinagh on the left, school name below — is the established mental model users already recognise, but it is desktop-only, has no install-free option, and its interface is dense.

### Evidence of demand

- Moroccan education sites publish and repeatedly refresh "new ministry logo/header 2026–2027" downloads in Word, PNG, PDF and SVG; the 2026 logo update triggered a new wave of such pages ([e-tice](https://www.e-tice.com/logo-ministere-education-nationale-2026/), [Minhaj Jadid](https://www.minhaj-jadid.com/logo-ministere-education-nationale-17763.html), [Taalim Primaire](https://www.taalimprimaire.com/2025/06/logo-men-academie-direction.html), [Taalim.net](https://www.taalim.net/2026/10/2027.html)).
- Taalim Primaire's logo library reports 192 files covering 12 academies and 82 directorates, showing that demand exists below the national level, not just for the ministry logo.
- Guides for inserting a header in Word — keep proportions, use a transparent PNG, leave margins, don't edit the ministry part — describe exactly the repeated manual work this app automates ([Taalim Primaire notice](https://www.taalimprimaire.com/2025/06/logo-men-academie-direction.html), [e-tice guidance](https://www.e-tice.com/logo-ministere-education-nationale-2026/)).
- Practice in the field: separate images for the academy, directorate and school are often pasted into a Word header; templates are shared as `.docx` files because generating the image itself is the hard part.

### What "good" looks like

1. Open a URL, no account, no installation, works on a phone.
2. Pick a region and a province/directorate; the long official names are generated correctly.
3. Type the school name.
4. See a faithful live preview, then download a crisp PNG (or JPG), white or transparent, at print or web size.
5. Nothing is uploaded to a server; the school data never leaves the device.

## 2. Domain findings

### Administrative hierarchy

| Level                  | Arabic term in the header                                     | Notes                                                                                                   |
| ---------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| State                  | المملكة المغربية                                              | Embedded in the official lockup (can be hidden with a toggle)                                           |
| Ministry               | وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل | Official name carried by the 2026 identity package                                                      |
| Region / academy       | الأكاديمية الجهوية للتربية والتكوين لجهة …                     | 12 regional academies (AREF), one per region                                                            |
| Province / directorate | المديرية الإقليمية بـ …                                        | 82 provincial directorates; "إقليم" (province) or "عمالة" (prefecture), generated as a directorate line |
| School                 | اسم المؤسسة                                                   | Primary, middle or high school; typically placed under the emblem/below the hierarchy                   |

The user's terms map as follows: **region** → جهة and its أكاديمية جهوية; **iklim** → إقليم/عمالة and its مديرية إقليمية; **modiriya** → المديرية الإقليمية; **school name** → اسم المؤسسة.

### Naming and identity in 2026–2027

- The current ministry name is **وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل** (Arabic) and the new logo package is `Logo Ministère Education Nationale v19Oct2026`, produced by the Division de la Communication – Charte Graphique ([Minhaj Jadid summary](https://www.minhaj-jadid.com/logo-ministere-education-nationale-17763.html), [e-tice](https://www.e-tice.com/logo-ministere-education-nationale-2026/)). Older pages still show "والتعليم الأولي والرياضة".
- The official artwork is a complete horizontal lockup: emblem in the centre, "المملكة المغربية / وزارة …" on the right in Arabic, and the Tifinagh equivalent on the left, separated by gold rules. It is **not** just an emblem; the new name and typography are part of the mark. French variants also exist.
- Published usage guidance says: when adding an academy, directorate or school, keep the ministry part — its name, design and visual elements — unchanged; do not recolour, stretch, crop or redraw it. This pushed the design to keep the official lockup untouched in all three modes (square, centered, wide) (see §3).
- Legal/positioning consequence: the tool must present itself as independent and not official, and should tell users to follow their school's/directorate's approved model.

### Tifinagh and multilingual headers

- Tifinagh is written left-to-right while Arabic is right-to-left; the reference utility places them on opposite sides of the central emblem. That mirrors the official horizontal lockup, while the square mode stacks the lines around the emblem vertically.
- Tifinagh needs a dedicated font (Noto Sans Tifinagh) and is not an automatic font fallback on all desktop systems. The web app must self-host it and force it to load before Canvas draws.
- Tifinagh toponyms are not standardised in one universally accessible source for all 82 directorates. Attempting to invent them would be worse than leaving them blank. The implementation therefore ships the country/ministry phrase and region names, prefills attested directorate names where available (the six Souss-Massa directorates), and makes every Tifinagh line editable with an explicit helper message.
- French/English official lockups exist; they are a natural later addition, not part of this MVP.

### Regional data

- 12 regions/academies and 82 directorates were compiled from 2025–2026 listings ([Dreamjob.ma academies directory](https://www.dreamjob.ma/alwadifa/sites-web-academies-regionales/), [Educa24 directorate list](https://www.educa24.ma/2025/08/blog-post_62.html), [Taalim Primaire library counts](https://www.taalimprimaire.com/2025/06/logo-men-academie-direction.html)).
- The 12-region structure comes from the 2015 regional reform; the list of academies and their headquarters was fixed by Decree 2.16.112 (2016), with a 2024 amendment to academy governance. Directorates are grouped under their academy: Tanger-Tétouan-Al Hoceïma 8, L'Oriental 8, Fès-Meknès 9, Rabat-Salé-Kénitra 7, Béni Mellal-Khénifra 5, Casablanca-Settat 16, Marrakech-Safi 8, Drâa-Tafilalet 5, Souss-Massa 6, Guelmim-Oued Noun 4, Laâyoune-Sakia El Hamra 4, Dakhla-Oued Ed-Dahab 2.
- Because spelling varies slightly between sources (e.g. فكيك/فجيج, أنكاد/أنجاد, شتوكة/اشتوكة), generated lines are editable and a "restore automatic text" button brings back the canonical wording.

## 3. Product decisions

| Decision                                                           | Why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arabic-first RTL UI                                                | The target users work in Arabic; French/Amazigh appear wherever the document language requires them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Vector-first brand system built from official SVGs                 | The public ministry site publishes vector lockups for Arabic, French and Amazigh. Splitting them into reusable fragments gives crisp output at any PNG size and avoids raster upscaling.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Compose bilingual and square lockups from official fragments       | The 2026 package has many language/shape combinations, but only single-language SVGs are publicly reachable from the site theme. Combining the official emblem and outlined country/ministry text with consistent scale and spacing yields a faithful vector system without redrawing lettering.                                                                                                                                                                                                                                                                                                                                                                                               |
| Offer 5 language sets × 3 modes × country on/off                   | Matches actual administrative needs: Arabic+Amazigh and Arabic+French are the common bilingual headers; single-language headers serve French-only or Amazigh-only documents; «مربّع», «في الوسط» and «عريض» cover compact, standard and edge-to-edge page layouts. All three stay on the official theme and differ only in lockup composition, spacing and font size.                                                                                                                                                                                                                                                                                                                           |     |
| Explicit «Kingdom of Morocco» toggle                               | Country lines are a distinct part of the lockup; hiding them should recompute spacing instead of leaving a gap.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Official-only identity with square/centered/wide modes             | The ministry lockup must stay intact, so the app no longer offers a classic layout, font picker or logo upload. The three modes live inside the «الهوية البصرية والنمط» section: square uses the vertical lockup, centered uses the compact horizontal lockup, and wide adds spacing on both sides of the central emblem so side text and regional lines reach the lockup edges.                                                                                                                                                                                                                                                                                                               |
| Integrate academy/directorate/school lines into the official block | The user's reference shows the academy and directorate lines sitting directly under the official lockup in matching bold black typography. The app renders those lines in Cairo + Noto Sans Tifinagh with matching colours, so the hierarchy reads as one logo block.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Three-level progressive settings                                   | The first screen must stay approachable for non-technical staff. **Level 1:** a switch enables/disables each section (academy line, directorate line, school name). **Level 2:** enabling a section reveals only its simple input (region select, directorate select, or school-name field); when the academy is hidden, the region select moves under the directorate switch so the directorate list stays usable. **Level 3:** a separate dashed «تعديل النص» button opens the actual Arabic/French/Tifinagh text editor only on demand, with a per-line restore action and a «نص مخصص» badge when collapsed. Editors close when their section is switched off and reset on «إعادة التعيين». |
| Client-side only, no backend                                       | Composition is deterministic. No uploads means no privacy/storage cost; Cloudflare serves static files at the edge.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Canvas 2D for layout + runtime-composed SVG for the lockup         | Canvas handles Arabic shaping, font loading, text fitting and raster export; SVG fragments supply the official artwork. The lockup image is cached per variant so unchanged parts are not rebuilt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Uniform artboard scaling with centring                             | Guarantees no clipping or distortion for custom dimensions and separate artboard heights for square vs horizontal modes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |     |
| Self-hosted fonts via Fontsource                                   | No third-party requests, predictable weights for Canvas, OFL compliance. The header always uses Cairo + Noto Sans Tifinagh; Reem Kufi and IBM Plex Sans Arabic serve the interface.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |     |
| Editable generated lines + visibility flags                        | Administrative naming varies locally; hiding lines lets a school reuse the same region/directorate selection for a shorter header.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| LocalStorage persistence                                           | Remembers region, mode, language, visibility and text without a login.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |     |
| Copy-to-clipboard as PNG                                           | Matches the reference tool's Word/email workflow; unsupported browsers are told to download instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

### Alternatives considered and rejected for the MVP

- **Server-side rendering (Workers + resvg/satori)** — adds latency, cold starts, font and image pipeline complexity, and forces school data through a server for no benefit.
- **DOM-to-image (html2canvas / html-to-image)** — can diverge from the live DOM on Arabic shaping, font loading, SVG handling and RTL layout; produces heavier bundles; transparent export is less deterministic.
- **PDF or SVG export first** — PNG/JPG covers Word, email, print and chat. SVG with complex text shaping is not a simple drop-in; PDF is mostly useful for direct printing and can come later.
- **Bundled third-party JS image libraries** — unnecessary for four rectangles, text blocks and two drawImage calls.
- **Native/desktop app** — installation friction; the reference already exists in that niche.

## 4. Implementation

### Stack

- **Build/toolchain:** Vite+ 1.11.1 (`vp`), which bundles Vite core, Vitest, Oxlint, Oxfmt and a task runner. React 19 + TypeScript 7. `pnpm-workspace.yaml` pins the catalog versions.
- **Hosting:** Cloudflare Workers Static Assets via `@cloudflare/vite-plugin` 2.2 and `cloudflare.config.ts`, deployed with `cf` 1.2 (`cf deploy --prebuilt --mode production`). SPA fallback is configured, though the app is a single page. No Worker script is needed.
- **Brand system:** `scripts/build_brand_fragments.py` splits the official `men.gov.ma` SVGs (`logo-ar.svg`, `logo-fr.svg`, `logo-amz.svg`) into scoped fragments: 189-path emblem, plus country and ministry outline blocks for each language. `src/brand/lockups.ts` composes 30 variants (3 shapes × 5 language sets × country on/off) into self-contained SVGs cached as Blob URLs. Single-language horizontal lockups follow the official files; bilingual, wide-spread and square lockups are compositions from the same official fragments (documented in `brand-src/README.md`).
- **Rendering:** Canvas 2D with three official modes: square 1700×640, centered 1700×520 and wide 1700×520.
  - All modes: vector lockup at the top; academy/directorate lines directly beneath in matching Cairo/Noto Sans Tifinagh typography (two aligned columns for bilingual sets, centred stack for single-language sets, up to two lines per regional text so French and Arabic remain balanced); gold diamond divider; green school name with optional secondary-language line. Hidden lines recompute spacing. Square mode uses the square lockup with roomier gaps and slightly larger type; centered keeps the compact horizontal lockup; wide uses a 1560-unit spread lockup with the side columns pinned to the edges and the emblem centred. «حجم الترويسة» combines the presets with a width slider whose height is derived automatically from the mode ratio (changing dimensions never alters font sizes); «حجم الشعار والنصوص» applies one content scale to the lockup and the added lines together, and if the combined block would exceed the board height, the whole composition scales down uniformly.
  - Fonts: always Cairo (closest Google-font match to the official lettering; weight 600/700 for regional lines) + Noto Sans Tifinagh. Reem Kufi (static) is used for interface headings only.
- **State:** one typed `HeaderState` with mode, language set, country flag, academy/directorate/school visibility, one content-scale value and six line fields (AR/FR/TIF). Sanitised on load; pure functions for region/directorate updates, mode/language switches, width-driven resizing (`resizeWidth`), geometry, presets and filenames.
- **Images:** no raster brand assets ship in the app and no logo upload exists. Official SVGs render from composed fragments; asset images are cached by variant key and stale images are rejected so a quick mode/language switch never paints an old lockup.
- **Tests:** 23 Vitest unit tests cover dataset counts, Arabic/French/Tifinagh line builders and elision, all 30 lockup variants (fragment/rule counts, square/centered/wide geometry, no external references), state sanitising, mode switching, width-driven auto-height resizing, boards, geometry and filenames. Playwright (Chromium) scripts exercised the full UI, every language/mode combination, the three-level progressive flow (switch → simple input → extra edit editor), downloads, clipboard, persistence, errors and reset on dev and production preview builds.

### Key pitfalls handled

- Canvas silently uses a fallback font if drawing starts before the face is ready → `ensureHeaderFonts` waits on `document.fonts.load` for the needed weights.
- RTL scroll containers report scroll offsets differently → the preview scroller is `direction: ltr` and programmatically centred so phones initially show the emblem and school name, not an arbitrary edge.
- Reem Kufi produced overlapping Arabic glyphs in Chromium Canvas even at regular weights → it was removed from the export font set; Reem Kufi remains safe for DOM-rendered UI headings.
- JPEG has no alpha → JPG always re-renders on white, even when transparent background is selected for PNG.
- Very long names/Tifinagh strings → binary-search text fitting with minimum sizes and wrapping budgets.
- The plugin 2.x no longer reads `wrangler.jsonc`; using it without `cloudflare.config.ts` fails at startup. The project uses the new config and `cf` CLI.
- Official SVG fragments kept absolute artboard coordinates; the extractor wraps each fragment with a translate to its ink bounding box so the composer can position it uniformly. Class names collided across the three source files, so every fragment gets its own CSS prefix.
- French academy names overrun a half-width column on a single line; bilingual regional blocks allow up to two lines instead of shrinking French to half the Arabic size. Single-language headers have a full-width 1540 px line and stay on one line.

### Out of scope (next candidates)

- English and Arabic+English header variants (the site theme exposes no English SVG yet; English text would need an official source or a carefully matched outline).
- Authentic direct SVG downloads of every v19Oct2026 package file: the official SharePoint folder requires sign-in, and the public mirror links hit Google Drive quota limits, so bilingual/square variants are composed from the reachable official vectors.
- Batch generation from a list of schools (CSV/Excel) for a directorate.
- Word/PDF templates, or a Word add-in, using the generated header.
- Hosted presets/templates and accounts (would require a backend and a privacy review).
- More verified Tifinagh directorate names; community-sourced and reviewed.
- Installable PWA/offline cache, and optional school stamp/signature upload.
- Custom accent colour or additional modes beyond square/centered/wide.

## 5. Sources consulted

1. e-tice — "الترويسة والشعار الجديد لوزارة التربية الوطنية 2026 PDF" (Oct–Nov 2026): new ministry name, v19Oct2026 package, logo usage guidance, language variants. https://www.e-tice.com/logo-ministere-education-nationale-2026/
2. Minhaj Jadid — "الشعار الرسمي الجديد لوزارة التربية الوطنية 2026" (Oct 2026): package name, SharePoint folder description, logo rules. https://www.minhaj-jadid.com/logo-ministere-education-nationale-17763.html
3. Taalim Primaire — logo library article (updated Nov 2026): 12 academies, 82 directorates, 192 logo files, dimensions, disclaimer that compiled headers are not official models. https://www.taalimprimaire.com/2025/06/logo-men-academie-direction.html
4. Taalim.net — "ترويسة وزارة التربية الوطنية … 2027" (Oct 2026): editable Word header practice. https://www.taalim.net/2026/10/2027.html
5. Dreamjob.ma — list and official sites of the 12 regional academies (Dec 2026), citing Decree 2.16.112. https://www.dreamjob.ma/alwadifa/sites-web-academies-regionales/
6. Educa24 — directorates grouped by academy (Aug 2025). https://www.educa24.ma/2025/08/blog-post_62.html
7. Bomaroc — text of Decree 2.16.112 listing academies, headquarters and territorial jurisdictions. https://bomaroc.com/ar/acte/decret/2-16-112
8. Official ministry portal — current theme vector logos: https://www.men.gov.ma/themes/custom/men/logo-ar.svg, https://www.men.gov.ma/themes/custom/men/logo-fr.svg, https://www.men.gov.ma/themes/custom/men/logo-amz.svg (retrieved 20 Dec 2026; checksums in `brand-src/README.md`). https://www.men.gov.ma/
   8b. Official logo download page (older Jan 2026 PNG files and usage terms) — https://www.men.gov.ma/fr/t%C3%A9l%C3%A9chargement-du-logo-hd-du-menps
9. Vite+ documentation — Creating a Project, Install, Vite+ on Workers. https://viteplus.dev/guide/create and https://developers.cloudflare.com/workers/vite-plugin/vite-plus/
10. Cloudflare — Cloudflare CLI docs ("Develop, build, and deploy"), Vite plugin 2.x configuration and static assets. https://developers.cloudflare.com/cf/projects/ and https://developers.cloudflare.com/workers/vite-plugin/
11. Fontsource — font packages and OFL licences for Cairo, Reem Kufi, Noto Sans Tifinagh, IBM Plex Sans Arabic. https://fontsource.org/
