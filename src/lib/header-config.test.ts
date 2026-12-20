import { describe, expect, it } from "vite-plus/test";
import {
  DEFAULT_DIRECTORATE_ID,
  DEFAULT_REGION_ID,
  REGIONS,
  SCHOOL_EXAMPLES,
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
  MODE_ORDER,
  buildExportFilename,
  computeGeometry,
  createDefaultState,
  getActivePreset,
  getBoard,
  getCanvasSize,
  isLogoOnly,
  restoreAdministrativeLines,
  sanitizeState,
  selectDirectorate,
  selectRegion,
  resizeWidth,
  setTextScale,
  switchLogoLanguage,
  switchMode,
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

  it("offers friendly school name examples for every education level", () => {
    expect(SCHOOL_EXAMPLES.length).toBeGreaterThanOrEqual(4);
    expect(new Set(SCHOOL_EXAMPLES.map((item) => item.schoolAr)).size).toBe(SCHOOL_EXAMPLES.length);
    for (const example of SCHOOL_EXAMPLES) {
      expect(example.labelAr.length).toBeGreaterThan(2);
      expect(example.schoolAr.length).toBeGreaterThan(5);
      expect(example.schoolFr.length).toBeGreaterThan(5);
    }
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
    expect(state.mode).toBe("wide");
    expect(state.logoLanguage).toBe("ar-am");
    expect(state.showCountry).toBe(true);
    expect(state.showAcademy).toBe(true);
    expect(state.showDirectorate).toBe(true);
    expect(state.showSchool).toBe(true);
    expect(state.width).toBe(1700);
    expect(state.height).toBe(520);
    expect(state.emblemScale).toBe(1);
    expect(state.textScale).toBe(1);
    expect(state.school).toBe("ثانوية علال الفاسي التأهيلية");
    expect(state.schoolFr).toBe("");
    expect(state.schoolTif).toBe("");
    expect(getActivePreset(state)?.id).toBe("standard");
  });

  it("exposes three official boards with consistent presets", () => {
    expect(MODE_ORDER).toEqual(["square", "centered", "wide"]);
    expect(BOARDS.square.baseWidth).toBe(1700);
    expect(BOARDS.square.baseHeight).toBe(640);
    expect(BOARDS.centered.baseWidth).toBe(1700);
    expect(BOARDS.centered.baseHeight).toBe(520);
    expect(BOARDS.wide.baseWidth).toBe(1700);
    expect(BOARDS.wide.baseHeight).toBe(520);
    for (const board of Object.values(BOARDS)) {
      const [standard, print, web] = board.presets;
      expect(standard.width).toBe(board.baseWidth);
      expect(standard.height).toBe(board.baseHeight);
      expect(print.width).toBe(2480);
      expect(print.height).toBe(Math.round((2480 * board.baseHeight) / board.baseWidth));
      expect(web.width).toBe(1200);
      expect(web.height).toBe(Math.round((1200 * board.baseHeight) / board.baseWidth));
    }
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

  it("switches between square, centered and wide boards while keeping content", () => {
    const initial = { ...createDefaultState(), school: "مدرسة الاختبار" };
    const square = switchMode(initial, "square");
    expect(square.mode).toBe("square");
    expect(square.width).toBe(1700);
    expect(square.height).toBe(640);
    expect(square.school).toBe("مدرسة الاختبار");
    expect(getBoard(square).key).toBe("square");
    expect(switchMode(square, "square")).toBe(square);

    const centered = switchMode(square, "centered");
    expect(centered.mode).toBe("centered");
    expect(centered.width).toBe(1700);
    expect(centered.height).toBe(520);
    expect(centered.school).toBe("مدرسة الاختبار");

    const french = switchLogoLanguage(centered, "ar-fr");
    expect(french.logoLanguage).toBe("ar-fr");
    expect(french.width).toBe(1700);
    expect(french.height).toBe(520);
    expect(switchLogoLanguage(french, "ar-fr")).toBe(french);

    const wide = switchMode(french, "wide");
    expect(wide.mode).toBe("wide");
    expect(wide.width).toBe(1700);
    expect(wide.height).toBe(520);
    expect(wide.logoLanguage).toBe("ar-fr");
    expect(wide.school).toBe("مدرسة الاختبار");
  });

  it("crops the image to the lockup when every added line is hidden", () => {
    const logoOnly = {
      ...switchMode(createDefaultState(), "square"),
      showAcademy: false,
      showDirectorate: false,
      showSchool: false,
    };
    expect(isLogoOnly(logoOnly)).toBe(true);
    expect(getCanvasSize(logoOnly)).toEqual({ width: 1700, height: 1700 });
    expect(buildExportFilename(logoOnly, getRegion("souss-massa"), "png")).toContain(
      "1700x1700.png",
    );

    const wideLogoOnly = getCanvasSize({ ...logoOnly, mode: "wide" });
    expect(wideLogoOnly.width).toBe(1700);
    expect(wideLogoOnly.height).toBeGreaterThan(200);
    expect(wideLogoOnly.height).toBeLessThan(520);

    const withSchool = getCanvasSize({ ...logoOnly, showSchool: true });
    expect(withSchool).toEqual({ width: 1700, height: 640 });
  });

  it("resizes width without touching height", () => {
    const wide = resizeWidth(createDefaultState(), 2000);
    expect(wide.width).toBe(2000);
    expect(wide.height).toBe(520);

    const squareState = switchMode(createDefaultState(), "square");
    const square = resizeWidth(squareState, 2000);
    expect(square.width).toBe(2000);
    expect(square.height).toBe(640);

    const clamped = resizeWidth(createDefaultState(), 99999);
    expect(clamped.width).toBe(DIMENSION_LIMITS.maxWidth);
    expect(clamped.height).toBe(520);

    const tiny = resizeWidth(createDefaultState(), 10);
    expect(tiny.width).toBe(DIMENSION_LIMITS.minWidth);
    expect(tiny.height).toBe(520);
  });

  it("scales height with the content/font scale, clamped to limits", () => {
    const larger = setTextScale(createDefaultState(), 1.3);
    expect(larger.textScale).toBe(1.3);
    expect(larger.height).toBe(676);

    const smaller = setTextScale(createDefaultState(), 0.7);
    expect(smaller.textScale).toBe(0.7);
    expect(smaller.height).toBe(364);

    const clamped = setTextScale(createDefaultState(), 99);
    expect(clamped.textScale).toBe(1.3);
    expect(clamped.height).toBe(676);
  });

  it("sanitizes hostile or outdated localStorage payloads", () => {
    const clean = sanitizeState({
      mode: "classic",
      layout: "classic",
      logoLanguage: "fr-en",
      showCountry: "maybe",
      regionId: "not-a-region",
      directorateId: "nope",
      width: 99999,
      height: -4,
      fontKey: "comic-sans",
      textScale: 50,
      logoScale: "big",
      showSchool: "yes",
    });
    expect(clean.mode).toBe("wide");
    expect(clean.logoLanguage).toBe("ar-am");
    expect(clean.showCountry).toBe(true);
    expect(clean.regionId).toBe(DEFAULT_REGION_ID);
    expect(clean.directorateId).toBe(DEFAULT_DIRECTORATE_ID);
    expect(clean.width).toBe(DIMENSION_LIMITS.maxWidth);
    expect(clean.height).toBe(DIMENSION_LIMITS.minHeight);
    expect(clean.textScale).toBe(1.3);
    expect(clean.emblemScale).toBe(1);
    expect(clean.showAcademy).toBe(true);
    expect(clean.showDirectorate).toBe(true);
    expect(clean.showSchool).toBe(true);
    expect(clean.schoolFr).toBe("");
  });

  it("keeps valid variants and fills missing line translations", () => {
    const restored = sanitizeState({
      mode: "centered",
      logoLanguage: "fr",
      showCountry: false,
      regionId: "fes-meknes",
      directorateId: "ifrane",
      width: 2000,
      height: 700,
      textScale: 1.1,
      schoolFr: "Lycée Ifrane",
      showAcademy: false,
      showDirectorate: true,
      showSchool: false,
    });
    expect(restored.mode).toBe("centered");
    expect(restored.logoLanguage).toBe("fr");
    expect(restored.showCountry).toBe(false);
    expect(restored.width).toBe(2000);
    expect(restored.height).toBe(700);
    expect(restored.schoolFr).toBe("Lycée Ifrane");
    expect(restored.showAcademy).toBe(false);
    expect(restored.showDirectorate).toBe(true);
    expect(restored.showSchool).toBe(false);
    expect(restored.academyFr).toContain("Fès-Meknès");
    expect(restored.directorateFr).toBe("Direction Provinciale d’Ifrane");
    expect(restored.academyAr).toContain("فاس-مكناس");
    expect(sanitizeState(null)).toEqual(createDefaultState());
  });

  it("fills board-appropriate dimensions when stored values are invalid", () => {
    const square = sanitizeState({ mode: "square" });
    expect(square.width).toBe(1700);
    expect(square.height).toBe(640);
    const centered = sanitizeState({ mode: "centered" });
    expect(centered.width).toBe(1700);
    expect(centered.height).toBe(520);
    const wide = sanitizeState({ mode: "wide" });
    expect(wide.width).toBe(1700);
    expect(wide.height).toBe(520);
  });
});

describe("canvas geometry and export names", () => {
  it("maps each artboard preset to an exact scale", () => {
    expect(computeGeometry(1700, 520, "centered")).toEqual({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      baseWidth: 1700,
      baseHeight: 520,
    });
    expect(computeGeometry(1700, 520, "wide")).toEqual({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      baseWidth: 1700,
      baseHeight: 520,
    });
    expect(computeGeometry(1700, 640, "square")).toEqual({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      baseWidth: 1700,
      baseHeight: 640,
    });
  });

  it("centres the artboard when the requested aspect ratio differs", () => {
    expect(computeGeometry(2000, 520, "wide")).toEqual({
      scale: 1,
      offsetX: 150,
      offsetY: 0,
      baseWidth: 1700,
      baseHeight: 520,
    });

    const tall = computeGeometry(1020, 700, "wide");
    expect(tall.scale).toBeCloseTo(0.6);
    expect(tall.offsetX).toBe(0);
    expect(tall.offsetY).toBeCloseTo(194);
    expect(1700 * tall.scale).toBeLessThanOrEqual(1020 + 1e-9);
    expect(520 * tall.scale).toBeLessThanOrEqual(700 + 1e-9);

    const print = computeGeometry(2480, 759, "wide");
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

    const word = buildExportFilename(base, getRegion("souss-massa"), "docx");
    expect(word).toBe("ترويسة-ثانوية-علال-الفاسي-التأهيلية-2480x759.docx");

    const amazigh = buildExportFilename(
      { ...base, logoLanguage: "am", school: "ثانوية", schoolTif: "  ⵜⴰⵏⴰⵡⴰⵢⵜ  " },
      getRegion("souss-massa"),
      "jpg",
    );
    expect(amazigh).toBe("ترويسة-ⵜⴰⵏⴰⵡⴰⵢⵜ-2480x759.jpg");
  });
});
