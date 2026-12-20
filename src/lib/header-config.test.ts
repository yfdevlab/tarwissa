import { describe, expect, it } from "vite-plus/test";
import {
  DEFAULT_DIRECTORATE_ID,
  DEFAULT_REGION_ID,
  REGIONS,
  buildAcademyLineAr,
  buildAcademyLineTif,
  buildDirectorateLineAr,
  buildDirectorateLineTif,
  getDirectorate,
  getRegion,
  linesFor,
} from "../data/education";
import {
  LAYOUTS,
  PERSISTED_LOGO_LIMIT,
  buildExportFilename,
  computeGeometry,
  createDefaultState,
  getActivePreset,
  isLogoTooLargeToPersist,
  restoreAdministrativeLines,
  sanitizeState,
  selectDirectorate,
  selectRegion,
  switchLayout,
  toPersistedState,
} from "./header-config";

const TIFINAGH = /^[\u2d30-\u2d7f\s]+$/u;

describe("education dataset", () => {
  it("covers the 12 regional academies and 82 provincial directorates", () => {
    expect(REGIONS).toHaveLength(12);
    const total = REGIONS.reduce((sum, region) => sum + region.directorates.length, 0);
    expect(total).toBe(82);
  });

  it("uses unique ids and non-empty names", () => {
    const regionIds = REGIONS.map((region) => region.id);
    expect(new Set(regionIds).size).toBe(regionIds.length);
    for (const region of REGIONS) {
      expect(region.nameAr.length).toBeGreaterThan(1);
      expect(region.nameTif).toMatch(TIFINAGH);
      expect(new Set(region.directorates.map((item) => item.id)).size).toBe(
        region.directorates.length,
      );
      for (const directorate of region.directorates) {
        expect(directorate.nameAr.length).toBeGreaterThan(1);
        if (directorate.nameTif) expect(directorate.nameTif).toMatch(TIFINAGH);
      }
    }
  });

  it("includes the default selection and ordered Souss-Massa directorates", () => {
    const region = getRegion(DEFAULT_REGION_ID);
    expect(region.nameAr).toBe("سوس ماسة");
    expect(getDirectorate(region, DEFAULT_DIRECTORATE_ID).nameAr).toBe("أكادير إداوتنان");
    expect(region.directorates).toHaveLength(6);
    expect(region.directorates[0].id).toBe(DEFAULT_DIRECTORATE_ID);
  });

  it("builds the administrative hierarchy lines in Arabic and Tifinagh", () => {
    const region = getRegion("souss-massa");
    const directorate = getDirectorate(region, "agadir-ida-outanane");
    const lines = linesFor(region, directorate);

    expect(buildAcademyLineAr(region)).toBe("الأكاديمية الجهوية للتربية والتكوين لجهة سوس ماسة");
    expect(buildAcademyLineTif(region)).toBe(
      "ⵜⴰⵙⴷⴰⵡⵉⵜ ⵜⴰⵎⵏⴰⴹⵜ ⵏ ⵓⵙⴳⵎⵉ ⴷ ⵓⵙⵎⵓⵜⵜⴳ ⵏ ⵜⵎⵏⴰⴹⵜ ⵏ ⵙⵓⵙ ⵎⴰⵙⵙⴰ",
    );
    expect(lines.academyTif).toMatch(TIFINAGH);
    expect(buildDirectorateLineAr(directorate)).toBe("المديرية الإقليمية بأكادير إداوتنان");
    expect(buildDirectorateLineTif(directorate)).toBe("ⵜⴰⵎⵏⴰⴹⵜ ⵜⴰⵙⴳⴰⵡⴰⵏⵜ ⵏ ⴰⴳⴰⴷⵉⵔ ⵉⴷⴰⵡⵜⴰⵏⴰⵏ");
  });

  it("joins the Arabic preposition without breaking the definite article", () => {
    expect(buildDirectorateLineAr({ id: "casablanca-anfa", nameAr: "الدار البيضاء-أنفا" })).toBe(
      "المديرية الإقليمية بالدار البيضاء-أنفا",
    );
    expect(buildDirectorateLineAr({ id: "berrechid", nameAr: "برشيد" })).toBe(
      "المديرية الإقليمية ببرشيد",
    );
    expect(buildDirectorateLineTif({ id: "unknown", nameAr: "غير معروف" })).toBe("");
  });
});

describe("header state", () => {
  it("has sensible defaults", () => {
    const state = createDefaultState();
    expect(state.layout).toBe("official");
    expect(state.width).toBe(1700);
    expect(state.height).toBe(440);
    expect(state.transparent).toBe(false);
    expect(state.fontKey).toBe("naskh");
    expect(state.logoMode).toBe("official");
    expect(state.school).toBe("ثانوية علال الفاسي التأهيلية");
    expect(getActivePreset(state)?.id).toBe("standard");
  });

  it("refreshes related fields when the region or directorate changes", () => {
    const initial = createDefaultState();
    const changedRegion = selectRegion(initial, "casablanca-settat");
    expect(changedRegion.regionId).toBe("casablanca-settat");
    expect(changedRegion.directorateId).toBe("casablanca-anfa");
    expect(changedRegion.academyAr).toBe(
      "الأكاديمية الجهوية للتربية والتكوين لجهة الدار البيضاء-سطات",
    );
    expect(changedRegion.directorateAr).toBe("المديرية الإقليمية بالدار البيضاء-أنفا");
    expect(changedRegion.directorateTif).toBe("");
    expect(changedRegion.school).toBe(initial.school);

    const changedDirectorate = selectDirectorate(changedRegion, "berrechid");
    expect(changedDirectorate.directorateAr).toBe("المديرية الإقليمية ببرشيد");
    expect(changedDirectorate.academyAr).toBe(changedRegion.academyAr);
  });

  it("restores manually edited administrative lines", () => {
    const initial = createDefaultState();
    const edited = { ...initial, academyAr: "نص مخصص", directorateTif: "ⵙⵙ" };
    const restored = restoreAdministrativeLines(edited);
    expect(restored.academyAr).toBe(initial.academyAr);
    expect(restored.directorateTif).toBe(initial.directorateTif);
  });

  it("switches layout defaults without losing the school or uploaded logo", () => {
    const initial = {
      ...createDefaultState(),
      school: "مدرسة الاختبار",
      logoMode: "custom" as const,
      customLogo: "data:image/png;base64,AAAA",
    };
    const classic = switchLayout(initial, "classic");
    expect(classic.layout).toBe("classic");
    expect(classic.width).toBe(LAYOUTS.classic.baseWidth);
    expect(classic.height).toBe(LAYOUTS.classic.baseHeight);
    expect(classic.school).toBe("مدرسة الاختبار");
    expect(classic.customLogo).toBe(initial.customLogo);
    expect(switchLayout(classic, "classic")).toBe(classic);
  });

  it("sanitizes hostile or outdated localStorage payloads", () => {
    const clean = sanitizeState({
      layout: "weird",
      regionId: "not-a-region",
      directorateId: "nope",
      logoMode: "custom",
      customLogo: "javascript:alert(1)",
      width: 99999,
      height: -4,
      fontKey: "comic-sans",
      textScale: 50,
      logoScale: "big",
      showSchool: "yes",
    });
    expect(clean.layout).toBe("official");
    expect(clean.regionId).toBe(DEFAULT_REGION_ID);
    expect(clean.directorateId).toBe(DEFAULT_DIRECTORATE_ID);
    expect(clean.logoMode).toBe("official");
    expect(clean.customLogo).toBeNull();
    expect(clean.width).toBe(3200);
    expect(clean.height).toBe(180);
    expect(clean.fontKey).toBe("naskh");
    expect(clean.textScale).toBe(1.2);
    expect(clean.logoScale).toBe(1);
    expect(clean.showSchool).toBe(true);
  });

  it("keeps a valid custom logo and drops a custom mode without an image", () => {
    const custom = sanitizeState({
      logoMode: "custom",
      customLogo: "data:image/png;base64,AAAA",
      customLogoName: "logo.png",
      logoScale: 1.2,
      textScale: 1.1,
    });
    expect(custom.logoMode).toBe("custom");
    expect(custom.customLogo).toBe("data:image/png;base64,AAAA");
    expect(custom.logoScale).toBe(1.2);
    expect(sanitizeState({ logoMode: "custom", customLogo: null }).logoMode).toBe("official");
    expect(sanitizeState(null)).toEqual(createDefaultState());
  });

  it("drops oversized custom logos from persisted state only", () => {
    const huge = "data:image/png;base64," + "A".repeat(PERSISTED_LOGO_LIMIT + 1);
    const state = {
      ...createDefaultState(),
      logoMode: "custom" as const,
      customLogo: huge,
      customLogoName: "huge.png",
    };
    expect(isLogoTooLargeToPersist(huge)).toBe(true);
    const persisted = toPersistedState(state);
    expect(persisted.customLogo).toBeNull();
    expect(persisted.customLogoName).toBe("");
    expect(persisted.logoMode).toBe("official");

    const small = { ...state, customLogo: "data:image/png;base64,AAAA" };
    expect(isLogoTooLargeToPersist(small.customLogo)).toBe(false);
    expect(toPersistedState(small)).toBe(small);
  });
});

describe("canvas geometry and export names", () => {
  it("maps presets to exact artboard scale", () => {
    expect(computeGeometry(1700, 440, "official")).toEqual({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      baseWidth: 1700,
      baseHeight: 440,
    });
    expect(computeGeometry(1700, 300, "classic")).toEqual({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      baseWidth: 1700,
      baseHeight: 300,
    });
  });

  it("centres the artboard when the requested aspect ratio differs", () => {
    expect(computeGeometry(2000, 440, "official")).toEqual({
      scale: 1,
      offsetX: 150,
      offsetY: 0,
      baseWidth: 1700,
      baseHeight: 440,
    });

    const tall = computeGeometry(1020, 600, "official");
    expect(tall.scale).toBeCloseTo(0.6);
    expect(tall.offsetX).toBe(0);
    expect(tall.offsetY).toBeCloseTo(168);
    expect(1700 * tall.scale).toBeLessThanOrEqual(1020 + 1e-9);
    expect(440 * tall.scale).toBeLessThanOrEqual(600 + 1e-9);

    const print = computeGeometry(2480, 642, "official");
    expect(print.offsetX).toBeGreaterThanOrEqual(0);
    expect(print.offsetY).toBeGreaterThanOrEqual(0);
    expect(1700 * print.scale).toBeLessThanOrEqual(2480 + 1e-9);
    expect(440 * print.scale).toBeLessThanOrEqual(642 + 1e-9);
  });

  it("builds safe, descriptive export filenames", () => {
    const state = {
      ...createDefaultState(),
      school: 'ثانوية "الأمل" / الفرعية',
      width: 2480,
      height: 642,
    };
    const name = buildExportFilename(state, getRegion("souss-massa"), "png");
    expect(name).toBe("ترويسة-ثانوية-الأمل-الفرعية-2480x642.png");
    expect(name).not.toMatch(/[\\/:*?"<>|]/);

    const fallback = buildExportFilename(
      { ...state, school: "   " },
      getRegion("souss-massa"),
      "jpg",
    );
    expect(fallback).toBe("ترويسة-جهة-سوس-ماسة-2480x642.jpg");
  });
});
