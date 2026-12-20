import { describe, expect, it } from "vite-plus/test";
import {
  LOGO_LANGUAGE_IDS,
  LOGO_LANGUAGE_OPTIONS,
  OFFICIAL_SHAPES,
  getLanguageLabel,
  getLogoLanguage,
  languageIncludes,
  type LogoLanguage,
  type OfficialShape,
} from "./languages";
import {
  buildOfficialLockupSvg,
  getOfficialLockupDimensions,
  getOfficialLockupKey,
} from "./lockups";

function countFragmentPlacements(svg: string): number {
  return (svg.match(/scale\(/g) ?? []).length;
}

function countRules(svg: string): number {
  return (svg.match(/<rect x="/g) ?? []).length;
}

describe("logo language sets", () => {
  it("offers the five requested language compositions", () => {
    expect(LOGO_LANGUAGE_IDS).toEqual(["ar-am", "ar-fr", "ar", "fr", "am"]);
    expect(LOGO_LANGUAGE_OPTIONS).toHaveLength(5);
    expect(getLogoLanguage("ar-am").languages).toEqual(["ar", "am"]);
    expect(getLogoLanguage("ar-fr").languages).toEqual(["ar", "fr"]);
    expect(getLogoLanguage("ar").languages).toEqual(["ar"]);
    expect(getLogoLanguage("fr").languages).toEqual(["fr"]);
    expect(getLogoLanguage("am").languages).toEqual(["am"]);
    expect(getLanguageLabel("ar-am")).toBe("عربية + أمازيغية");
    expect(languageIncludes("ar-fr", "fr")).toBe(true);
    expect(languageIncludes("ar-fr", "am")).toBe(false);
    expect(getLogoLanguage("unknown" as LogoLanguage).id).toBe("ar-am");
  });
});

describe("official vector lockup composer", () => {
  it("builds every shape × language × country combination as a self-contained SVG", () => {
    const keys = new Set<string>();
    for (const shape of OFFICIAL_SHAPES) {
      for (const language of LOGO_LANGUAGE_IDS) {
        for (const showCountry of [true, false]) {
          const out = buildOfficialLockupSvg({ shape, language, showCountry });
          const key = getOfficialLockupKey({ shape, language, showCountry });
          keys.add(key);

          expect(out.svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
          expect(out.svg.endsWith("</svg>")).toBe(true);
          expect(out.svg).not.toContain("undefined");
          expect(out.svg).not.toContain("NaN");
          expect(out.svg).not.toContain("<image");
          expect(out.svg).not.toContain("xlink:href");
          expect(out.svg).not.toMatch(/href="https?:/);
          expect(out.svg).not.toContain("font-family");
          expect(out.svg).toContain(`viewBox="0 0 ${out.width} ${out.height}"`);
          expect(out.svg).toContain('width="' + out.width + '"');
          expect(out.svg).toContain('height="' + out.height + '"');
          expect(out.shape).toBe(shape);
          expect(out.language).toBe(language);
          expect(out.showCountry).toBe(showCountry);

          if (shape === "square") {
            expect(out.width).toBe(out.height);
            expect(out.width).toBeGreaterThan(400);
            expect(out.width).toBeLessThan(650);
          } else {
            expect(out.width).toBeGreaterThan(out.height * 2);
            expect(out.height).toBeGreaterThanOrEqual(210);
            expect(out.height).toBeLessThanOrEqual(220);
          }
        }
      }
    }
    expect(keys.size).toBe(30);
    expect(keys.has("official:v3:square:ar-fr:plain:e1.00")).toBe(true);
    expect(keys.has("official:v3:centered:ar-fr:country:e1.00")).toBe(true);
    expect(keys.has("official:v3:wide:ar-am:country:e1.00")).toBe(true);
  });

  it("uses the expected number of vector fragments and gold rules per layout", () => {
    const cases: Array<{
      shape: OfficialShape;
      language: LogoLanguage;
      showCountry: boolean;
      fragments: number;
      rules: number;
    }> = [
      // Wide bilingual: emblem + 2×(country + ministry) with two gold rules; ministry-only keeps three fragments.
      { shape: "wide", language: "ar-am", showCountry: true, fragments: 5, rules: 2 },
      { shape: "wide", language: "ar-am", showCountry: false, fragments: 3, rules: 0 },
      { shape: "wide", language: "ar-fr", showCountry: true, fragments: 5, rules: 2 },
      { shape: "wide", language: "ar-fr", showCountry: false, fragments: 3, rules: 0 },
      // Wide single-language: emblem + country + ministry with one gold rule; plain keeps emblem + ministry.
      { shape: "wide", language: "ar", showCountry: true, fragments: 3, rules: 1 },
      { shape: "wide", language: "fr", showCountry: true, fragments: 3, rules: 1 },
      { shape: "wide", language: "am", showCountry: true, fragments: 3, rules: 1 },
      { shape: "wide", language: "fr", showCountry: false, fragments: 2, rules: 0 },
      // Square: country lines stack above the emblem; a divider rule always separates emblem/ministries.
      { shape: "square", language: "ar-am", showCountry: true, fragments: 5, rules: 1 },
      { shape: "square", language: "ar-fr", showCountry: true, fragments: 5, rules: 1 },
      { shape: "square", language: "ar-am", showCountry: false, fragments: 3, rules: 1 },
      { shape: "square", language: "ar", showCountry: true, fragments: 3, rules: 1 },
      { shape: "square", language: "am", showCountry: true, fragments: 3, rules: 1 },
      { shape: "square", language: "fr", showCountry: false, fragments: 2, rules: 1 },
    ];

    for (const testCase of cases) {
      const out = buildOfficialLockupSvg(testCase);
      expect(countFragmentPlacements(out.svg), JSON.stringify(testCase)).toBe(testCase.fragments);
      expect(countRules(out.svg), JSON.stringify(testCase)).toBe(testCase.rules);
    }
  });

  it("reports lockup dimensions without rendering the SVG", () => {
    for (const shape of OFFICIAL_SHAPES) {
      for (const language of LOGO_LANGUAGE_IDS) {
        for (const showCountry of [true, false]) {
          const options = { shape, language, showCountry };
          const dimensions = getOfficialLockupDimensions(options);
          const svg = buildOfficialLockupSvg(options);
          expect(dimensions).toEqual({ width: svg.width, height: svg.height });
        }
      }
    }
  });

  it("scales only the coat of arms when emblemScale changes", () => {
    const base = buildOfficialLockupSvg({ shape: "wide", language: "ar-fr", showCountry: true });
    const bigger = buildOfficialLockupSvg({
      shape: "wide",
      language: "ar-fr",
      showCountry: true,
      emblemScale: 1.15,
    });
    const smaller = buildOfficialLockupSvg({
      shape: "wide",
      language: "ar-fr",
      showCountry: true,
      emblemScale: 0.85,
    });
    expect(bigger.height).toBeGreaterThan(base.height);
    expect(smaller.height).toBeLessThan(base.height);
    expect(bigger.width).toBe(base.width);
    expect(
      getOfficialLockupKey({
        shape: "wide",
        language: "ar-fr",
        showCountry: true,
        emblemScale: 1.1,
      }),
    ).toContain(":e1.10");
  });

  it("spreads wide lockups to the edges while centered keeps natural spacing", () => {
    const centered = buildOfficialLockupSvg({
      shape: "centered",
      language: "ar-am",
      showCountry: true,
    });
    const wide = buildOfficialLockupSvg({ shape: "wide", language: "ar-am", showCountry: true });
    expect(wide.width).toBe(1560);
    expect(wide.width).toBeGreaterThan(centered.width);
    expect(wide.height).toBe(centered.height);

    const centeredAr = buildOfficialLockupSvg({
      shape: "centered",
      language: "ar",
      showCountry: true,
    });
    const wideAr = buildOfficialLockupSvg({ shape: "wide", language: "ar", showCountry: true });
    expect(wideAr.width).toBeGreaterThan(centeredAr.width);
  });

  it("keeps the square variants near-square for bilingual sets and gives stable keys", () => {
    const bilingual = buildOfficialLockupSvg({
      shape: "square",
      language: "ar-am",
      showCountry: true,
    });
    const noCountry = buildOfficialLockupSvg({
      shape: "square",
      language: "ar-am",
      showCountry: false,
    });
    expect(noCountry.height).toBeLessThan(bilingual.height);
    expect(noCountry.width).toBe(noCountry.height);
    expect(getOfficialLockupKey({ shape: "square", language: "ar-am", showCountry: true })).toBe(
      "official:v3:square:ar-am:country:e1.00",
    );
    expect(getOfficialLockupKey({ shape: "centered", language: "fr", showCountry: false })).toBe(
      "official:v3:centered:fr:plain:e1.00",
    );
    expect(getOfficialLockupKey({ shape: "wide", language: "fr", showCountry: false })).toBe(
      "official:v3:wide:fr:plain:e1.00",
    );
  });

  it("includes the scoped vector CSS only once per fragment family", () => {
    const out = buildOfficialLockupSvg({ shape: "wide", language: "ar-am", showCountry: true });
    expect(out.svg).toContain(".emb-st0");
    expect(out.svg).not.toContain('class="st0"');
    expect(out.svg.match(/\.emb-st0\s*\{/g)).toHaveLength(1);
    expect(out.svg).toContain('<path class="emb-st6"');
    expect(out.svg).toContain("<style>");
  });
});
