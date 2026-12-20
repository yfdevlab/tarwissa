import { getLogoLanguage, type BrandLang } from "../brand/languages";
import { getOfficialLockupLayout } from "../brand/lockups";
import { OFFICIAL_FONT, TIFINAGH_FONT } from "../data/ministry";
import { BOARDS, getCanvasSize, isLogoOnly, type HeaderState } from "./header-config";

const GREEN_DEEP = "#0b3d29";
const GOLD = "#ad854d";
const PAPER = "#ffffff";
const REGIONAL_INK = "#0b0b0b";
const REGIONAL_SUB_INK = "#262626";

const CANVAS_WIDTH = 1700;

export interface BrandImages {
  officialLockup: HTMLImageElement;
}

let fontsPromise: Promise<void> | null = null;

/** Canvas silently falls back to a system font if a face is not ready yet. */
export function ensureHeaderFonts(): Promise<void> {
  if (fontsPromise) return fontsPromise;

  fontsPromise = (async () => {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    const arabicSample = "المملكة المغربية وزارة التربية الوطنية";
    const tifinaghSample = "ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ";
    await Promise.all([
      document.fonts.load(`500 32px "${OFFICIAL_FONT.family}"`, arabicSample),
      document.fonts.load(`600 32px "${OFFICIAL_FONT.family}"`, arabicSample),
      document.fonts.load(`700 32px "${OFFICIAL_FONT.family}"`, arabicSample),
      document.fonts.load(`400 24px "${TIFINAGH_FONT.family}"`, tifinaghSample),
    ]);
  })();

  return fontsPromise;
}

type Direction = "rtl" | "ltr";
type TextAlign = "left" | "right" | "center";

interface TextSpec {
  text: string;
  /** Font size in artboard pixels, before textScale. */
  size: number;
  weight: number;
  stack: string;
  direction: Direction;
  color: string;
  maxWidth: number;
  maxLines: number;
  lineHeight: number;
  minScale?: number;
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

interface LaidOutText {
  kind: "text";
  block: TextBlock;
  fitted: FittedText;
  top: number;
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

  const { size, lines, lineHeight } = best;
  const width = widthOfLines(ctx, lines);
  return { lines, size, lineHeight, height: lines.length * lineHeight, width };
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

function paintBlock(ctx: CanvasRenderingContext2D, item: LaidOutText): void {
  const { block, fitted, top } = item;
  ctx.save();
  ctx.fillStyle = block.color;
  ctx.direction = block.direction;
  ctx.textAlign = block.align;
  ctx.textBaseline = "middle";
  ctx.font = `${block.weight} ${fitted.size}px ${block.stack}`;
  fitted.lines.forEach((line, index) => {
    ctx.fillText(line, block.x, top + fitted.lineHeight * (index + 0.5));
  });
  ctx.restore();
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
  halfSpan: number,
): void {
  ctx.save();
  ctx.fillStyle = GOLD;
  ctx.fillRect(cx - halfSpan - 40, centerY - 0.75, 140, 1.5);
  ctx.fillRect(cx + halfSpan - 100, centerY - 0.75, 140, 1.5);
  ctx.restore();
  addDiamond(ctx, cx, centerY, 5, GOLD);
}

/* ------------------------------------------------------------------ */
/* Official header: vector lockup + integrated regional/school lines   */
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

function regionalStyle(lang: BrandLang, square: boolean): RegionalStyle {
  const boost = square ? 1.07 : 1;
  if (lang === "ar") {
    return {
      academySize: 28 * boost,
      directorateSize: 23.5 * boost,
      stack: OFFICIAL_FONT.stack,
      direction: "rtl",
      weights: [700, 500],
    };
  }
  if (lang === "fr") {
    return {
      academySize: 26.5 * boost,
      directorateSize: 22 * boost,
      stack: OFFICIAL_FONT.stack,
      direction: "ltr",
      weights: [700, 500],
    };
  }
  return {
    academySize: 25.5 * boost,
    directorateSize: 22.5 * boost,
    stack: TIFINAGH_FONT.stack,
    direction: "ltr",
    weights: [400, 400],
  };
}

interface OfficialAdminLayout {
  items: LaidOutText[];
  height: number;
}

interface AdminLockupBox {
  width: number;
  columns: { lang: BrandLang; x: number; width: number }[];
}

function buildOfficialAdminLayout(
  ctx: CanvasRenderingContext2D,
  state: HeaderState,
  square: boolean,
  layoutScale: number,
  lockup?: AdminLockupBox,
): OfficialAdminLayout {
  const languages = getLogoLanguage(state.logoLanguage).languages;
  const gap = 9 * layoutScale;

  const twoLanguages = languages.length === 2;
  const stackForLanguage = (
    lang: BrandLang,
    x: number,
    maxWidth: number,
    align: TextAlign,
  ): { items: LaidOutText[]; height: number } => {
    const style = regionalStyle(lang, square);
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
        layoutScale,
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
        layoutScale,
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
    const primaryBox = lockup?.columns.find((column) => column.lang === primary);
    const secondaryBox = lockup?.columns.find((column) => column.lang === secondary);
    if (primaryBox && secondaryBox) {
      const right = stackForLanguage(
        primary,
        primaryBox.x + primaryBox.width,
        primaryBox.width,
        "right",
      );
      const left = stackForLanguage(secondary, secondaryBox.x, secondaryBox.width, "left");
      const height = Math.max(right.height, left.height);
      return { items: [...right.items, ...left.items], height };
    }
    const right = stackForLanguage(primary, 1630, 740, "right");
    const left = stackForLanguage(secondary, 70, 740, "left");
    const height = Math.max(right.height, left.height);
    return { items: [...right.items, ...left.items], height };
  }

  const maxWidth = lockup ? Math.min(1540, lockup.width) : 1540;
  return stackForLanguage(languages[0], CANVAS_WIDTH / 2, maxWidth, "center");
}

interface SchoolLine {
  text: string;
  lang: BrandLang;
}

function getSchoolLines(state: HeaderState): SchoolLine[] {
  if (!state.showSchool) return [];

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
}

function buildOfficialSchoolLayout(
  ctx: CanvasRenderingContext2D,
  state: HeaderState,
  square: boolean,
  layoutScale: number,
): OfficialSchoolLayout {
  const lines = getSchoolLines(state);
  if (lines.length === 0) return { items: [], height: 0 };

  const items: LaidOutText[] = [];
  let cursor = 0;

  lines.forEach((line, index) => {
    const isPrimary = index === 0;
    const isTif = line.lang === "am";
    const fittedItem = fitLineItem(
      ctx,
      {
        text: line.text,
        size: isPrimary ? (square ? 40 : 37) : square ? 28 : 26,
        weight: isTif ? 400 : isPrimary ? 700 : 600,
        stack: isTif ? TIFINAGH_FONT.stack : OFFICIAL_FONT.stack,
        direction: line.lang === "ar" ? "rtl" : "ltr",
        color: isPrimary ? GREEN_DEEP : "#405046",
        align: "center",
        x: CANVAS_WIDTH / 2,
        maxWidth: isPrimary ? 1480 : 1320,
        lineHeight: 1.28,
        minScale: 0.42,
      },
      layoutScale,
    );
    if (!fittedItem) return;
    items.push({ ...fittedItem, top: cursor });
    cursor += fittedItem.height + (isPrimary && lines.length > 1 ? 2 * layoutScale : 0);
  });

  return { items, height: cursor };
}

function drawOfficial(
  ctx: CanvasRenderingContext2D,
  state: HeaderState,
  images: BrandImages,
): void {
  const square = state.mode === "square";
  const board = BOARDS[state.mode];
  const height = board.baseHeight;
  const cx = CANVAS_WIDTH / 2;
  const logo = images.officialLockup;
  const maxTotal = height - 28;

  const gapLogoAdminBase = square ? 30 : 4;
  const gapAdminSchoolBase = square ? 42 : 34;
  const gapNoAdminSchoolBase = square ? 32 : 26;

  const measure = (scale: number) => {
    const maxW = square
      ? Math.min(560 * scale, 680)
      : state.mode === "wide"
        ? Math.min(1560 * scale, 1660)
        : Math.min(1160 * scale, 1400);
    const maxH = square ? Math.min(400 * scale, 420) : Math.min(252 * scale, 280);
    const fitted = containSize(logo.naturalWidth, logo.naturalHeight, maxW, maxH);
    const lockupLayout = getOfficialLockupLayout({
      shape: state.mode,
      language: state.logoLanguage,
      showCountry: state.showCountry,
      emblemScale: state.emblemScale,
    });
    const logoLeft = cx - fitted.width / 2;
    const lockupBox: AdminLockupBox | undefined = square
      ? undefined
      : {
          width: fitted.width,
          columns: lockupLayout.columns.map((column) => ({
            lang: column.lang,
            x: logoLeft + (column.x / lockupLayout.width) * fitted.width,
            width: (column.width / lockupLayout.width) * fitted.width,
          })),
        };
    const admin = buildOfficialAdminLayout(ctx, state, square, scale, lockupBox);
    const school = buildOfficialSchoolLayout(ctx, state, square, scale);
    const hasAdmin = admin.items.length > 0;
    const hasSchool = school.items.length > 0;
    const gapLogoAdmin = gapLogoAdminBase * scale;
    const gapAdminSchool = gapAdminSchoolBase * scale;
    const gapNoAdminSchool = gapNoAdminSchoolBase * scale;

    let total = fitted.height;
    if (hasAdmin) total += gapLogoAdmin + admin.height;
    if (hasSchool) total += (hasAdmin ? gapAdminSchool : gapNoAdminSchool) + school.height;

    return {
      logoW: fitted.width,
      logoH: fitted.height,
      ratio: fitted.width / fitted.height,
      admin,
      school,
      hasAdmin,
      hasSchool,
      gapLogoAdmin,
      gapAdminSchool,
      gapNoAdminSchool,
      total,
    };
  };

  let layout = measure(state.textScale);
  for (let attempt = 0; attempt < 4 && layout.total > maxTotal; attempt += 1) {
    const fittedScale = state.textScale * (maxTotal / layout.total) ** (attempt + 1);
    layout = measure(fittedScale);
  }
  if (layout.total > maxTotal && layout.logoH > 120) {
    const cut = Math.min(layout.total - maxTotal, layout.logoH - 120);
    layout.logoH -= cut;
    layout.logoW = layout.logoH * layout.ratio;
    layout.total = maxTotal;
  }

  let y = Math.max(14, (height - layout.total) / 2);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(logo, cx - layout.logoW / 2, y, layout.logoW, layout.logoH);
  ctx.restore();
  y += layout.logoH;

  if (layout.hasAdmin) {
    y += layout.gapLogoAdmin;
    ctx.save();
    ctx.translate(0, y);
    for (const item of layout.admin.items) paintBlock(ctx, item);
    ctx.restore();
    y += layout.admin.height;
  }

  if (layout.hasSchool) {
    if (layout.hasAdmin) {
      drawGoldDivider(ctx, cx, y + 16 + 4, square ? 180 : 160);
      y += layout.gapAdminSchool;
    } else {
      y += layout.gapNoAdminSchool;
    }
    ctx.save();
    ctx.translate(0, y);
    for (const item of layout.school.items) paintBlock(ctx, item);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Public drawing + export API                                        */
/* ------------------------------------------------------------------ */

export function drawHeader(
  ctx: CanvasRenderingContext2D,
  state: HeaderState,
  images: BrandImages,
): void {
  const { width, height } = getCanvasSize(state);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);

  if (isLogoOnly(state)) {
    const logo = images.officialLockup;
    const margin = width * 0.045;
    const scale = Math.min(1, state.textScale);
    const fitted = containSize(
      logo.naturalWidth,
      logo.naturalHeight,
      (width - margin * 2) * scale,
      (height - margin * 2) * scale,
    );
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      logo,
      (width - fitted.width) / 2,
      (height - fitted.height) / 2,
      fitted.width,
      fitted.height,
    );
    ctx.restore();
    return;
  }

  const board = BOARDS[state.mode];
  const referenceHeight = height / state.textScale;
  const scale = Math.min(width / board.baseWidth, referenceHeight / board.baseHeight);
  const offsetX = (width - board.baseWidth * scale) / 2;
  const offsetY = (height - board.baseHeight * scale) / 2;
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  drawOfficial(ctx, state, images);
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
  await ensureHeaderFonts();
  const canvas = document.createElement("canvas");
  const { width, height } = getCanvasSize(state);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("متصفحك لا يدعم الرسم بالـ Canvas.");

  drawHeader(ctx, state, images);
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
