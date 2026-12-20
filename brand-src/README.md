# Brand sources

This folder keeps the upstream vector files used to build the brand system. They are **not imported by the app bundles directly**; the runtime consumes `src/brand/fragments.json`, which is generated from them.

## Official files

All three files were downloaded on 20 December 2026 from the public theme of the official ministry portal (`men.gov.ma`):

| Local file                  | Upstream URL                                          | SHA-256                                                            |
| --------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------ |
| `official/men-logo-ar.svg`  | https://www.men.gov.ma/themes/custom/men/logo-ar.svg  | `97c796909f7cad108ac73f9a96c93474de07d918def7a1a5f537a3696fb02d06` |
| `official/men-logo-fr.svg`  | https://www.men.gov.ma/themes/custom/men/logo-fr.svg  | `7f747c87eeedac7792e0adb97213feababb68503ec9bbd1da1c417e0eeba4f7c` |
| `official/men-logo-amz.svg` | https://www.men.gov.ma/themes/custom/men/logo-amz.svg | `1e72314a1991ef4648271ae6aa6e999d6d2c851da836133b8f03e280fafa2e77` |

They correspond to the ministry's **2026 identity** (`Logo Ministère Education Nationale v19Oct2026`, Arabic + Amazigh + French versions). The website theme exports them from Adobe Illustrator; each file is a `566.93 × 170.08` artboard containing the coat of arms as vector paths plus the outlined country and ministry lines of one language.

> These marks remain the property of the Ministry of National Education, Preschool, Vocational Training and Qualification. They are included for the intended administrative-document use case and must not be recoloured, distorted or presented as an official product of the ministry. This project is independent.

## Fragment extraction

```bash
python3 -m pip install --user --break-system-packages lxml svgpathtools   # one-off tooling
python3 scripts/build_brand_fragments.py
```

The script (`scripts/build_brand_fragments.py`):

1. Reads the three official SVGs.
2. Splits out reusable, normalized vector fragments: `emblem` (189 paths), `countryAr`, `ministryAr`, `countryFr`, `ministryFr`, `countryAm`, `ministryAm`.
3. Scopes every CSS class selector with a fragment prefix (`emb-`, `car-`, `mar-`, …) and moves the ink bounding box to `(0, 0)`.
4. Writes `src/brand/fragments.json` (about 380 KB). Gold-rule colours/dimensions are stored alongside.

The generated file is committed so the app does not need Python at build time.

## What is official vs. composed

- **Single-language wide lockups** (`ar`, `fr`, `am` with the country line on) follow the official site artwork: emblem on the right for Arabic and on the left for French/Amazigh.
- **Bilingual centered lockups** (`ar-am`, `ar-fr`) are composed from the same official fragments: primary language right, emblem centre, secondary language left, with the country line toggle recomputing the layout.
- **Wide spread lockups** use the same bilingual composition on a fixed 1560-unit width, with the two language columns pinned to the left/right edges and the emblem centred; single-language versions widen the gap between emblem and text column.
- **Square lockups** are composed as a vertical variant: country lines at the top, emblem, then the primary ministry text, a gold rule and the secondary ministry text. This mirrors the official Arabic/Amazigh square package layout, generalised to all five language sets.
- **Academy, directorate and school lines** are added at render time on the Canvas in matching typography (Cairo + Noto Sans Tifinagh); they are not part of the official artwork.

The compositions are original layout work built from official vector pieces; they are not byte-for-byte copies of package files that were not publicly downloadable.
