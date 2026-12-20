import { describe, expect, it } from "vite-plus/test";
import {
  DEFAULT_DIRECTORATE_ID,
  DEFAULT_REGION_ID,
  REGIONS,
  buildAcademyLineAr,
  buildAcademyLineFr,
  buildAcademyLineTif,
  buildDirectorateLineAr,
  buildDirectorateLineFr,
  buildDirectorateLineTif,
  getDirectorate,
  getRegion,
  linesFor,
} from "../data/education";
import {
  BOARDS,
  DIMENSION_LIMITS,
  PERSISTED_LOGO_LIMIT,
  boardKeyFor,
  buildExportFilename,
  computeGeometry,
  createDefaultState,
  getActivePreset,
  getBoard,
  isLogoTooLargeToPersist,
  restoreAdministrativeLines,
  sanitizeState,
  selectDirectorate,
  selectRegion,
  switchLayout,
  switchLogoLanguage,
  switchOfficialShape,
  toPersistedState,
} from "./header-config";

const TIFINAGH = /^[\u2d30-\u2d7f\s]+$/u;

describe("education dataset", () => {
  it("covers the 12 regional academies and 82 provincial directorates", () => {
    expect(REGIONS).toHaveLength(12);
    const total = REGIONS.reduce((sum, region) => sum + region.directorates.length, 0);
    expect(total).toBe(82);
  });

  it("uses unique ids and non-empty Arabic, French and Tifinagh names", () => {
    const regionIds = REGIONS.map((region) => region.id);
    expect(new Set(regionIds).size).toBe(regionIds.length);
    for (const region of REGIONS) {
      expect(region.nameAr.length).toBeGreaterThan(1);
      expect(region.nameFr.length).toBeGreaterThan(1);
      expect(region.nameTif).toMatch(TIFINAGH);
      expect(new Set(region.directorates.map((item) => item.id)).size).toBe(
        region.directorates.length,
      );
      for (const directorate of region.directorates) {
        expect(directorate.nameAr.length).toBeGreaterThan(1);
        expect(directorate.nameFr.length).toBeGreaterThan(1);
        if (directorate.nameTif) expect(directorate.nameTif).toMatch(TIFINAGH);
      }
    }
  });

  it("includes the default selection and ordered Souss-Massa directorates", () => {
    const region = getRegion(DEFAULT_REGION_ID);
    expect(region.nameAr).toBe("سوس ماسة");
    expect(region.nameFr).toBe("Souss-Massa");
    expect(getDirectorate(region, DEFAULT_DIRECTORATE_ID).nameAr).toBe("أكادير إداوتنان");
    expect(region.directorates).toHaveLength(6);
    expect(region.directorates[0].id).toBe(DEFAULT_DIRECTORATE_ID);
  });

  it("builds the administrative hierarchy lines in Arabic, French and Tifinagh", () => {
    const region = getRegion("souss-massa");
    const directorate = getDirectorate(region, "agadir-ida-outanane");
    const lines = linesFor(region, directorate);

    expect(buildAcademyLineAr(region)).toBe("الأكاديمية الجهوية للتربية والتكوين لجهة سوس ماسة");
    expect(buildAcademyLineFr(region)).toBe(
      "Académie Régionale d’Éducation et de Formation de la Région de Souss-Massa",
    );
    expect(buildAcademyLineTif(region)).toBe(
      "ⵜⴰⵙⴷⴰⵡⵉⵜ ⵜⴰⵎⵏⴰⴹⵜ ⵏ ⵓⵙⴳⵎⵉ ⴷ ⵓⵙⵎⵓⵜⵜⴳ ⵏ ⵜⵎⵏⴰⴹⵜ ⵏ ⵙⵓⵙ ⵎⴰⵙⵙⴰ",
    );
    expect(lines.academyTif).toMatch(TIFINAGH);
    expect(buildDirectorateLineAr(directorate)).toBe("المديرية الإقليمية بأكادير إداوتنان");
    expect(buildDirectorateLineFr(directorate)).toBe("Direction Provinciale d’Agadir Ida-Outanane");
    expect(buildDirectorateLineTif(directorate)).toBe("ⵜⴰⵎⵏⴰⴹⵜ ⵜⴰⵙⴳⴰⵡⴰⵏⵜ ⵏ ⴰⴳⴰⴷⵉⵔ ⵉⴷⴰⵡⵜⴰⵏⴰⵏ");
  });

  it("applies French elision and Arabic preposition rules", () => {
    expect(
      buildDirectorateLineAr({
        id: "casablanca-anfa",
        nameAr: "الدار البيضاء-أنفا",
        nameFr: "Casablanca-Anfa",
      }),
    ).toBe("المديرية الإقليمية بالدار البيضاء-أنفا");
    expect(buildDirectorateLineAr({ id: "berrechid", nameAr: "برشيد", nameFr: "Berrechid" })).toBe(
      "المديرية الإقليمية ببرشيد",
    );
    expect(
      buildDirectorateLineFr({
        id: "casablanca-anfa",
        nameAr: "الدار البيضاء-أنفا",
        nameFr: "Casablanca-Anfa",
      }),
    ).toBe("Direction Provinciale de Casablanca-Anfa");
    expect(
      buildDirectorateLineFr({ id: "el-jadida", nameAr: "الجديدة", nameFr: "El Jadida" }),
    ).toBe("Direction Provinciale d’El Jadida");
    expect(buildDirectorateLineFr({ id: "fes", nameAr: "فاس", nameFr: "Fès" })).toBe(
      "Direction Provinciale de Fès",
    );
    expect(buildDirectorateLineTif({ id: "unknown", nameAr: "غير معروف", nameFr: "Inconnu" })).toBe(
      "",
    );

    const oriental = getRegion("oriental");
    expect(buildAcademyLineFr(oriental)).toBe(
      "Académie Régionale d’Éducation et de Formation de la Région de l’Oriental",
    );
  });
});

describe("header state", () => {
  it("has sensible brand defaults", () => {
    const state = createDefaultState();
    expect(state.layout).toBe("official");
    expect(state.officialShape).toBe("wide");
    expect(state.logoLanguage).toBe("ar-am");
    expect(state.showCountry).toBe(true);
    expect(state.showAcademy).toBe(true);
    expect(state.showDirectorate).toBe(true);
    expect(state.width).toBe(1700);
    expect(state.height).toBe(520);
    expect(state.transparent).toBe(false);
    expect(state.fontKey).toBe("naskh");
    expect(state.logoMode).toBe("official");
    expect(state.school).toBe("ثانوية علال الفاسي التأهيلية");
    expect(state.schoolFr).toBe("");
    expect(state.schoolTif).toBe("");
    expect(getActivePreset(state)?.id).toBe("standard");
  });

  it("exposes three artboards with consistent presets", () => {
    expect(BOARDS["official-wide"].baseHeight).toBe(520);
    expect(BOARDS["official-square"].baseHeight).toBe(640);
    expect(BOARDS.classic.baseHeight).toBe(300);
    for (const board of Object.values(BOARDS)) {
      const [standard, print, web] = board.presets;
      expect(standard.width).toBe(board.baseWidth);
      expect(standard.height).toBe(board.baseHeight);
      expect(print.width).toBe(2480);
      expect(print.height).toBe(Math.round((2480 * board.baseHeight) / board.baseWidth));
      expect(web.width).toBe(1200);
      expect(web.height).toBe(Math.round((1200 * board.baseHeight) / board.baseWidth));
    }
    expect(boardKeyFor("official", "wide")).toBe("official-wide");
    expect(boardKeyFor("official", "square")).toBe("official-square");
    expect(boardKeyFor("classic", "square")).toBe("classic");
  });

  it("refreshes related fields in every language when the region or directorate changes", () => {
    const initial = createDefaultState();
    const changedRegion = selectRegion(initial, "casablanca-settat");
    expect(changedRegion.regionId).toBe("casablanca-settat");
    expect(changedRegion.directorateId).toBe("casablanca-anfa");
    expect(changedRegion.academyAr).toBe(
      "الأكاديمية الجهوية للتربية والتكوين لجهة الدار البيضاء-سطات",
    );
    expect(changedRegion.directorateAr).toBe("المديرية الإقليمية بالدار البيضاء-أنفا");
    expect(changedRegion.academyFr).toBe(
      "Académie Régionale d’Éducation et de Formation de la Région de Casablanca-Settat",
    );
    expect(changedRegion.directorateFr).toBe("Direction Provinciale de Casablanca-Anfa");
    expect(changedRegion.directorateTif).toBe("");
    expect(changedRegion.school).toBe(initial.school);

    const changedDirectorate = selectDirectorate(changedRegion, "berrechid");
    expect(changedDirectorate.directorateAr).toBe("المديرية الإقليمية ببرشيد");
    expect(changedDirectorate.directorateFr).toBe("Direction Provinciale de Berrechid");
    expect(changedDirectorate.academyAr).toBe(changedRegion.academyAr);
    expect(changedDirectorate.academyFr).toBe(changedRegion.academyFr);
  });

  it("restores manually edited administrative lines in all languages", () => {
    const initial = createDefaultState();
    const edited = {
      ...initial,
      academyAr: "نص مخصص",
      academyFr: "Texte modifié",
      directorateFr: "Direction modifiée",
      directorateTif: "ⵙⵙ",
    };
    const restored = restoreAdministrativeLines(edited);
    expect(restored.academyAr).toBe(initial.academyAr);
    expect(restored.academyFr).toBe(initial.academyFr);
    expect(restored.directorateFr).toBe(initial.directorateFr);
    expect(restored.directorateTif).toBe(initial.directorateTif);
  });

  it("switches layout, official shape and language independently", () => {
    const initial = {
      ...createDefaultState(),
      school: "مدرسة الاختبار",
      logoMode: "custom" as const,
      customLogo: "data:image/png;base64,AAAA",
    };
    const square = switchOfficialShape(initial, "square");
    expect(square.officialShape).toBe("square");
    expect(square.width).toBe(1700);
    expect(square.height).toBe(640);
    expect(square.school).toBe("مدرسة الاختبار");
    expect(square.customLogo).toBe(initial.customLogo);
    expect(switchOfficialShape(square, "square")).toBe(square);

    const french = switchLogoLanguage(square, "ar-fr");
    expect(french.logoLanguage).toBe("ar-fr");
    expect(french.width).toBe(1700);
    expect(french.height).toBe(640);
    expect(switchLogoLanguage(french, "ar-fr")).toBe(french);

    const classic = switchLayout(french, "classic");
    expect(classic.layout).toBe("classic");
    expect(classic.width).toBe(1700);
    expect(classic.height).toBe(300);
    expect(classic.officialShape).toBe("square");
    expect(classic.logoLanguage).toBe("ar-fr");
    expect(classic.customLogo).toBe(initial.customLogo);
    expect(getBoard(classic).key).toBe("classic");
    expect(switchLayout(classic, "classic")).toBe(classic);

    const backToOfficial = switchLayout(classic, "official");
    expect(backToOfficial.width).toBe(1700);
    expect(backToOfficial.height).toBe(640);

    const shapedWhileClassic = switchOfficialShape(classic, "wide");
    expect(shapedWhileClassic.width).toBe(1700);
    expect(shapedWhileClassic.height).toBe(300);
  });

  it("sanitizes hostile or outdated localStorage payloads", () => {
    const clean = sanitizeState({
      layout: "weird",
      officialShape: "triangle",
      logoLanguage: "fr-en",
      showCountry: "maybe",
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
    expect(clean.officialShape).toBe("wide");
    expect(clean.logoLanguage).toBe("ar-am");
    expect(clean.showCountry).toBe(true);
    expect(clean.regionId).toBe(DEFAULT_REGION_ID);
    expect(clean.directorateId).toBe(DEFAULT_DIRECTORATE_ID);
    expect(clean.logoMode).toBe("official");
    expect(clean.customLogo).toBeNull();
    expect(clean.width).toBe(DIMENSION_LIMITS.maxWidth);
    expect(clean.height).toBe(DIMENSION_LIMITS.minHeight);
    expect(clean.fontKey).toBe("naskh");
    expect(clean.textScale).toBe(1.2);
    expect(clean.logoScale).toBe(1);
    expect(clean.showAcademy).toBe(true);
    expect(clean.showDirectorate).toBe(true);
    expect(clean.showSchool).toBe(true);
    expect(clean.schoolFr).toBe("");
  });

  it("keeps valid variants and custom logos, and fills missing line translations", () => {
    const restored = sanitizeState({
      layout: "official",
      officialShape: "square",
      logoLanguage: "fr",
      showCountry: false,
      regionId: "fes-meknes",
      directorateId: "ifrane",
      logoMode: "custom",
      customLogo: "data:image/png;base64,AAAA",
      customLogoName: "logo.png",
      width: 2000,
      height: 700,
      logoScale: 1.2,
      textScale: 1.1,
      schoolFr: "Lycée Ifrane",
      showAcademy: false,
      showDirectorate: true,
      showSchool: false,
    });
    expect(restored.officialShape).toBe("square");
    expect(restored.logoLanguage).toBe("fr");
    expect(restored.showCountry).toBe(false);
    expect(restored.logoMode).toBe("custom");
    expect(restored.customLogo).toBe("data:image/png;base64,AAAA");
    expect(restored.width).toBe(2000);
    expect(restored.height).toBe(700);
    expect(restored.schoolFr).toBe("Lycée Ifrane");
    expect(restored.showAcademy).toBe(false);
    expect(restored.showDirectorate).toBe(true);
    expect(restored.showSchool).toBe(false);
    expect(restored.academyFr).toContain("Fès-Meknès");
    expect(restored.directorateFr).toBe("Direction Provinciale d’Ifrane");
    expect(restored.academyAr).toContain("فاس-مكناس");
    expect(sanitizeState({ logoMode: "custom", customLogo: null }).logoMode).toBe("official");
    expect(sanitizeState(null)).toEqual(createDefaultState());
  });

  it("fills board-appropriate dimensions when stored values are invalid", () => {
    const fallback = sanitizeState({ layout: "official", officialShape: "square" });
    expect(fallback.width).toBe(1700);
    expect(fallback.height).toBe(640);
    const classic = sanitizeState({ layout: "classic", officialShape: "square" });
    expect(classic.width).toBe(1700);
    expect(classic.height).toBe(300);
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
  it("maps each artboard preset to an exact scale", () => {
    expect(computeGeometry(1700, 520, "official-wide")).toEqual({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      baseWidth: 1700,
      baseHeight: 520,
    });
    expect(computeGeometry(1700, 640, "official-square")).toEqual({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      baseWidth: 1700,
      baseHeight: 640,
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
    expect(computeGeometry(2000, 520, "official-wide")).toEqual({
      scale: 1,
      offsetX: 150,
      offsetY: 0,
      baseWidth: 1700,
      baseHeight: 520,
    });

    const tall = computeGeometry(1020, 700, "official-wide");
    expect(tall.scale).toBeCloseTo(0.6);
    expect(tall.offsetX).toBe(0);
    expect(tall.offsetY).toBeCloseTo(194);
    expect(1700 * tall.scale).toBeLessThanOrEqual(1020 + 1e-9);
    expect(520 * tall.scale).toBeLessThanOrEqual(700 + 1e-9);

    const print = computeGeometry(2480, 759, "official-wide");
    expect(print.offsetX).toBeGreaterThanOrEqual(0);
    expect(print.offsetY).toBeGreaterThanOrEqual(0);
    expect(1700 * print.scale).toBeLessThanOrEqual(2480 + 1e-9);
    expect(520 * print.scale).toBeLessThanOrEqual(759 + 1e-9);
  });

  it("builds safe, descriptive export filenames in the active language", () => {
    const base = { ...createDefaultState(), width: 2480, height: 759 };
    const arabic = buildExportFilename(
      { ...base, school: 'ثانوية "الأمل" / الفرعية' },
      getRegion("souss-massa"),
      "png",
    );
    expect(arabic).toBe("ترويسة-ثانوية-الأمل-الفرعية-2480x759.png");
    expect(arabic).not.toMatch(/[\\/:*?"<>|]/);

    const fallback = buildExportFilename(
      { ...base, school: "   " },
      getRegion("souss-massa"),
      "jpg",
    );
    expect(fallback).toBe("ترويسة-جهة-سوس-ماسة-2480x759.jpg");

    const french = buildExportFilename(
      { ...base, logoLanguage: "fr", school: "ثانوية", schoolFr: "Lycée Al Fassi" },
      getRegion("souss-massa"),
      "png",
    );
    expect(french).toBe("ترويسة-Lycée-Al-Fassi-2480x759.png");

    const amazigh = buildExportFilename(
      { ...base, logoLanguage: "am", school: "ثانوية", schoolTif: "  ⵜⴰⵏⴰⵡⴰⵢⵜ  " },
      getRegion("souss-massa"),
      "jpg",
    );
    expect(amazigh).toBe("ترويسة-ⵜⴰⵏⴰⵡⴰⵢⵜ-2480x759.jpg");
  });
});
