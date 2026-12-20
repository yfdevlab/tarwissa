import { getLogoLanguage, type BrandLang } from "../brand/languages";
import { MINISTRY, TIFINAGH_FONT, getHeaderFont, type FontKey } from "../data/ministry";
import { BOARDS, computeGeometry, getBoardKey, type HeaderState } from "./header-config";

const INK = "#17231c";
const INK_SOFT = "#3a463f";
const GREEN_DEEP = "#0b3d29";
const GOLD = "#ad854d";
const PAPER = "#ffffff";
const REGIONAL_INK = "#0b0b0b";
const REGIONAL_SUB_INK = "#262626";

const OFFICIAL_CANVAS_WIDTH = 1700;
const CLASSIC_CANVAS_WIDTH = 1700;

export interface BrandImages {
  officialLockup: HTMLImageElement;
  emblem: HTMLImageElement;
  custom: HTMLImageElement | null;
}

/** The official layout always uses the typeface closest to the ministry identity. */
export function getActiveFontKey(state: Pick<HeaderState, "layout" | "fontKey">): FontKey {
  return state.layout === "official" ? "cairo" : state.fontKey;
}

const loadedFonts = new Map<string, Promise<void>>();

/** Canvas silently falls back to a system font if a face is not ready yet. */
export function ensureHeaderFonts(fontKey: FontKey): Promise<void> {
  const cached = loadedFonts.get(fontKey);
  if (cached) return cached;

  const font = getHeaderFont(fontKey);
  const task = (async () => {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    const arabicSample = "المملكة المغربية وزارة التربية الوطنية";
    const tifinaghSample = "ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ";
    await Promise.all([
      document.fonts.load(`500 32px "${font.family}"`, arabicSample),
      document.fonts.load(`600 32px "${font.family}"`, arabicSample),
      document.fonts.load(`700 32px "${font.family}"`, arabicSample),
      document.fonts.load(`400 24px "${TIFINAGH_FONT.family}"`, tifinaghSample),
    ]);
  })();

  loadedFonts.set(fontKey, task);
  return task;
}

type Direction = "rtl" | "ltr";
type TextAlign = "left" | "right" | "center";

interface TextSpec {
  text: string;
  /** Font size in artboard pixels, before textScale. */
  size: number;
  weight: number;
  family: string;
  stack: string;
  direction: Direction;
  color: string;
  maxWidth: number;
  maxLines: number;
  lineHeight: number;
  minScale?: number;
  maxHeight?: number;
}

interface FittedText {
  lines: string[];
  size: number;
  lineHeight: number;
  height: number;
  width: number;
}

interface TextBlock extends TextSpec {
  kind: "text";
  align: TextAlign;
  x: number;
  gapAfter: number;
}

interface RuleBlock {
  kind: "rule";
  width: number;
  thickness: number;
  color: string;
  align: TextAlign;
  x: number;
  gapAfter: number;
}

interface SpacerBlock {
  kind: "spacer";
  height: number;
  gapAfter: number;
}

type StackBlock = TextBlock | RuleBlock | SpacerBlock;

interface LaidOutText {
  kind: "text";
  block: TextBlock;
  fitted: FittedText;
  top: number;
  height: number;
}

interface LaidOutRule {
  kind: "rule";
  block: RuleBlock;
  top: number;
  height: number;
}

interface LaidOutSpacer {
  kind: "spacer";
  block: SpacerBlock;
  top: number;
  height: number;
}

type LaidOutBlock = LaidOutText | LaidOutRule | LaidOutSpacer;

interface StackLayout {
  items: LaidOutBlock[];
  height: number;
}

interface LineOptions {
  text: string;
  size: number;
  weight: number;
  stack: string;
  direction: Direction;
  color: string;
  align: TextAlign;
  x: number;
  maxWidth: number;
  maxLines?: number;
  lineHeight?: number;
  minScale?: number;
}

function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function setFont(ctx: CanvasRenderingContext2D, weight: number, size: number, stack: string): void {
  ctx.font = `${weight} ${size}px ${stack}`;
}

function measureWidth(ctx: CanvasRenderingContext2D, text: string): number {
  return ctx.measureText(text).width;
}

function breakLongWord(ctx: CanvasRenderingContext2D, word: string, maxWidth: number): string[] {
  const pieces: string[] = [];
  let chunk = "";
  for (const char of word) {
    const candidate = chunk + char;
    if (chunk && measureWidth(ctx, candidate) > maxWidth) {
      pieces.push(chunk);
      chunk = char;
    } else {
      chunk = candidate;
    }
  }
  if (chunk) pieces.push(chunk);
  return pieces;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  const words = normalized.split(" ");
  const lines: string[] = [];
  let current = "";

  const pushWord = (word: string) => {
    const pieces = measureWidth(ctx, word) > maxWidth ? breakLongWord(ctx, word, maxWidth) : [word];
    for (const piece of pieces) {
      const candidate = current ? `${current} ${piece}` : piece;
      if (current && measureWidth(ctx, candidate) > maxWidth) {
        lines.push(current);
        current = piece;
      } else {
        current = candidate;
      }
    }
  };

  for (const word of words) pushWord(word);
  if (current) lines.push(current);
  return lines;
}

function widthOfLines(ctx: CanvasRenderingContext2D, lines: string[]): number {
  let width = 0;
  for (const line of lines) width = Math.max(width, measureWidth(ctx, line));
  return width;
}

function fitText(
  ctx: CanvasRenderingContext2D,
  spec: TextSpec,
  textScale: number,
): FittedText | null {
  const normalized = normalizeText(spec.text);
  if (!normalized) return null;

  const desired = spec.size * textScale;
  const minSize = Math.max(8, desired * (spec.minScale ?? 0.45));
  let best: { size: number; lines: string[]; lineHeight: number } | null = null;

  const evaluate = (size: number) => {
    setFont(ctx, spec.weight, size, spec.stack);
    ctx.direction = spec.direction;
    return wrapText(ctx, normalized, spec.maxWidth);
  };

  // Largest size whose wrapped form fits the allowed line count.
  let low = minSize;
  let high = desired;
  for (let i = 0; i < 18; i += 1) {
    const mid = (low + high) / 2;
    const lines = evaluate(mid);
    if (lines.length <= spec.maxLines) {
      best = { size: mid, lines, lineHeight: mid * spec.lineHeight };
      low = mid;
    } else {
      high = mid;
    }
  }

  if (!best) {
    const lines = evaluate(minSize);
    best = { size: minSize, lines, lineHeight: minSize * spec.lineHeight };
  }

  let { size, lines, lineHeight } = best;
  if (spec.maxHeight && lines.length * lineHeight > spec.maxHeight) {
    const factor = spec.maxHeight / (lines.length * lineHeight);
    size *= factor;
    lineHeight *= factor;
    setFont(ctx, spec.weight, size, spec.stack);
    lines = wrapText(ctx, normalized, spec.maxWidth);
    while (lines.length * lineHeight > spec.maxHeight && size > 8) {
      size *= 0.94;
      lineHeight *= 0.94;
      setFont(ctx, spec.weight, size, spec.stack);
      lines = wrapText(ctx, normalized, spec.maxWidth);
    }
  }

  // If even the smallest regular size overflows, relax the line cap rather than truncating text.
  if (lines.length > spec.maxLines) {
    setFont(ctx, spec.weight, size, spec.stack);
    lines = wrapText(ctx, normalized, spec.maxWidth);
  }

  const width = widthOfLines(ctx, lines);
  return { lines, size, lineHeight, height: lines.length * lineHeight, width };
}

function layoutStack(
  ctx: CanvasRenderingContext2D,
  blocks: StackBlock[],
  startY: number,
  textScale: number,
): StackLayout {
  const items: LaidOutBlock[] = [];
  let cursor = startY;

  for (const block of blocks) {
    if (block.kind === "text") {
      const fitted = fitText(ctx, block, textScale);
      if (!fitted) continue;
      items.push({ kind: "text", block, fitted, top: cursor, height: fitted.height });
      cursor += fitted.height + block.gapAfter;
    } else if (block.kind === "rule") {
      items.push({ kind: "rule", block, top: cursor, height: block.thickness });
      cursor += block.thickness + block.gapAfter;
    } else {
      items.push({ kind: "spacer", block, top: cursor, height: block.height });
      cursor += block.height + block.gapAfter;
    }
  }

  return { items, height: cursor - startY };
}

function scaleBlocks(blocks: StackBlock[], factor: number): StackBlock[] {
  const gapFactor = 0.5 + 0.5 * factor;
  return blocks.map((block) => {
    if (block.kind === "text") {
      return { ...block, size: block.size * factor, gapAfter: block.gapAfter * gapFactor };
    }
    if (block.kind === "rule") {
      return {
        ...block,
        thickness: Math.max(1, block.thickness * gapFactor),
        gapAfter: block.gapAfter * gapFactor,
      };
    }
    return { ...block, height: block.height * gapFactor, gapAfter: block.gapAfter * gapFactor };
  });
}

function paintLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  centerY: number,
  align: TextAlign,
  direction: Direction,
  stack: string,
  weight: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.font = `${weight} ${size}px ${stack}`;
  ctx.direction = direction;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, centerY);
  ctx.restore();
}

function paintBlock(ctx: CanvasRenderingContext2D, item: LaidOutBlock): void {
  if (item.kind === "text") {
    const { block, fitted, top } = item;
    fitted.lines.forEach((line, index) => {
      const centerY = top + fitted.lineHeight * (index + 0.5);
      paintLine(
        ctx,
        line,
        block.x,
        centerY,
        block.align,
        block.direction,
        block.stack,
        block.weight,
        fitted.size,
        block.color,
      );
    });
    return;
  }

  if (item.kind === "rule") {
    const { block, top } = item;
    let x = block.x;
    if (block.align === "right") x = block.x - block.width;
    else if (block.align === "center") x = block.x - block.width / 2;
    ctx.fillStyle = block.color;
    ctx.fillRect(x, top, block.width, block.thickness);
  }
}

function paintStack(ctx: CanvasRenderingContext2D, layout: StackLayout): void {
  for (const item of layout.items) paintBlock(ctx, item);
}

function fitLineItem(
  ctx: CanvasRenderingContext2D,
  options: LineOptions,
  textScale: number,
): LaidOutText | null {
  const text = normalizeText(options.text);
  if (!text) return null;
  const spec: TextSpec = {
    text,
    size: options.size,
    weight: options.weight,
    family: options.stack,
    stack: options.stack,
    direction: options.direction,
    color: options.color,
    maxWidth: options.maxWidth,
    maxLines: options.maxLines ?? 1,
    lineHeight: options.lineHeight ?? 1.32,
    minScale: options.minScale ?? 0.5,
  };
  const fitted = fitText(ctx, spec, textScale);
  if (!fitted) return null;
  return {
    kind: "text",
    block: {
      ...spec,
      kind: "text",
      align: options.align,
      x: options.x,
      gapAfter: 0,
    },
    fitted,
    top: 0,
    height: fitted.height,
  };
}

function containSize(
  naturalWidth: number,
  naturalHeight: number,
  maxWidth: number,
  maxHeight: number,
) {
  const ratio = Math.min(maxWidth / naturalWidth, maxHeight / naturalHeight);
  return { width: naturalWidth * ratio, height: naturalHeight * ratio };
}

function resolveLogo(state: HeaderState, images: BrandImages, kind: "emblem" | "lockup") {
  if (state.logoMode === "custom" && images.custom) {
    return {
      image: images.custom,
      width: images.custom.naturalWidth,
      height: images.custom.naturalHeight,
    };
  }
  const image = kind === "lockup" ? images.officialLockup : images.emblem;
  return { image, width: image.naturalWidth, height: image.naturalHeight };
}

function addDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x, y + radius);
  ctx.lineTo(x - radius, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGoldDivider(
  ctx: CanvasRenderingContext2D,
  cx: number,
  centerY: number,
  halfSpan = 160,
): void {
  ctx.save();
  ctx.fillStyle = GOLD;
  ctx.fillRect(cx - halfSpan - 40, centerY - 0.75, 140, 1.5);
  ctx.fillRect(cx + halfSpan - 100, centerY - 0.75, 140, 1.5);
  ctx.restore();
  addDiamond(ctx, cx, centerY, 5, GOLD);
}

/* ------------------------------------------------------------------ */
/* Official layout: vector lockup + integrated regional/school lines   */
/* ------------------------------------------------------------------ */

function regionalTexts(
  state: HeaderState,
  lang: BrandLang,
): { academy: string; directorate: string } {
  if (lang === "ar") return { academy: state.academyAr, directorate: state.directorateAr };
  if (lang === "fr") return { academy: state.academyFr, directorate: state.directorateFr };
  return { academy: state.academyTif, directorate: state.directorateTif };
}

interface RegionalStyle {
  academySize: number;
  directorateSize: number;
  stack: string;
  direction: Direction;
  weights: readonly [number, number];
}

function regionalStyle(lang: BrandLang, fontStack: string): RegionalStyle {
  if (lang === "ar")
    return {
      academySize: 30,
      directorateSize: 25.5,
      stack: fontStack,
      direction: "rtl",
      weights: [700, 600],
    };
  if (lang === "fr")
    return {
      academySize: 28.5,
      directorateSize: 24,
      stack: fontStack,
      direction: "ltr",
      weights: [700, 600],
    };
  return {
    academySize: 26.5,
    directorateSize: 23.5,
    stack: TIFINAGH_FONT.stack,
    direction: "ltr",
    weights: [400, 400],
  };
}

interface OfficialAdminLayout {
  items: LaidOutText[];
  height: number;
}

function buildOfficialAdminLayout(
  ctx: CanvasRenderingContext2D,
  state: HeaderState,
  fontStack: string,
): OfficialAdminLayout {
  const languages = getLogoLanguage(state.logoLanguage).languages;
  const gap = 9;

  const twoLanguages = languages.length === 2;
  const stackForLanguage = (
    lang: BrandLang,
    x: number,
    maxWidth: number,
    align: TextAlign,
  ): { items: LaidOutText[]; height: number } => {
    const style = regionalStyle(lang, fontStack);
    const texts = regionalTexts(state, lang);
    const items: LaidOutText[] = [];
    let cursor = 0;
    const maxLines = twoLanguages ? 2 : 1;

    if (state.showAcademy) {
      const academy = fitLineItem(
        ctx,
        {
          text: texts.academy,
          size: style.academySize,
          weight: style.weights[0],
          stack: style.stack,
          direction: style.direction,
          color: REGIONAL_INK,
          align,
          x,
          maxWidth,
          maxLines,
        },
        state.textScale,
      );
      if (academy) {
        items.push({ ...academy, top: cursor });
        cursor += academy.height + gap;
      }
    }

    if (state.showDirectorate) {
      const directorate = fitLineItem(
        ctx,
        {
          text: texts.directorate,
          size: style.directorateSize,
          weight: style.weights[1],
          stack: style.stack,
          direction: style.direction,
          color: REGIONAL_SUB_INK,
          align,
          x,
          maxWidth,
          maxLines,
        },
        state.textScale,
      );
      if (directorate) {
        items.push({ ...directorate, top: cursor });
        cursor += directorate.height;
      }
    }

    return { items, height: cursor };
  };

  if (twoLanguages) {
    const [primary, secondary] = languages;
    const right = stackForLanguage(primary, 1630, 740, "right");
    const left = stackForLanguage(secondary, 70, 740, "left");
    const height = Math.max(right.height, left.height);
    return { items: [...right.items, ...left.items], height };
  }

  const single = stackForLanguage(languages[0], OFFICIAL_CANVAS_WIDTH / 2, 1540, "center");
  return single;
}

interface SchoolLine {
  text: string;
  lang: BrandLang;
}

function getSchoolLines(state: HeaderState): SchoolLine[] {
  if (!state.showSchool) return [];
  if (state.layout === "classic") {
    return state.school.trim() ? [{ text: state.school, lang: "ar" }] : [];
  }

  const languages = getLogoLanguage(state.logoLanguage).languages;
  const lines: SchoolLine[] = [];
  const primary = languages[0];

  if (primary === "ar") {
    if (state.school.trim()) lines.push({ text: state.school, lang: "ar" });
    const secondary = languages[1];
    if (secondary === "fr" && state.schoolFr.trim())
      lines.push({ text: state.schoolFr, lang: "fr" });
    if (secondary === "am" && state.schoolTif.trim())
      lines.push({ text: state.schoolTif, lang: "am" });
    return lines;
  }

  if (primary === "fr") {
    const text = state.schoolFr.trim() || state.school.trim();
    if (text) lines.push({ text, lang: "fr" });
    return lines;
  }

  const text = state.schoolTif.trim() || state.school.trim();
  if (text) lines.push({ text, lang: "am" });
  return lines;
}

interface OfficialSchoolLayout {
  items: LaidOutText[];
  height: number;
  primaryHeight: number;
}

function buildOfficialSchoolLayout(
  ctx: CanvasRenderingContext2D,
  state: HeaderState,
  fontStack: string,
): OfficialSchoolLayout {
  const lines = getSchoolLines(state);
  if (lines.length === 0) return { items: [], height: 0, primaryHeight: 0 };

  const items: LaidOutText[] = [];
  let cursor = 0;
  let primaryHeight = 0;

  lines.forEach((line, index) => {
    const isPrimary = index === 0;
    const isTif = line.lang === "am";
    const stack = isTif ? TIFINAGH_FONT.stack : fontStack;
    const fittedItem = fitLineItem(
      ctx,
      {
        text: line.text,
        size: isPrimary ? 37 : 26,
        weight: isTif ? 400 : isPrimary ? 700 : 600,
        stack,
        direction: line.lang === "ar" ? "rtl" : "ltr",
        color: isPrimary ? GREEN_DEEP : "#405046",
        align: "center",
        x: OFFICIAL_CANVAS_WIDTH / 2,
        maxWidth: isPrimary ? 1480 : 1320,
        lineHeight: 1.28,
        minScale: 0.42,
      },
      state.textScale,
    );
    if (!fittedItem) return;
    items.push({ ...fittedItem, top: cursor });
    if (isPrimary) primaryHeight = fittedItem.height;
    cursor += fittedItem.height + (isPrimary && lines.length > 1 ? 2 : 0);
  });

  return { items, height: cursor, primaryHeight };
}

function drawOfficial(
  ctx: CanvasRenderingContext2D,
  state: HeaderState,
  images: BrandImages,
): void {
  const font = getHeaderFont("cairo");
  const board = BOARDS[getBoardKey(state)];
  const height = board.baseHeight;
  const cx = OFFICIAL_CANVAS_WIDTH / 2;
  const isSquare = state.officialShape === "square";

  const logo = resolveLogo(state, images, "lockup");
  const maxW = Math.min((isSquare ? 560 : 1160) * state.logoScale, isSquare ? 680 : 1320);
  const maxH = Math.min((isSquare ? 400 : 252) * state.logoScale, isSquare ? 420 : 280);
  const fitted = containSize(logo.width, logo.height, maxW, maxH);
  let logoW = fitted.width;
  let logoH = fitted.height;

  const admin = buildOfficialAdminLayout(ctx, state, font.stack);
  const school = buildOfficialSchoolLayout(ctx, state, font.stack);
  const hasAdmin = admin.items.length > 0;
  const hasSchool = school.items.length > 0;

  const GAP_LOGO_ADMIN = 22;
  const GAP_ADMIN_SCHOOL = 34;

  let total = logoH;
  if (hasAdmin) total += GAP_LOGO_ADMIN + admin.height;
  if (hasSchool) total += (hasAdmin ? GAP_ADMIN_SCHOOL : 26) + school.height;

  const maxTotal = height - 28;
  if (total > maxTotal && logoH > 120) {
    const cut = Math.min(total - maxTotal, logoH - 120);
    logoH -= cut;
    logoW = logoH * (fitted.width / fitted.height);
    total = maxTotal;
  }

  let y = Math.max(14, (height - total) / 2);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(logo.image, cx - logoW / 2, y, logoW, logoH);
  ctx.restore();
  y += logoH;

  if (hasAdmin) {
    y += GAP_LOGO_ADMIN;
    ctx.save();
    ctx.translate(0, y);
    paintStack(ctx, { items: admin.items, height: admin.height });
    ctx.restore();
    y += admin.height;
  }

  if (hasSchool) {
    if (hasAdmin) {
      drawGoldDivider(ctx, cx, y + 16 + 4);
      y += GAP_ADMIN_SCHOOL;
    } else {
      y += 26;
    }
    ctx.save();
    ctx.translate(0, y);
    paintStack(ctx, { items: school.items, height: school.height });
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Classic layout: centred emblem with Arabic + Tifinagh columns      */
/* ------------------------------------------------------------------ */

function drawClassic(ctx: CanvasRenderingContext2D, state: HeaderState, images: BrandImages): void {
  const font = getHeaderFont(state.fontKey);
  const typeScale = font.visualScale;
  const cx = CLASSIC_CANVAS_WIDTH / 2;

  // 1. Central emblem (vector by default, or uploaded logo).
  const logo = resolveLogo(state, images, "emblem");
  const isCustom = state.logoMode === "custom" && Boolean(images.custom);
  const maxW = Math.min((isCustom ? 250 : 176) * state.logoScale, 330);
  const maxH = Math.min((isCustom ? 162 : 168) * state.logoScale, 200);
  const fittedLogo = containSize(logo.width, logo.height, maxW, maxH);
  const logoTop = Math.max(8, 104 - fittedLogo.height / 2);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    logo.image,
    cx - fittedLogo.width / 2,
    logoTop,
    fittedLogo.width,
    fittedLogo.height,
  );
  ctx.restore();

  // 2. Two bilingual columns (Arabic right, Tifinagh left).
  const columnWidth = 590;
  const rightX = 1614;
  const leftX = 86;
  const startY = 28;
  const columnBudget = 196;

  const rightBlocks: StackBlock[] = [
    {
      kind: "text",
      text: MINISTRY.countryAr,
      size: 25 * typeScale,
      weight: 700,
      family: font.stack,
      stack: font.stack,
      direction: "rtl",
      color: INK,
      maxWidth: columnWidth,
      maxLines: 1,
      lineHeight: 1.22,
      align: "right",
      x: rightX,
      gapAfter: 6,
    },
    {
      kind: "rule",
      width: 250,
      thickness: 2,
      color: GOLD,
      align: "right",
      x: rightX,
      gapAfter: 9,
    },
    {
      kind: "text",
      text: MINISTRY.ministryAr,
      size: 18 * typeScale,
      weight: 500,
      family: font.stack,
      stack: font.stack,
      direction: "rtl",
      color: INK_SOFT,
      maxWidth: columnWidth,
      maxLines: 2,
      lineHeight: 1.44,
      align: "right",
      x: rightX,
      gapAfter: 7,
    },
  ];
  if (state.showAcademy) {
    rightBlocks.push({
      kind: "text",
      text: state.academyAr,
      size: 21 * typeScale,
      weight: 700,
      family: font.stack,
      stack: font.stack,
      direction: "rtl",
      color: GREEN_DEEP,
      maxWidth: columnWidth,
      maxLines: 2,
      lineHeight: 1.36,
      align: "right",
      x: rightX,
      gapAfter: 3,
    });
  }
  if (state.showDirectorate) {
    rightBlocks.push({
      kind: "text",
      text: state.directorateAr,
      size: 19 * typeScale,
      weight: 500,
      family: font.stack,
      stack: font.stack,
      direction: "rtl",
      color: INK_SOFT,
      maxWidth: columnWidth,
      maxLines: 2,
      lineHeight: 1.36,
      align: "right",
      x: rightX,
      gapAfter: 0,
    });
  }

  const leftBlocks: StackBlock[] = [
    {
      kind: "text",
      text: MINISTRY.countryTif,
      size: 23,
      weight: 400,
      family: TIFINAGH_FONT.stack,
      stack: TIFINAGH_FONT.stack,
      direction: "ltr",
      color: INK,
      maxWidth: columnWidth,
      maxLines: 1,
      lineHeight: 1.3,
      align: "left",
      x: leftX,
      gapAfter: 6,
    },
    {
      kind: "rule",
      width: 255,
      thickness: 2,
      color: GOLD,
      align: "left",
      x: leftX,
      gapAfter: 9,
    },
    {
      kind: "text",
      text: MINISTRY.ministryTif,
      size: 18,
      weight: 400,
      family: TIFINAGH_FONT.stack,
      stack: TIFINAGH_FONT.stack,
      direction: "ltr",
      color: INK_SOFT,
      maxWidth: columnWidth,
      maxLines: 2,
      lineHeight: 1.45,
      align: "left",
      x: leftX,
      gapAfter: 7,
    },
  ];
  if (state.showAcademy && normalizeText(state.academyTif)) {
    leftBlocks.push({
      kind: "text",
      text: state.academyTif,
      size: 19.5,
      weight: 400,
      family: TIFINAGH_FONT.stack,
      stack: TIFINAGH_FONT.stack,
      direction: "ltr",
      color: GREEN_DEEP,
      maxWidth: columnWidth,
      maxLines: 2,
      lineHeight: 1.38,
      align: "left",
      x: leftX,
      gapAfter: 3,
    });
  }
  if (state.showDirectorate && normalizeText(state.directorateTif)) {
    leftBlocks.push({
      kind: "text",
      text: state.directorateTif,
      size: 18.5,
      weight: 400,
      family: TIFINAGH_FONT.stack,
      stack: TIFINAGH_FONT.stack,
      direction: "ltr",
      color: INK_SOFT,
      maxWidth: columnWidth,
      maxLines: 2,
      lineHeight: 1.38,
      align: "left",
      x: leftX,
      gapAfter: 0,
    });
  }

  let rightLayout = layoutStack(ctx, rightBlocks, startY, state.textScale);
  let leftLayout = layoutStack(ctx, leftBlocks, startY, state.textScale);
  const tallest = Math.max(rightLayout.height, leftLayout.height);
  if (tallest > columnBudget) {
    const factor = Math.max(0.55, (columnBudget / tallest) * 0.98);
    rightLayout = layoutStack(ctx, scaleBlocks(rightBlocks, factor), startY, state.textScale);
    leftLayout = layoutStack(ctx, scaleBlocks(leftBlocks, factor), startY, state.textScale);
  }
  paintStack(ctx, rightLayout);
  paintStack(ctx, leftLayout);

  // 3. School name, centred under the emblem.
  const schoolLines = getSchoolLines(state);
  if (schoolLines.length === 0) return;
  const schoolItem = fitLineItem(
    ctx,
    {
      text: schoolLines[0].text,
      size: 34 * typeScale,
      weight: 700,
      stack: font.stack,
      direction: "rtl",
      color: GREEN_DEEP,
      align: "center",
      x: cx,
      maxWidth: 1450,
      lineHeight: 1.25,
      minScale: 0.45,
    },
    state.textScale,
  );
  if (!schoolItem) return;
  const top = 242 + Math.max(0, (44 - schoolItem.height) / 2);
  paintBlock(ctx, { ...schoolItem, top });
}

/* ------------------------------------------------------------------ */
/* Public drawing + export API                                        */
/* ------------------------------------------------------------------ */

export interface DrawOptions {
  /** JPEG cannot carry alpha, so export forces a white sheet. */
  forceOpaque?: boolean;
}

export function drawHeader(
  ctx: CanvasRenderingContext2D,
  state: HeaderState,
  images: BrandImages,
  options: DrawOptions = {},
): void {
  const { width, height } = state;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, width, height);

  const opaque = options.forceOpaque || !state.transparent;
  if (opaque) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, width, height);
  }

  const geometry = computeGeometry(width, height, getBoardKey(state));
  ctx.save();
  ctx.translate(geometry.offsetX, geometry.offsetY);
  ctx.scale(geometry.scale, geometry.scale);

  if (state.layout === "official") drawOfficial(ctx, state, images);
  else drawClassic(ctx, state, images);

  ctx.restore();
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("تعذّر إنشاء الصورة."));
      },
      type,
      quality,
    );
  });
}

export async function renderHeaderBlob(
  state: HeaderState,
  images: BrandImages,
  format: "png" | "jpg",
): Promise<Blob> {
  await ensureHeaderFonts(getActiveFontKey(state));
  const canvas = document.createElement("canvas");
  canvas.width = state.width;
  canvas.height = state.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("متصفحك لا يدعم الرسم بالـ Canvas.");

  drawHeader(ctx, state, images, { forceOpaque: format === "jpg" });
  return canvasToBlob(
    canvas,
    format === "png" ? "image/png" : "image/jpeg",
    format === "jpg" ? 0.94 : undefined,
  );
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function canCopyImageToClipboard(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.clipboard !== "undefined" &&
    typeof navigator.clipboard.write === "function" &&
    typeof ClipboardItem !== "undefined"
  );
}

export async function copyPngToClipboard(blob: Blob): Promise<void> {
  if (!canCopyImageToClipboard()) {
    throw new Error("هذا المتصفح لا يدعم نسخ الصور إلى الحافظة. استعمل زر التنزيل بدلًا من ذلك.");
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}
