import {
  LOGO_LANGUAGE_IDS,
  OFFICIAL_SHAPES,
  type LogoLanguage,
  type OfficialShape,
} from "../brand/languages";
import {
  DEFAULT_DIRECTORATE_ID,
  DEFAULT_REGION_ID,
  DEFAULT_SCHOOL,
  REGIONS,
  getDirectorate,
  getRegion,
  linesFor,
  type AdministrativeLines,
  type Region,
} from "../data/education";
import { HEADER_FONTS, type FontKey } from "../data/ministry";

export type { LogoLanguage, OfficialShape } from "../brand/languages";

export type LayoutMode = "official" | "classic";
export type LogoMode = "official" | "custom";
export type BoardKey = "official-wide" | "official-square" | "classic";

export interface SizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export interface BoardSpec {
  key: BoardKey;
  label: string;
  shortLabel: string;
  hint: string;
  baseWidth: number;
  baseHeight: number;
  presets: SizePreset[];
}

export const BOARDS: Record<BoardKey, BoardSpec> = {
  "official-wide": {
    key: "official-wide",
    label: "رسمي 2026 — عريض",
    shortLabel: "رسمي · عريض",
    hint: "الهوية الرسمية الجديدة بشعار أفقي، والأكاديمية والمديرية والمؤسسة بخط الهوية نفسه.",
    baseWidth: 1700,
    baseHeight: 520,
    presets: [
      { id: "standard", label: "قياسي", width: 1700, height: 520 },
      { id: "print", label: "طباعة A4", width: 2480, height: 759 },
      { id: "web", label: "ويب", width: 1200, height: 367 },
    ],
  },
  "official-square": {
    key: "official-square",
    label: "رسمي 2026 — مربع",
    shortLabel: "رسمي · مربع",
    hint: "الهوية الرسمية الجديدة بالشعار المربع في الوسط، والأكاديمية والمديرية والمؤسسة بخط الهوية نفسه.",
    baseWidth: 1700,
    baseHeight: 640,
    presets: [
      { id: "standard", label: "قياسي", width: 1700, height: 640 },
      { id: "print", label: "طباعة A4", width: 2480, height: 934 },
      { id: "web", label: "ويب", width: 1200, height: 452 },
    ],
  },
  classic: {
    key: "classic",
    label: "كلاسيكي",
    shortLabel: "كلاسيكي",
    hint: "الشعار في الوسط، والعربية وتيفيناغ على الجانبين — على طريقة النموذج الأصلي.",
    baseWidth: 1700,
    baseHeight: 300,
    presets: [
      { id: "standard", label: "قياسي", width: 1700, height: 300 },
      { id: "print", label: "طباعة A4", width: 2480, height: 438 },
      { id: "web", label: "ويب", width: 1200, height: 212 },
    ],
  },
};

export const LAYOUT_ORDER: readonly LayoutMode[] = ["official", "classic"];
export const FONT_KEYS = HEADER_FONTS.map((font) => font.key);

export const DIMENSION_LIMITS = {
  minWidth: 800,
  maxWidth: 3200,
  minHeight: 180,
  maxHeight: 1400,
} as const;

export const STORAGE_KEY = "tarwissa:header:v2";
export const PERSISTED_LOGO_LIMIT = 1_500_000;

export interface HeaderState {
  layout: LayoutMode;
  officialShape: OfficialShape;
  logoLanguage: LogoLanguage;
  showCountry: boolean;
  regionId: string;
  directorateId: string;
  academyAr: string;
  directorateAr: string;
  academyFr: string;
  directorateFr: string;
  academyTif: string;
  directorateTif: string;
  school: string;
  schoolFr: string;
  schoolTif: string;
  showAcademy: boolean;
  showDirectorate: boolean;
  showSchool: boolean;
  logoMode: LogoMode;
  customLogo: string | null;
  customLogoName: string;
  logoScale: number;
  fontKey: FontKey;
  textScale: number;
  width: number;
  height: number;
  transparent: boolean;
}

export function boardKeyFor(layout: LayoutMode, shape: OfficialShape): BoardKey {
  if (layout === "classic") return "classic";
  return shape === "square" ? "official-square" : "official-wide";
}

export function getBoardKey(state: Pick<HeaderState, "layout" | "officialShape">): BoardKey {
  return boardKeyFor(state.layout, state.officialShape);
}

export function getBoard(state: Pick<HeaderState, "layout" | "officialShape">): BoardSpec {
  return BOARDS[getBoardKey(state)];
}

export function createDefaultState(): HeaderState {
  const region = getRegion(DEFAULT_REGION_ID);
  const directorate = getDirectorate(region, DEFAULT_DIRECTORATE_ID);
  const lines = linesFor(region, directorate);
  const board = BOARDS["official-wide"];

  return {
    layout: "official",
    officialShape: "wide",
    logoLanguage: "ar-am",
    showCountry: true,
    regionId: region.id,
    directorateId: directorate.id,
    ...lines,
    school: DEFAULT_SCHOOL,
    schoolFr: "",
    schoolTif: "",
    showAcademy: true,
    showDirectorate: true,
    showSchool: true,
    logoMode: "official",
    customLogo: null,
    customLogoName: "",
    logoScale: 1,
    fontKey: "naskh",
    textScale: 1,
    width: board.baseWidth,
    height: board.baseHeight,
    transparent: false,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampDimensions(width: number, height: number): { width: number; height: number } {
  return {
    width: Math.round(clamp(width, DIMENSION_LIMITS.minWidth, DIMENSION_LIMITS.maxWidth)),
    height: Math.round(clamp(height, DIMENSION_LIMITS.minHeight, DIMENSION_LIMITS.maxHeight)),
  };
}

function clampScale(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === "number" && Number.isFinite(value) ? clamp(value, min, max) : fallback;
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

/** Coerce anything read from localStorage into a safe, complete state object. */
export function sanitizeState(raw: unknown): HeaderState {
  const base = createDefaultState();
  if (!raw || typeof raw !== "object") return base;
  const candidate = raw as Partial<Record<keyof HeaderState, unknown>>;

  const layout: LayoutMode = candidate.layout === "classic" ? "classic" : "official";
  const shape: OfficialShape = OFFICIAL_SHAPES.includes(candidate.officialShape as OfficialShape)
    ? (candidate.officialShape as OfficialShape)
    : "wide";
  const logoLanguage: LogoLanguage = LOGO_LANGUAGE_IDS.includes(
    candidate.logoLanguage as LogoLanguage,
  )
    ? (candidate.logoLanguage as LogoLanguage)
    : base.logoLanguage;
  const region =
    typeof candidate.regionId === "string"
      ? (REGIONS.find((item) => item.id === candidate.regionId) ?? getRegion(DEFAULT_REGION_ID))
      : getRegion(DEFAULT_REGION_ID);
  const directorate =
    typeof candidate.directorateId === "string"
      ? getDirectorate(region, candidate.directorateId)
      : region.directorates[0];
  const autoLines = linesFor(region, directorate);
  const fontKey = FONT_KEYS.includes(candidate.fontKey as FontKey)
    ? (candidate.fontKey as FontKey)
    : base.fontKey;

  const customLogo =
    typeof candidate.customLogo === "string" && candidate.customLogo.startsWith("data:image/")
      ? candidate.customLogo
      : null;
  const logoMode: LogoMode = candidate.logoMode === "custom" && customLogo ? "custom" : "official";

  const board = BOARDS[boardKeyFor(layout, shape)];
  const width =
    typeof candidate.width === "number" && Number.isFinite(candidate.width)
      ? candidate.width
      : board.baseWidth;
  const height =
    typeof candidate.height === "number" && Number.isFinite(candidate.height)
      ? candidate.height
      : board.baseHeight;
  const dimensions = clampDimensions(width, height);

  return {
    layout,
    officialShape: shape,
    logoLanguage,
    showCountry:
      typeof candidate.showCountry === "boolean" ? candidate.showCountry : base.showCountry,
    regionId: region.id,
    directorateId: directorate.id,
    academyAr: asString(candidate.academyAr, autoLines.academyAr),
    directorateAr: asString(candidate.directorateAr, autoLines.directorateAr),
    academyFr: asString(candidate.academyFr, autoLines.academyFr),
    directorateFr: asString(candidate.directorateFr, autoLines.directorateFr),
    academyTif: asString(candidate.academyTif, autoLines.academyTif),
    directorateTif: asString(candidate.directorateTif, autoLines.directorateTif),
    school: asString(candidate.school, base.school),
    schoolFr: asString(candidate.schoolFr, ""),
    schoolTif: asString(candidate.schoolTif, ""),
    showAcademy:
      typeof candidate.showAcademy === "boolean" ? candidate.showAcademy : base.showAcademy,
    showDirectorate:
      typeof candidate.showDirectorate === "boolean"
        ? candidate.showDirectorate
        : base.showDirectorate,
    showSchool: typeof candidate.showSchool === "boolean" ? candidate.showSchool : base.showSchool,
    logoMode,
    customLogo,
    customLogoName: asString(candidate.customLogoName, ""),
    logoScale: clampScale(candidate.logoScale, base.logoScale, 0.7, 1.3),
    fontKey,
    textScale: clampScale(candidate.textScale, base.textScale, 0.85, 1.2),
    width: dimensions.width,
    height: dimensions.height,
    transparent:
      typeof candidate.transparent === "boolean" ? candidate.transparent : base.transparent,
  };
}

export function loadState(): HeaderState {
  if (typeof window === "undefined") return createDefaultState();
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return createDefaultState();
    return sanitizeState(JSON.parse(stored));
  } catch {
    return createDefaultState();
  }
}

export function isLogoTooLargeToPersist(logo: string | null): boolean {
  return Boolean(logo && logo.length > PERSISTED_LOGO_LIMIT);
}

export function toPersistedState(state: HeaderState): HeaderState {
  if (!isLogoTooLargeToPersist(state.customLogo)) return state;
  return { ...state, customLogo: null, customLogoName: "", logoMode: "official" };
}

export function saveState(state: HeaderState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersistedState(state)));
  } catch {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...toPersistedState(state),
          customLogo: null,
          customLogoName: "",
          logoMode: "official",
        }),
      );
    } catch {
      // Storage can be unavailable in private mode; the app stays fully usable without it.
    }
  }
}

export function selectRegion(state: HeaderState, regionId: string): HeaderState {
  const region = getRegion(regionId);
  const directorate = region.directorates[0];
  return {
    ...state,
    regionId: region.id,
    directorateId: directorate.id,
    ...linesFor(region, directorate),
  };
}

export function selectDirectorate(state: HeaderState, directorateId: string): HeaderState {
  const region = getRegion(state.regionId);
  const directorate = getDirectorate(region, directorateId);
  const lines: AdministrativeLines = linesFor(region, directorate);
  return {
    ...state,
    directorateId: directorate.id,
    directorateAr: lines.directorateAr,
    directorateFr: lines.directorateFr,
    directorateTif: lines.directorateTif,
  };
}

export function restoreAdministrativeLines(state: HeaderState): HeaderState {
  const region = getRegion(state.regionId);
  const directorate = getDirectorate(region, state.directorateId);
  return { ...state, ...linesFor(region, directorate) };
}

export function switchLayout(state: HeaderState, layout: LayoutMode): HeaderState {
  if (state.layout === layout) return state;
  const board = BOARDS[boardKeyFor(layout, state.officialShape)];
  return { ...state, layout, width: board.baseWidth, height: board.baseHeight };
}

export function switchOfficialShape(state: HeaderState, officialShape: OfficialShape): HeaderState {
  if (state.officialShape === officialShape) return state;
  const board = BOARDS[boardKeyFor(state.layout, officialShape)];
  return { ...state, officialShape, width: board.baseWidth, height: board.baseHeight };
}

export function switchLogoLanguage(state: HeaderState, logoLanguage: LogoLanguage): HeaderState {
  if (state.logoLanguage === logoLanguage) return state;
  return { ...state, logoLanguage };
}

export interface CanvasGeometry {
  scale: number;
  offsetX: number;
  offsetY: number;
  baseWidth: number;
  baseHeight: number;
}

/** Uniformly scale and centre an artboard inside any requested export size. */
export function computeGeometry(width: number, height: number, boardKey: BoardKey): CanvasGeometry {
  const board = BOARDS[boardKey];
  const scale = Math.min(width / board.baseWidth, height / board.baseHeight);
  return {
    scale,
    offsetX: (width - board.baseWidth * scale) / 2,
    offsetY: (height - board.baseHeight * scale) / 2,
    baseWidth: board.baseWidth,
    baseHeight: board.baseHeight,
  };
}

export function getActivePreset(state: HeaderState): SizePreset | undefined {
  return getBoard(state).presets.find(
    (preset) => preset.width === state.width && preset.height === state.height,
  );
}

function sanitizeFilenamePart(input: string): string {
  return Array.from(input.replace(/[\\/:*?"<>|]/g, ""))
    .filter((character) => character.charCodeAt(0) >= 32)
    .join("")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function buildExportFilename(
  state: HeaderState,
  region: Region,
  extension: "png" | "jpg",
): string {
  const schoolName =
    state.logoLanguage === "fr"
      ? state.schoolFr.trim() || state.school.trim()
      : state.logoLanguage === "am"
        ? state.schoolTif.trim() || state.school.trim()
        : state.school.trim();
  const subject = sanitizeFilenamePart(schoolName || `جهة ${region.nameAr}`);
  const suffix = `${state.width}x${state.height}`;
  return `ترويسة-${subject || "مؤسسة"}-${suffix}.${extension}`;
}
