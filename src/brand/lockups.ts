import { loadImage } from "../lib/image";
import fragmentsData from "./fragments.json";
import {
  getLogoLanguage,
  type BrandLang,
  type LogoLanguage,
  type OfficialShape,
} from "./languages";

type FragmentKey =
  | "emblem"
  | "countryAr"
  | "ministryAr"
  | "countryFr"
  | "ministryFr"
  | "countryAm"
  | "ministryAm";

interface FragmentData {
  w: number;
  h: number;
  markup: string;
  css: string;
}

const FRAGMENTS = fragmentsData.fragments as Record<FragmentKey, FragmentData>;
const RULES = fragmentsData.rules as Record<BrandLang, { color: string; w: number; h: number }>;

const COUNTRY_FRAGMENT: Record<BrandLang, FragmentKey> = {
  ar: "countryAr",
  fr: "countryFr",
  am: "countryAm",
};

const MINISTRY_FRAGMENT: Record<BrandLang, FragmentKey> = {
  ar: "ministryAr",
  fr: "ministryFr",
  am: "ministryAm",
};

type Placement =
  | { kind: "fragment"; key: FragmentKey; x: number; y: number; w: number; h: number }
  | { kind: "rule"; x: number; y: number; w: number; h: number; color: string };

export interface OfficialLockupOptions {
  shape: OfficialShape;
  language: LogoLanguage;
  showCountry: boolean;
  emblemScale?: number;
}

export interface ComposedLockup {
  svg: string;
  width: number;
  height: number;
  shape: OfficialShape;
  language: LogoLanguage;
  showCountry: boolean;
}

export interface OfficialLockupAsset extends ComposedLockup {
  key: string;
  url: string;
  image: Promise<HTMLImageElement>;
}

interface ColumnMetrics {
  countryW: number;
  countryH: number;
  ministryW: number;
  ministryH: number;
  ruleW: number;
  ruleH: number;
  ruleColor: string;
  width: number;
}

const WIDE_EMBLEM_HEIGHT = 196;
const WIDE_GAP = 22;
const WIDE_PAD = 10;
const WIDE_COUNTRY_RULE_GAP = 4.4;
const WIDE_RULE_MINISTRY_GAP = 8.4;
const WIDE_SPREAD_WIDTH = 1560;
const WIDE_SPREAD_SINGLE_GAP = 180;

const SQUARE_SCALE = 1.86;
const SQUARE_PAD = 26;

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function trim(value: number, digits = 2): string {
  return String(round(value, digits));
}

function columnMetrics(lang: BrandLang, scale: number): ColumnMetrics {
  const country = FRAGMENTS[COUNTRY_FRAGMENT[lang]];
  const ministry = FRAGMENTS[MINISTRY_FRAGMENT[lang]];
  const rule = RULES[lang];
  return {
    countryW: country.w * scale,
    countryH: country.h * scale,
    ministryW: ministry.w * scale,
    ministryH: ministry.h * scale,
    ruleW: rule.w * scale,
    ruleH: Math.max(0.8, rule.h * scale),
    ruleColor: rule.color,
    width: Math.max(country.w, ministry.w, rule.w) * scale,
  };
}

function headerHeight(metrics: ColumnMetrics, scale: number, showCountry: boolean): number {
  if (!showCountry) return metrics.ministryH;
  return (
    metrics.countryH +
    WIDE_COUNTRY_RULE_GAP * scale +
    metrics.ruleH +
    WIDE_RULE_MINISTRY_GAP * scale +
    metrics.ministryH
  );
}

type ColumnAlign = "left" | "right";

function placeHeaderColumn(
  placements: Placement[],
  lang: BrandLang,
  metrics: ColumnMetrics,
  scale: number,
  x: number,
  width: number,
  top: number,
  align: ColumnAlign,
  showCountry: boolean,
): void {
  let cursor = top;

  const xFor = (itemWidth: number) => (align === "right" ? x + width - itemWidth : x);

  if (showCountry) {
    placements.push({
      kind: "fragment",
      key: COUNTRY_FRAGMENT[lang],
      x: xFor(metrics.countryW),
      y: cursor,
      w: metrics.countryW,
      h: metrics.countryH,
    });
    cursor += metrics.countryH + WIDE_COUNTRY_RULE_GAP * scale;
    placements.push({
      kind: "rule",
      x: xFor(metrics.ruleW),
      y: cursor,
      w: metrics.ruleW,
      h: metrics.ruleH,
      color: metrics.ruleColor,
    });
    cursor += metrics.ruleH + WIDE_RULE_MINISTRY_GAP * scale;
  }

  placements.push({
    kind: "fragment",
    key: MINISTRY_FRAGMENT[lang],
    x: xFor(metrics.ministryW),
    y: cursor,
    w: metrics.ministryW,
    h: metrics.ministryH,
  });
}

function normalizeEmblemScale(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 1;
  return Math.min(1.15, Math.max(0.85, value));
}

function composeWide(
  languages: readonly BrandLang[],
  showCountry: boolean,
  spread: boolean,
  emblemScale: number,
): { width: number; height: number; placements: Placement[] } {
  const scale = WIDE_EMBLEM_HEIGHT / FRAGMENTS.emblem.h;
  const emblemH = WIDE_EMBLEM_HEIGHT * emblemScale;
  const emblemW = FRAGMENTS.emblem.w * (emblemH / FRAGMENTS.emblem.h);
  const columns = languages.map((lang) => ({ lang, metrics: columnMetrics(lang, scale) }));
  const placements: Placement[] = [];
  const maxHeader =
    columns.length === 2
      ? Math.max(...columns.map(({ metrics }) => headerHeight(metrics, scale, showCountry)))
      : headerHeight(columns[0].metrics, scale, showCountry);
  const contentHeight = Math.max(emblemH, maxHeader);
  const height = WIDE_PAD * 2 + contentHeight;
  const emblemY = WIDE_PAD + (contentHeight - emblemH) / 2;

  if (columns.length === 2) {
    const [primary, secondary] = columns;
    const stackTop = WIDE_PAD + (contentHeight - maxHeader) / 2;

    const pad = spread ? 0 : WIDE_PAD;
    const width = spread
      ? WIDE_SPREAD_WIDTH
      : WIDE_PAD * 2 +
        secondary.metrics.width +
        WIDE_GAP +
        emblemW +
        WIDE_GAP +
        primary.metrics.width;
    const leftX = pad;
    const emblemX = spread ? (width - emblemW) / 2 : pad + secondary.metrics.width + WIDE_GAP;
    const rightX = spread ? width - primary.metrics.width : emblemX + emblemW + WIDE_GAP;

    placements.push({
      kind: "fragment",
      key: "emblem",
      x: emblemX,
      y: emblemY,
      w: emblemW,
      h: emblemH,
    });
    placeHeaderColumn(
      placements,
      secondary.lang,
      secondary.metrics,
      scale,
      leftX,
      secondary.metrics.width,
      stackTop,
      "left",
      showCountry,
    );
    placeHeaderColumn(
      placements,
      primary.lang,
      primary.metrics,
      scale,
      rightX,
      primary.metrics.width,
      stackTop,
      "right",
      showCountry,
    );

    return { width, height, placements };
  }

  const only = columns[0];
  const stackHeight = headerHeight(only.metrics, scale, showCountry);
  const stackTop = WIDE_PAD + (contentHeight - stackHeight) / 2;
  const rtl = only.lang === "ar";
  const gap = spread ? WIDE_GAP + WIDE_SPREAD_SINGLE_GAP : WIDE_GAP;
  const columnX = rtl ? WIDE_PAD : WIDE_PAD + emblemW + gap;
  const emblemX = rtl ? WIDE_PAD + only.metrics.width + gap : WIDE_PAD;
  const width = WIDE_PAD * 2 + only.metrics.width + gap + emblemW;

  placements.push({
    kind: "fragment",
    key: "emblem",
    x: emblemX,
    y: emblemY,
    w: emblemW,
    h: emblemH,
  });
  placeHeaderColumn(
    placements,
    only.lang,
    only.metrics,
    scale,
    columnX,
    only.metrics.width,
    stackTop,
    rtl ? "right" : "left",
    showCountry,
  );

  return { width, height, placements };
}

function composeSquare(
  languages: readonly BrandLang[],
  showCountry: boolean,
  emblemScale: number,
): { width: number; height: number; placements: Placement[] } {
  const emblem = FRAGMENTS.emblem;
  const emblemW = emblem.w * SQUARE_SCALE * emblemScale;
  const emblemH = emblem.h * SQUARE_SCALE * emblemScale;
  const columns = languages.map((lang) => ({ lang, metrics: columnMetrics(lang, SQUARE_SCALE) }));
  const placements: Placement[] = [];

  const contentWidth = Math.max(
    emblemW,
    ...columns.map(({ metrics }) =>
      Math.max(metrics.ministryW, showCountry ? metrics.countryW : 0),
    ),
  );
  const centerX = contentWidth / 2;
  const countryGap = 10;
  const afterCountries = 8;
  const afterEmblem = 18;
  const dividerGapBefore = 10;
  const dividerHeight = 2.2;
  const dividerGapAfter = 12;

  let y = 0;

  if (showCountry) {
    columns.forEach(({ lang, metrics }, index) => {
      placements.push({
        kind: "fragment",
        key: COUNTRY_FRAGMENT[lang],
        x: centerX - metrics.countryW / 2,
        y,
        w: metrics.countryW,
        h: metrics.countryH,
      });
      y += metrics.countryH;
      if (index < columns.length - 1) y += countryGap;
    });
    y += afterCountries;
  }

  placements.push({
    kind: "fragment",
    key: "emblem",
    x: centerX - emblemW / 2,
    y,
    w: emblemW,
    h: emblemH,
  });
  y += emblemH + afterEmblem;

  const ruleColor = RULES[languages[0]].color;
  const addMinistry = (index: number) => {
    const { lang, metrics } = columns[index];
    placements.push({
      kind: "fragment",
      key: MINISTRY_FRAGMENT[lang],
      x: centerX - metrics.ministryW / 2,
      y,
      w: metrics.ministryW,
      h: metrics.ministryH,
    });
    y += metrics.ministryH;
  };

  if (columns.length === 2) {
    addMinistry(0);
    y += dividerGapBefore;
    const ruleWidth = contentWidth * 0.9;
    placements.push({
      kind: "rule",
      x: centerX - ruleWidth / 2,
      y,
      w: ruleWidth,
      h: dividerHeight,
      color: ruleColor,
    });
    y += dividerHeight + dividerGapAfter;
    addMinistry(1);
  } else {
    y += dividerGapBefore;
    const ruleWidth = contentWidth * 0.78;
    placements.push({
      kind: "rule",
      x: centerX - ruleWidth / 2,
      y,
      w: ruleWidth,
      h: dividerHeight,
      color: ruleColor,
    });
    y += dividerHeight + dividerGapAfter;
    addMinistry(0);
  }

  const contentHeight = y;
  const side = Math.max(contentWidth, contentHeight) + SQUARE_PAD * 2;
  const dx = (side - contentWidth) / 2;
  const dy = (side - contentHeight) / 2;
  for (const placement of placements) {
    placement.x += dx;
    placement.y += dy;
  }

  return { width: side, height: side, placements };
}

function renderSvg(width: number, height: number, placements: Placement[]): string {
  const css = Object.values(FRAGMENTS)
    .map((fragment) => fragment.css)
    .join("");
  const body = placements
    .map((placement) => {
      if (placement.kind === "rule") {
        return `<rect x="${trim(placement.x)}" y="${trim(placement.y)}" width="${trim(placement.w)}" height="${trim(placement.h)}" fill="${placement.color}"/>`;
      }
      const fragment = FRAGMENTS[placement.key];
      const scale = trim(placement.w / fragment.w, 5);
      return `<g transform="translate(${trim(placement.x)} ${trim(placement.y)}) scale(${scale})">${fragment.markup}</g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${trim(width)} ${trim(height)}" width="${trim(width)}" height="${trim(height)}"><defs><style>${css}</style></defs>${body}</svg>`;
}

function composeForOptions(options: OfficialLockupOptions) {
  const languages = getLogoLanguage(options.language).languages;
  const emblemScale = normalizeEmblemScale(options.emblemScale);
  return options.shape === "square"
    ? composeSquare(languages, options.showCountry, emblemScale)
    : composeWide(languages, options.showCountry, options.shape === "wide", emblemScale);
}

const LANG_BY_FRAGMENT: Partial<Record<FragmentKey, BrandLang>> = {
  countryAr: "ar",
  ministryAr: "ar",
  countryFr: "fr",
  ministryFr: "fr",
  countryAm: "am",
  ministryAm: "am",
};

export interface LockupColumnBox {
  lang: BrandLang;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OfficialLockupLayout {
  width: number;
  height: number;
  columns: LockupColumnBox[];
}

/** Bounding boxes of each language column inside the composed lockup. */
export function getOfficialLockupLayout(options: OfficialLockupOptions): OfficialLockupLayout {
  const composed = composeForOptions(options);
  const boxes = new Map<BrandLang, { minX: number; minY: number; maxX: number; maxY: number }>();
  for (const placement of composed.placements) {
    if (placement.kind !== "fragment") continue;
    const lang = LANG_BY_FRAGMENT[placement.key];
    if (!lang) continue;
    const current = boxes.get(lang);
    const minX = Math.min(current?.minX ?? Infinity, placement.x);
    const minY = Math.min(current?.minY ?? Infinity, placement.y);
    const maxX = Math.max(current?.maxX ?? -Infinity, placement.x + placement.w);
    const maxY = Math.max(current?.maxY ?? -Infinity, placement.y + placement.h);
    boxes.set(lang, { minX, minY, maxX, maxY });
  }
  return {
    width: round(composed.width),
    height: round(composed.height),
    columns: [...boxes.entries()].map(([lang, box]) => ({
      lang,
      x: box.minX,
      y: box.minY,
      width: box.maxX - box.minX,
      height: box.maxY - box.minY,
    })),
  };
}

export function getOfficialLockupDimensions(options: OfficialLockupOptions): {
  width: number;
  height: number;
} {
  const composed = composeForOptions(options);
  return { width: round(composed.width), height: round(composed.height) };
}

/** Build the complete, self-contained SVG for an official brand lockup. */
export function buildOfficialLockupSvg(options: OfficialLockupOptions): ComposedLockup {
  const composed = composeForOptions(options);
  const width = round(composed.width);
  const height = round(composed.height);
  return {
    svg: renderSvg(width, height, composed.placements),
    width,
    height,
    shape: options.shape,
    language: options.language,
    showCountry: options.showCountry,
  };
}

function createAsset(key: string, lockup: ComposedLockup): OfficialLockupAsset {
  const blob = new Blob([lockup.svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  return {
    ...lockup,
    key,
    url,
    image: loadImage(url),
  };
}

const LOCKUP_REVISION = 3;
const lockupAssets = new Map<string, OfficialLockupAsset>();

/** Stable key used to know whether the loaded image matches the selected variant. */
export function getOfficialLockupKey(options: OfficialLockupOptions): string {
  const emblemScale = normalizeEmblemScale(options.emblemScale);
  return `official:v${LOCKUP_REVISION}:${options.shape}:${options.language}:${options.showCountry ? "country" : "plain"}:e${emblemScale.toFixed(2)}`;
}

export function getOfficialLockupAsset(options: OfficialLockupOptions): OfficialLockupAsset {
  const key = getOfficialLockupKey(options);
  const cached = lockupAssets.get(key);
  if (cached) return cached;
  const asset = createAsset(key, buildOfficialLockupSvg(options));
  lockupAssets.set(key, asset);
  return asset;
}
