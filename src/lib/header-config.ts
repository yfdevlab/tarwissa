import { LOGO_LANGUAGE_IDS, type LogoLanguage } from "../brand/languages";
import { getOfficialLockupDimensions } from "../brand/lockups";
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

export type { LogoLanguage } from "../brand/languages";

export type HeaderMode = "square" | "centered" | "wide";

export interface SizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export interface BoardSpec {
  key: HeaderMode;
  label: string;
  shortLabel: string;
  hint: string;
  baseWidth: number;
  baseHeight: number;
  presets: SizePreset[];
}

export const BOARDS: Record<HeaderMode, BoardSpec> = {
  square: {
    key: "square",
    label: "مربّع",
    shortLabel: "مربّع",
    hint: "شعار مربّع في الوسط مع مسافات أوسع وخط أكبر قليلًا، ثم سطور الجهة والمؤسسة.",
    baseWidth: 1700,
    baseHeight: 640,
    presets: [
      { id: "standard", label: "قياسي", width: 1700, height: 640 },
      { id: "print", label: "طباعة A4", width: 2480, height: 934 },
      { id: "web", label: "ويب", width: 1200, height: 452 },
    ],
  },
  centered: {
    key: "centered",
    label: "في الوسط",
    shortLabel: "في الوسط",
    hint: "الشعار الرسمي الأفقي في الوسط بتباعد طبيعي، وسطور الجهة والمؤسسة تحته مباشرة.",
    baseWidth: 1700,
    baseHeight: 520,
    presets: [
      { id: "standard", label: "قياسي", width: 1700, height: 520 },
      { id: "print", label: "طباعة A4", width: 2480, height: 759 },
      { id: "web", label: "ويب", width: 1200, height: 367 },
    ],
  },
  wide: {
    key: "wide",
    label: "عريض",
    shortLabel: "عريض",
    hint: "تباعد إضافي على جانبي الشعار المركزي حتى تمتد السطور إلى حافتي الشعار.",
    baseWidth: 1700,
    baseHeight: 520,
    presets: [
      { id: "standard", label: "قياسي", width: 1700, height: 520 },
      { id: "print", label: "طباعة A4", width: 2480, height: 759 },
      { id: "web", label: "ويب", width: 1200, height: 367 },
    ],
  },
};

export const MODE_ORDER: readonly HeaderMode[] = ["square", "centered", "wide"];

export const DIMENSION_LIMITS = {
  minWidth: 800,
  maxWidth: 3200,
  minHeight: 180,
  maxHeight: 1400,
} as const;

export const STORAGE_KEY = "tarwissa:header:v5";

export interface HeaderState {
  mode: HeaderMode;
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
  textScale: number;
  width: number;
  height: number;
  transparent: boolean;
  wordInHeader: boolean;
}

export function getBoard(state: Pick<HeaderState, "mode">): BoardSpec {
  return BOARDS[state.mode];
}

export function createDefaultState(): HeaderState {
  const region = getRegion(DEFAULT_REGION_ID);
  const directorate = getDirectorate(region, DEFAULT_DIRECTORATE_ID);
  const lines = linesFor(region, directorate);
  const board = BOARDS.wide;

  return {
    mode: "wide",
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
    textScale: 1,
    width: board.baseWidth,
    height: board.baseHeight,
    transparent: false,
    wordInHeader: false,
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

  const mode: HeaderMode =
    candidate.mode === "square" || candidate.mode === "centered" || candidate.mode === "wide"
      ? candidate.mode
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

  const board = BOARDS[mode];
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
    mode,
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
    textScale: clampScale(candidate.textScale, base.textScale, 0.7, 1.3),
    width: dimensions.width,
    height: dimensions.height,
    transparent:
      typeof candidate.transparent === "boolean" ? candidate.transparent : base.transparent,
    wordInHeader:
      typeof candidate.wordInHeader === "boolean" ? candidate.wordInHeader : base.wordInHeader,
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

export function saveState(state: HeaderState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable in private mode; the app stays fully usable without it.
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

export function switchMode(state: HeaderState, mode: HeaderMode): HeaderState {
  if (state.mode === mode) return state;
  const board = BOARDS[mode];
  return { ...state, mode, width: board.baseWidth, height: board.baseHeight };
}

export function resizeWidth(state: HeaderState, width: number): HeaderState {
  return {
    ...state,
    width: Math.round(clamp(width, DIMENSION_LIMITS.minWidth, DIMENSION_LIMITS.maxWidth)),
  };
}

export function setTextScale(state: HeaderState, textScale: number): HeaderState {
  const nextScale = clamp(textScale, 0.7, 1.3);
  const ratio = nextScale / state.textScale;
  const nextHeight = Math.round(
    clamp(state.height * ratio, DIMENSION_LIMITS.minHeight, DIMENSION_LIMITS.maxHeight),
  );
  return { ...state, textScale: nextScale, height: nextHeight };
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
export function computeGeometry(width: number, height: number, mode: HeaderMode): CanvasGeometry {
  const board = BOARDS[mode];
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

const LOGO_ONLY_MARGIN_RATIO = 0.045;

export function isLogoOnly(
  state: Pick<HeaderState, "showAcademy" | "showDirectorate" | "showSchool">,
): boolean {
  return !state.showAcademy && !state.showDirectorate && !state.showSchool;
}

/** When all added lines are hidden, the image crops around the lockup itself. */
export function getCanvasSize(state: HeaderState): { width: number; height: number } {
  if (!isLogoOnly(state)) return { width: state.width, height: state.height };
  const lockup = getOfficialLockupDimensions({
    shape: state.mode,
    language: state.logoLanguage,
    showCountry: state.showCountry,
  });
  const margin = state.width * LOGO_ONLY_MARGIN_RATIO;
  const innerWidth = Math.max(1, state.width - margin * 2);
  return {
    width: state.width,
    height: Math.round((innerWidth * lockup.height) / lockup.width + margin * 2),
  };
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
  extension: "png" | "jpg" | "docx",
): string {
  const schoolName =
    state.logoLanguage === "fr"
      ? state.schoolFr.trim() || state.school.trim()
      : state.logoLanguage === "am"
        ? state.schoolTif.trim() || state.school.trim()
        : state.school.trim();
  const subject = sanitizeFilenamePart(schoolName || `جهة ${region.nameAr}`);
  const canvasSize = getCanvasSize(state);
  const suffix = `${canvasSize.width}x${canvasSize.height}`;
  return `ترويسة-${subject || "مؤسسة"}-${suffix}.${extension}`;
}
