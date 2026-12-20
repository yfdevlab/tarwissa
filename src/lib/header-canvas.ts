import emblemUrl from "../assets/brand/emblem.webp";
import lockupUrl from "../assets/brand/lockup.webp";
import { MINISTRY, TIFINAGH_FONT, getHeaderFont } from "../data/ministry";
import { computeGeometry, type HeaderState, type LayoutMode } from "./header-config";

const INK = "#17231c";
const INK_SOFT = "#3a463f";
const GREEN = "#0e4a31";
const GREEN_DEEP = "#0b3d29";
const GOLD = "#b48a45";
const PAPER = "#ffffff";

const OFFICIAL_WIDTH = 1700;
const CLASSIC_WIDTH = 1700;

export interface BrandImages {
  lockup: HTMLImageElement;
  emblem: HTMLImageElement;
  custom: HTMLImageElement | null;
}

export const BRAND_SOURCES = {
  lockup: lockupUrl,
  emblem: emblemUrl,
} as const;

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("تعذّر تحميل الصورة."));
    image.src = src;
  });
}

export async function loadBrandImages(): Promise<{
  lockup: HTMLImageElement;
  emblem: HTMLImageElement;
}> {
  const [lockup, emblem] = await Promise.all([
    loadImage(BRAND_SOURCES.lockup),
    loadImage(BRAND_SOURCES.emblem),
  ]);
  return { lockup, emblem };
}

const loadedFonts = new Map<string, Promise<void>>();

/** Canvas silently falls back to a system font if a face is not ready yet. */
export function ensureHeaderFonts(fontKey: HeaderState["fontKey"]): Promise<void> {
  const cached = loadedFonts.get(fontKey);
  if (cached) return cached;

  const font = getHeaderFont(fontKey);
  const task = (async () => {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    const arabicSample = "المملكة المغربية وزارة التربية الوطنية";
    const tifinaghSample = "ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ";
    await Promise.all([
      document.fonts.load(`500 32px "${font.family}"`, arabicSample),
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
  maxWidth: number;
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
  maxHeight?: number;
}

interface SpacerBlock {
  kind: "spacer";
  height: number;
  gapAfter: number;
  maxHeight?: number;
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
    // Keep the height guarantee even if re-wrapping added a line.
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
      return {
        ...block,
        size: block.size * factor,
        gapAfter: block.gapAfter * gapFactor,
        maxHeight: block.maxHeight ? block.maxHeight * factor : undefined,
      };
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
  family: string,
  weight: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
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
  const image = kind === "lockup" ? images.lockup : images.emblem;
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

function drawOfficial(
  ctx: CanvasRenderingContext2D,
  state: HeaderState,
  images: BrandImages,
): void {
  const font = getHeaderFont(state.fontKey);
  const typeScale = font.visualScale;
  const cx = OFFICIAL_WIDTH / 2;

  // 1. Brand lockup (official artwork by default, user upload when custom).
  const logo = resolveLogo(state, images, "lockup");
  const isCustom = state.logoMode === "custom" && Boolean(images.custom);
  const maxW = Math.min((isCustom ? 1000 : 1040) * state.logoScale, 1420);
  const maxH = Math.min((isCustom ? 200 : 226) * state.logoScale, 254);
  const fittedLogo = containSize(logo.width, logo.height, maxW, maxH);
  const logoTop = Math.max(8, 134 - fittedLogo.height / 2);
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

  // 2. Academy + directorate, Arabic on the right and Tifinagh on the left.
  const tifLines = [state.academyTif, state.directorateTif];
  const hasTif = tifLines.some((line) => normalizeText(line).length > 0);
  const columnWidth = 680;
  const arSpecs = [
    {
      text: state.academyAr,
      size: 26 * typeScale,
      weight: 700,
      color: INK,
      gapAfter: 8,
      maxLines: 1,
    },
    {
      text: state.directorateAr,
      size: 23 * typeScale,
      weight: 500,
      color: INK_SOFT,
      gapAfter: 0,
      maxLines: 1,
    },
  ];
  const tifSpecs = [
    {
      text: state.academyTif,
      size: 22.5,
      weight: 400,
      color: GREEN_DEEP,
      gapAfter: 7,
      maxLines: 1,
    },
    {
      text: state.directorateTif,
      size: 21.5,
      weight: 400,
      color: "#2c3831",
      gapAfter: 0,
      maxLines: 1,
    },
  ];

  const buildColumn = (
    specs: typeof arSpecs,
    align: "left" | "right" | "center",
    x: number,
    width: number,
    direction: Direction,
    stack: string,
  ): TextBlock[] =>
    specs.map((spec) => ({
      kind: "text" as const,
      ...spec,
      family: stack,
      stack,
      direction,
      maxWidth: width,
      maxHeight: 46,
      lineHeight: 1.32,
      minScale: 0.55,
      align,
      x,
    }));

  const rowTop = 270;
  const rowHeight = 92;

  if (hasTif) {
    const arBlocks = buildColumn(arSpecs, "right", 1622, columnWidth, "rtl", font.stack);
    const tifBlocks = buildColumn(tifSpecs, "left", 78, columnWidth, "ltr", TIFINAGH_FONT.stack);
    const arLayout = layoutStack(ctx, arBlocks, 0, state.textScale);
    const tifLayout = layoutStack(ctx, tifBlocks, 0, state.textScale);
    const shiftAr = rowTop + Math.max(0, (rowHeight - arLayout.height) / 2);
    const shiftTif = rowTop + Math.max(0, (rowHeight - tifLayout.height) / 2);
    const arShifted = layoutStack(ctx, arBlocks, shiftAr, state.textScale);
    const tifShifted = layoutStack(ctx, tifBlocks, shiftTif, state.textScale);
    paintStack(ctx, arShifted);
    paintStack(ctx, tifShifted);
  } else {
    const centered = buildColumn(arSpecs, "center", cx, 1480, "rtl", font.stack);
    const probe = layoutStack(ctx, centered, 0, state.textScale);
    const startY = rowTop + Math.max(0, (rowHeight - probe.height) / 2);
    paintStack(ctx, layoutStack(ctx, centered, startY, state.textScale));
  }

  // 3. Ornamental rule + school name.
  if (!state.showSchool || !normalizeText(state.school)) return;

  const ruleY = 372;
  ctx.save();
  ctx.fillStyle = GOLD;
  ctx.fillRect(600, ruleY - 0.75, 218, 1.5);
  ctx.fillRect(882, ruleY - 0.75, 218, 1.5);
  ctx.restore();
  addDiamond(ctx, cx, ruleY, 5, GOLD);

  const schoolSpec: TextSpec = {
    text: state.school,
    size: 36 * typeScale,
    weight: 700,
    family: font.stack,
    stack: font.stack,
    direction: "rtl",
    color: GREEN,
    maxWidth: 1420,
    maxLines: 1,
    lineHeight: 1.28,
    minScale: 0.45,
  };
  const fitted = fitText(ctx, schoolSpec, state.textScale);
  if (!fitted) return;
  const centerTop = 376;
  const centerHeight = 52;
  const top = centerTop + (centerHeight - fitted.height) / 2;
  paintBlock(ctx, {
    kind: "text",
    block: {
      kind: "text",
      ...schoolSpec,
      align: "center",
      x: cx,
      gapAfter: 0,
    },
    fitted,
    top,
    height: fitted.height,
  });
}

function drawClassic(ctx: CanvasRenderingContext2D, state: HeaderState, images: BrandImages): void {
  const font = getHeaderFont(state.fontKey);
  const typeScale = font.visualScale;
  const cx = CLASSIC_WIDTH / 2;

  // 1. Central emblem (or uploaded logo).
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

  // 2. Two bilingual columns.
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
  ];
  rightBlocks.push(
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
    {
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
    },
    {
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
    },
  );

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
  ];
  leftBlocks.push(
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
  );
  if (normalizeText(state.academyTif)) {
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
  if (normalizeText(state.directorateTif)) {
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
  if (!state.showSchool) return;
  const schoolSpec: TextSpec = {
    text: state.school,
    size: 34 * typeScale,
    weight: 700,
    family: font.stack,
    stack: font.stack,
    direction: "rtl",
    color: GREEN_DEEP,
    maxWidth: 1450,
    maxLines: 1,
    lineHeight: 1.25,
    minScale: 0.45,
  };
  const fitted = fitText(ctx, schoolSpec, state.textScale);
  if (!fitted) return;
  const top = 242 + Math.max(0, (44 - fitted.height) / 2);
  paintBlock(ctx, {
    kind: "text",
    block: {
      kind: "text",
      ...schoolSpec,
      align: "center",
      x: cx,
      gapAfter: 0,
    },
    fitted,
    top,
    height: fitted.height,
  });
}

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

  const geometry = computeGeometry(width, height, state.layout);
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
  await ensureHeaderFonts(state.fontKey);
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

export type CanvasLayoutMode = LayoutMode;
