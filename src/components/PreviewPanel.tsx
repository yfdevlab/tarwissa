import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Region } from "../data/education";
import { getBoard, getCanvasSize, type HeaderState } from "../lib/header-config";
import { drawHeader, ensureHeaderFonts, type BrandImages } from "../lib/header-canvas";
import {
  AlertIcon,
  CopyIcon,
  DownloadIcon,
  FileTextIcon,
  RotateIcon,
  ShieldIcon,
  SpinnerIcon,
} from "./Icons";

export type ExportKind = "png" | "jpg" | "copy" | "docx";

interface PreviewPanelProps {
  state: HeaderState;
  region: Region;
  images: BrandImages | null;
  errorMessage: string | null;
  loadingMessage: string;
  busy: ExportKind | null;
  onExport: (format: "png" | "jpg") => void;
  onCopy: () => void;
  onExportDocx: () => void;
  onRetry: () => void;
}

export function PreviewPanel({
  state,
  region,
  images,
  errorMessage,
  loadingMessage,
  busy,
  onExport,
  onCopy,
  onExportDocx,
  onRetry,
}: PreviewPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [drawError, setDrawError] = useState<string | null>(null);
  const canvasSize = getCanvasSize(state);
  const previewRatio = canvasSize.width / canvasSize.height;

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const center = () => {
      const overflow = scroller.scrollWidth - scroller.clientWidth;
      scroller.scrollLeft = overflow > 0 ? overflow / 2 : 0;
    };
    center();
    const observer = new ResizeObserver(center);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [canvasSize.width, canvasSize.height, state.mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !images) return;
    let cancelled = false;

    const paint = async () => {
      try {
        await ensureHeaderFonts();
        if (cancelled) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("متصفحك لا يدعم الرسم بالـ Canvas.");
        const size = getCanvasSize(state);
        if (canvas.width !== size.width) canvas.width = size.width;
        if (canvas.height !== size.height) canvas.height = size.height;
        drawHeader(ctx, state, images);
        if (!cancelled) setDrawError(null);
      } catch (error) {
        if (!cancelled) {
          setDrawError(error instanceof Error ? error.message : "تعذّر رسم المعاينة.");
        }
      }
    };

    void paint();
    return () => {
      cancelled = true;
    };
  }, [state, images]);

  const exporting = busy !== null;
  const overlayMessage = errorMessage
    ? errorMessage
    : drawError
      ? drawError
      : !images
        ? loadingMessage
        : null;
  const overlayIsError = Boolean(errorMessage || drawError);
  const controlsDisabled = exporting || !images || Boolean(errorMessage) || Boolean(drawError);
  const board = getBoard(state);

  return (
    <section className="preview-panel" aria-label="معاينة الترويسة والتصدير">
      <div className="preview-head">
        <div>
          <h2 className="preview-title">
            <span className="live-dot" aria-hidden="true" />
            المعاينة المباشرة
          </h2>
          <p className="preview-sub">
            تتحدّث تلقائيًا؛ الإطار المتقطّع يوضّح حدود الصورة النهائية ولا يُصدَّر.
          </p>
        </div>
        <div className="preview-meta" aria-label="معلومات الملف">
          <span className="meta-chip" dir="ltr">
            {canvasSize.width} × {canvasSize.height} px
          </span>
          <span className="meta-chip meta-chip--accent">{board.shortLabel}</span>
        </div>
      </div>

      <div className={`canvas-stage ${state.transparent ? "is-transparent" : ""}`}>
        <div className="canvas-scroll" ref={scrollRef}>
          <div className="document-sheet">
            <div
              className={`canvas-paper ${previewRatio >= 1.5 ? "is-wide" : "is-tall"}`}
              style={
                {
                  aspectRatio: `${canvasSize.width} / ${canvasSize.height}`,
                  "--preview-ratio": previewRatio,
                } as CSSProperties
              }
            >
              <canvas
                ref={canvasRef}
                width={canvasSize.width}
                height={canvasSize.height}
                role="img"
                aria-label={`معاينة ترويسة ${state.school.trim() || `جهة ${region.nameAr}`}`}
              />
            </div>
            <div className="mock-doc-body" aria-hidden="true">
              <div className="mock-meta-row">
                <span className="mock-bar" />
                <span className="mock-bar" />
              </div>
              <div className="mock-title-bar" />
              <div className="mock-line" />
              <div className="mock-line" />
              <div className="mock-line med" />
              <div className="mock-line short-mid" />
            </div>
          </div>
        </div>

        {overlayMessage ? (
          <div className="canvas-overlay" role="status">
            {overlayIsError ? (
              <>
                <AlertIcon size={22} />
                <span>{overlayMessage}</span>
                {errorMessage ? (
                  <button type="button" className="btn btn-soft btn-small" onClick={onRetry}>
                    <RotateIcon size={15} />
                    إعادة المحاولة
                  </button>
                ) : null}
              </>
            ) : (
              <>
                <SpinnerIcon size={20} />
                <span>{overlayMessage}</span>
              </>
            )}
          </div>
        ) : null}
      </div>

      <p className="mobile-pan-hint">
        <span aria-hidden="true">↔</span>
        اسحب المعاينة أفقيًا لرؤية التفاصيل عن قرب.
      </p>

      <div className="export-bar" aria-busy={exporting}>
        <button
          type="button"
          className="btn btn-primary export-primary"
          onClick={() => onExport("png")}
          disabled={controlsDisabled}
        >
          {busy === "png" ? <SpinnerIcon size={19} /> : <DownloadIcon size={19} />}
          {busy === "png" ? "جارٍ تجهيز PNG…" : "تنزيل PNG"}
          <span className="btn-tag" dir="ltr">
            {state.transparent ? "شفاف" : "أبيض"}
          </span>
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onExport("jpg")}
          disabled={controlsDisabled}
        >
          {busy === "jpg" ? <SpinnerIcon size={18} /> : <DownloadIcon size={18} />}
          {busy === "jpg" ? "جارٍ التجهيز…" : "تنزيل JPG"}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCopy}
          disabled={controlsDisabled}
          title="نسخ الصورة بصيغة PNG إلى الحافظة"
        >
          {busy === "copy" ? <SpinnerIcon size={18} /> : <CopyIcon size={18} />}
          {busy === "copy" ? "جارٍ النسخ…" : "نسخ الصورة"}
        </button>

        <button
          type="button"
          className="btn btn-word export-word"
          onClick={onExportDocx}
          disabled={controlsDisabled}
          title="تنزيل مستند Word جاهزًا للكتابة"
        >
          {busy === "docx" ? <SpinnerIcon size={18} /> : <FileTextIcon size={18} />}
          {busy === "docx" ? "جارٍ تجهيز Word…" : "تنزيل Word"}
          <span className="btn-tag" dir="ltr">
            .docx
          </span>
        </button>
      </div>

      <p className="preview-footnote">
        <ShieldIcon size={16} />
        <span>
          تُرسم الترويسة وتُصدَّر داخل متصفحك مباشرة؛ لا يُرفع شعارك ولا بيانات مؤسستك إلى أي خادم.
        </span>
      </p>
    </section>
  );
}
