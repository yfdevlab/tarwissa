# Research: administrative header generator for Moroccan schools

Date: 20 December 2026
Product working name: **ترويسة / Tarwissa**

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
3. Type the school name and optionally upload its logo.
4. See a faithful live preview, then download a crisp PNG (or JPG), white or transparent, at print or web size.
5. Nothing is uploaded to a server; the logo and school data never leave the device.

## 2. Domain findings

### Administrative hierarchy

| Level                  | Arabic term in the header                                     | Notes                                                                                                   |
| ---------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| State                  | المملكة المغربية                                              | Top line in the classic layout; embedded in the official lockup                                         |
| Ministry               | وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل | Official name carried by the 2026 identity package                                                      |
| Region / academy       | الأكاديمية الجهوية للتربية والتكوين لجهة …                     | 12 regional academies (AREF), one per region                                                            |
| Province / directorate | المديرية الإقليمية بـ …                                        | 82 provincial directorates; "إقليم" (province) or "عمالة" (prefecture), generated as a directorate line |
| School                 | اسم المؤسسة                                                   | Primary, middle or high school; typically placed under the emblem/below the hierarchy                   |

The user's terms map as follows: **region** → جهة and its أكاديمية جهوية; **iklim** → إقليم/عمالة and its مديرية إقليمية; **modiriya** → المديرية الإقليمية; **school name** → اسم المؤسسة.

### Naming and identity in 2026–2027

- The current ministry name is **وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل** (Arabic) and the new logo package is `Logo Ministère Education Nationale v19Oct2026`, produced by the Division de la Communication – Charte Graphique ([Minhaj Jadid summary](https://www.minhaj-jadid.com/logo-ministere-education-nationale-17763.html), [e-tice](https://www.e-tice.com/logo-ministere-education-nationale-2026/)). Older pages still show "والتعليم الأولي والرياضة".
- The official artwork is a complete horizontal lockup: emblem in the centre, "المملكة المغربية / وزارة …" on the right in Arabic, and the Tifinagh equivalent on the left, separated by gold rules. It is **not** just an emblem; the new name and typography are part of the mark. French and English variants also exist.
- Published usage guidance says: when adding an academy, directorate or school, keep the ministry part — its name, design and visual elements — unchanged; do not recolour, stretch, crop or redraw it. This pushed the design towards two explicit layouts (see §3).
- Legal/positioning consequence: the tool must present itself as independent and not official, and should tell users to follow their school's/directorate's approved model.

### Tifinagh and multilingual headers

- Tifinagh is written left-to-right while Arabic is right-to-left; the reference utility places them on opposite sides of the central emblem. That mirrors the official lockup and is preserved in the classic layout.
- Tifinagh needs a dedicated font (Noto Sans Tifinagh) and is not an automatic font fallback on all desktop systems. The web app must self-host it and force it to load before Canvas draws.
- Tifinagh toponyms are not standardised in one universally accessible source for all 82 directorates. Attempting to invent them would be worse than leaving them blank. The implementation therefore ships the country/ministry phrase and region names, prefills attested directorate names where available (the six Souss-Massa directorates), and makes every Tifinagh line editable with an explicit helper message.
- French/English official lockups exist; they are a natural later addition, not part of this MVP.

### Regional data

- 12 regions/academies and 82 directorates were compiled from 2025–2026 listings ([Dreamjob.ma academies directory](https://www.dreamjob.ma/alwadifa/sites-web-academies-regionales/), [Educa24 directorate list](https://www.educa24.ma/2025/08/blog-post_62.html), [Taalim Primaire library counts](https://www.taalimprimaire.com/2025/06/logo-men-academie-direction.html)).
- The 12-region structure comes from the 2015 regional reform; the list of academies and their headquarters was fixed by Decree 2.16.112 (2016), with a 2024 amendment to academy governance. Directorates are grouped under their academy: Tanger-Tétouan-Al Hoceïma 8, L'Oriental 8, Fès-Meknès 9, Rabat-Salé-Kénitra 7, Béni Mellal-Khénifra 5, Casablanca-Settat 16, Marrakech-Safi 8, Drâa-Tafilalet 5, Souss-Massa 6, Guelmim-Oued Noun 4, Laâyoune-Sakia El Hamra 4, Dakhla-Oued Ed-Dahab 2.
- Because spelling varies slightly between sources (e.g. فكيك/فجيج, أنكاد/أنجاد, شتوكة/اشتوكة), generated lines are editable and a "restore automatic text" button brings back the canonical wording.

## 3. Product decisions

| Decision                                                                                 | Why                                                                                                                                                                                                                                    |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arabic-first RTL UI                                                                      | The target users work in Arabic; French/English can be layered on later without changing the generator.                                                                                                                                |
| Include both "رسمي 2026" and "كلاسيكي" layouts                                            | Official lockup should stay untouched (brand compliance), but users arriving from the reference tool expect the emblem + flanking Arabic/Tifinagh + school arrangement. The official layout is the default; classic is one click away. |
| Use official lockup as the default logo in official mode; derived emblem in classic mode | Keeps the ministry identity intact where it matters, while reproducing the familiar centred-emblem composition. Custom upload replaces whichever logo the selected layout uses.                                                        |
| Client-side only, no backend                                                             | The whole job is deterministic text/image composition. No uploads means no privacy, storage or operating cost; Cloudflare simply serves static files at the edge.                                                                      |
| Canvas 2D instead of a screenshot of the DOM                                             | Exact output pixels, no foreignObject/CORS issues, straightforward transparent/opaque export, predictable Arabic shaping via the browser's text engine, no heavy dependencies.                                                         |
| Uniform artboard scaling with centring                                                   | Guarantees no clipping or distortion for arbitrary custom dimensions and presets; presets keep the native aspect ratios for full-bleed layouts.                                                                                        |
| Self-hosted fonts via Fontsource                                                         | Offline-capable after load, no Google Fonts request, exact weight control for Canvas, easy licence compliance.                                                                                                                         |
| Editable generated lines                                                                 | Administrative naming is not perfectly uniform; school staff often need a local variant ("المديرية الإقليمية لوزارة …" vs "المديرية الإقليمية بـ …").                                                                                    |
| LocalStorage with custom-logo guard                                                      | Remembers the selected region, school, style and settings between visits without a login. Oversized logos are used for the session only to avoid quota crashes, with a visible warning.                                                |
| Copy-to-clipboard as PNG                                                                 | Matches the reference tool's workflow for pasting directly into Word or an email. Unsupported browsers get a clear instruction to use download instead.                                                                                |

### Alternatives considered and rejected for the MVP

- **Server-side rendering (Workers + resvg/satori)** — adds latency, cold starts, font and image pipeline complexity, and forces school logos/data through a server for no benefit.
- **DOM-to-image (html2canvas / html-to-image)** — can diverge from the live DOM on Arabic shaping, font loading, SVG handling and RTL layout; produces heavier bundles; transparent export is less deterministic.
- **PDF or SVG export first** — PNG/JPG covers Word, email, print and chat. SVG with embedded raster logos and complex text shaping is not a simple drop-in; PDF is mostly useful for direct printing and can come later.
- **Bundled third-party JS image libraries** — unnecessary for four rectangles, text blocks and two drawImage calls.
- **Native/desktop app** — installation friction; the reference already exists in that niche.

## 4. Implementation

### Stack

- **Build/toolchain:** Vite+ 1.11.1 (`vp`), which bundles Vite core, Vitest, Oxlint, Oxfmt and a task runner. React 19 + TypeScript 7. `pnpm-workspace.yaml` pins the catalog versions.
- **Hosting:** Cloudflare Workers Static Assets via `@cloudflare/vite-plugin` 2.2 and `cloudflare.config.ts`, deployed with `cf` 1.2 (`cf deploy --prebuilt --mode production`). SPA fallback is configured, though the app is a single page. No Worker script is needed.
- **Rendering:** Canvas 2D, 1700 px artboards: official 1700×440, classic 1700×300.
  - Official: full lockup at the top, Arabic academy/directorate right, Tifinagh left (or centred Arabic if Tifinagh is empty), gold divider with diamond and the school name in green.
  - Classic: emblem in the centre, four-block bilingual columns (Kingdom, ministry, academy, directorate) each side, school name centred underneath; gold rules under both "Kingdom" lines.
  - Fonts: Noto Naskh Arabic (default), Noto Kufi Arabic, Cairo and Amiri for header text; Noto Sans Tifinagh for Tifinagh. Amiri gets a slight optical scale-up because of its smaller x-height. Reem Kufi (static) is used for the interface headings and brand.
- **State:** one typed `HeaderState`, sanitised on load and coercion-proofed against stale/corrupt localStorage. Pure functions for region/directorate updates, layout switch, geometry and export filenames (unit tested).
- **Images:** the official lockup/emblem WebPs are imported through Vite and drawn same-origin, so the canvas is never tainted by the bundled assets. Uploaded logos are read as data URLs and decoded before acceptance.
- **Tests:** Vitest unit tests for dataset counts, Arabic/Tifinagh line builders, state sanitising, persistence thresholds, geometry and filenames. A Playwright (Chromium) script exercised the full UI, downloads, clipboard, persistence and error states against both dev and production preview builds.

### Key pitfalls handled

- Canvas silently uses a fallback font if drawing starts before the face is ready → `ensureHeaderFonts` waits on `document.fonts.load` for the needed weights.
- RTL scroll containers report scroll offsets differently → the preview scroller is `direction: ltr` and programmatically centred so phones initially show the emblem and school name, not an arbitrary edge.
- Reem Kufi produced overlapping Arabic glyphs in Chromium Canvas even at regular weights → it was removed from the export font set and replaced with Amiri, which shapes correctly; Reem Kufi remains safe for DOM-rendered UI headings.
- JPEG has no alpha → JPG always re-renders on white, even when transparent background is selected for PNG.
- Very long names/Tifinagh strings → binary-search text fitting with minimum sizes, wrapping budgets, and a final scale-down pass for the classic columns.
- The plugin 2.x no longer reads `wrangler.jsonc`; using it without `cloudflare.config.ts` fails at startup. The project uses the new config and `cf` CLI.

### Out of scope (next candidates)

- French and English header variants using the official multilingual lockups.
- Batch generation from a list of schools (CSV/Excel) for a directorate.
- Word/PDF templates, or a Word add-in, using the generated header.
- Hosted presets/templates and accounts (would require a backend and a privacy review).
- More verified Tifinagh directorate names; community-sourced and reviewed.
- Installable PWA/offline cache, and optional school stamp/signature upload.
- Custom accent colour or additional layouts.

## 5. Sources consulted

1. e-tice — "الترويسة والشعار الجديد لوزارة التربية الوطنية 2026 PDF" (Oct–Nov 2026): new ministry name, v19Oct2026 package, logo usage guidance, language variants. https://www.e-tice.com/logo-ministere-education-nationale-2026/
2. Minhaj Jadid — "الشعار الرسمي الجديد لوزارة التربية الوطنية 2026" (Oct 2026): package name, SharePoint folder description, logo rules. https://www.minhaj-jadid.com/logo-ministere-education-nationale-17763.html
3. Taalim Primaire — logo library article (updated Nov 2026): 12 academies, 82 directorates, 192 logo files, dimensions, disclaimer that compiled headers are not official models. https://www.taalimprimaire.com/2025/06/logo-men-academie-direction.html
4. Taalim.net — "ترويسة وزارة التربية الوطنية … 2027" (Oct 2026): editable Word header practice. https://www.taalim.net/2026/10/2027.html
5. Dreamjob.ma — list and official sites of the 12 regional academies (Dec 2026), citing Decree 2.16.112. https://www.dreamjob.ma/alwadifa/sites-web-academies-regionales/
6. Educa24 — directorates grouped by academy (Aug 2025). https://www.educa24.ma/2025/08/blog-post_62.html
7. Bomaroc — text of Decree 2.16.112 listing academies, headquarters and territorial jurisdictions. https://bomaroc.com/ar/acte/decret/2-16-112
8. Official ministry portal. https://www.men.gov.ma/
9. Vite+ documentation — Creating a Project, Install, Vite+ on Workers. https://viteplus.dev/guide/create and https://developers.cloudflare.com/workers/vite-plugin/vite-plus/
10. Cloudflare — Cloudflare CLI docs ("Develop, build, and deploy"), Vite plugin 2.x configuration and static assets. https://developers.cloudflare.com/cf/projects/ and https://developers.cloudflare.com/workers/vite-plugin/
11. Fontsource — font packages and OFL licences for Noto Naskh Arabic, Noto Kufi Arabic, Cairo, Amiri, Reem Kufi, Noto Sans Tifinagh, IBM Plex Sans Arabic. https://fontsource.org/
