import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ControlPanel } from "./components/ControlPanel";
import {
  AlertIcon,
  BrandMark,
  CheckIcon,
  ImageIcon,
  InfoIcon,
  PaletteIcon,
  RotateIcon,
  ShieldIcon,
} from "./components/Icons";
import { PreviewPanel, type ExportKind } from "./components/PreviewPanel";
import { getRegion } from "./data/education";
import { MINISTRY } from "./data/ministry";
import {
  buildExportFilename,
  createDefaultState,
  isLogoTooLargeToPersist,
  loadState,
  restoreAdministrativeLines,
  saveState,
  selectDirectorate,
  selectRegion,
  switchLayout,
  type HeaderState,
  type LayoutMode,
} from "./lib/header-config";
import {
  canCopyImageToClipboard,
  copyPngToClipboard,
  downloadBlob,
  loadBrandImages,
  loadImage,
  renderHeaderBlob,
  type BrandImages,
} from "./lib/header-canvas";

type ToastTone = "success" | "error" | "info";

interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

const ACCEPTED_LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
const MAX_LOGO_BYTES = 4 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("تعذّر قراءة الملف."));
    };
    reader.onerror = () => reject(new Error("تعذّر قراءة الملف."));
    reader.readAsDataURL(file);
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "حدث خطأ غير متوقع. حاول مرة أخرى.";
}

function toastIcon(tone: ToastTone): ReactNode {
  if (tone === "success") return <CheckIcon size={17} />;
  if (tone === "error") return <AlertIcon size={17} />;
  return <InfoIcon size={17} />;
}

function App() {
  const [state, setState] = useState<HeaderState>(loadState);
  const [brand, setBrand] = useState<{ lockup: HTMLImageElement; emblem: HTMLImageElement } | null>(
    null,
  );
  const [brandError, setBrandError] = useState(false);
  const [brandAttempt, setBrandAttempt] = useState(0);
  const [customLogoImage, setCustomLogoImage] = useState<{
    src: string;
    image: HTMLImageElement;
  } | null>(null);
  const [logoBusy, setLogoBusy] = useState<boolean>(
    () => state.logoMode === "custom" && Boolean(state.customLogo),
  );
  const [busy, setBusy] = useState<ExportKind | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | null>(null);

  const region = getRegion(state.regionId);
  const logoWarning = state.logoMode === "custom" && isLogoTooLargeToPersist(state.customLogo);

  const notify = useCallback((tone: ToastTone, message: string) => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), tone, message });
    toastTimer.current = window.setTimeout(() => setToast(null), 4400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => saveState(state), 180);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    loadBrandImages()
      .then((loaded) => {
        if (!cancelled) setBrand(loaded);
      })
      .catch(() => {
        if (!cancelled) setBrandError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [brandAttempt]);

  useEffect(() => {
    const src = state.logoMode === "custom" ? state.customLogo : null;
    if (!src) return;
    let cancelled = false;

    loadImage(src)
      .then((image) => {
        if (!image.naturalWidth || !image.naturalHeight) throw new Error("أبعاد الشعار غير صالحة.");
        if (cancelled) return;
        setCustomLogoImage({ src, image });
        setLogoBusy(false);
      })
      .catch(() => {
        if (cancelled) return;
        setCustomLogoImage(null);
        setLogoBusy(false);
        setState((previous) =>
          previous.customLogo === src
            ? { ...previous, logoMode: "official", customLogo: null, customLogoName: "" }
            : previous,
        );
        notify("error", "تعذّر تحميل الشعار المحفوظ؛ أعدنا شعار الوزارة الرسمي.");
      });

    return () => {
      cancelled = true;
    };
  }, [state.logoMode, state.customLogo, notify]);

  const images = useMemo<BrandImages | null>(() => {
    if (!brand) return null;
    const custom =
      state.logoMode === "custom" && customLogoImage && customLogoImage.src === state.customLogo
        ? customLogoImage.image
        : null;
    return { lockup: brand.lockup, emblem: brand.emblem, custom };
  }, [brand, state.logoMode, state.customLogo, customLogoImage]);

  const patchState = (patch: Partial<HeaderState>) => {
    setState((previous) => ({ ...previous, ...patch }));
  };

  const handleRegionChange = (regionId: string) => {
    setState((previous) => selectRegion(previous, regionId));
  };

  const handleDirectorateChange = (directorateId: string) => {
    setState((previous) => selectDirectorate(previous, directorateId));
  };

  const handleRestoreLines = () => {
    setState((previous) => restoreAdministrativeLines(previous));
    notify("info", "تمت استعادة النصوص التلقائية للجهة والمديرية.");
  };

  const handleLayoutChange = (layout: LayoutMode) => {
    setState((previous) => switchLayout(previous, layout));
  };

  const handleLogoUpload = async (file: File) => {
    if (!ACCEPTED_LOGO_TYPES.includes(file.type)) {
      notify("error", "صيغة غير مدعومة. اختر شعارًا بصيغة PNG أو JPG أو WebP أو SVG.");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      notify("error", "حجم الشعار يتجاوز 4 ميغابايت. اختر صورة أخف.");
      return;
    }

    setLogoBusy(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const image = await loadImage(dataUrl);
      if (!image.naturalWidth || !image.naturalHeight) throw new Error("أبعاد الشعار غير صالحة.");
      setState((previous) => ({
        ...previous,
        logoMode: "custom",
        customLogo: dataUrl,
        customLogoName: file.name,
      }));
      notify("success", "تم اعتماد الشعار الجديد.");
    } catch {
      setLogoBusy(false);
      notify("error", "تعذّر قراءة الصورة. تأكد من أن الملف صورة سليمة وحاول مجددًا.");
    }
  };

  const handleLogoRemove = () => {
    setState((previous) => ({
      ...previous,
      logoMode: "official",
      customLogo: null,
      customLogoName: "",
    }));
    setCustomLogoImage(null);
    setLogoBusy(false);
    notify("info", "تمت استعادة شعار الوزارة الرسمي.");
  };

  const handleResetAll = () => {
    if (!window.confirm("هل تريد إعادة تعيين جميع الإعدادات إلى الوضع الافتراضي؟")) return;
    setState(createDefaultState());
    setCustomLogoImage(null);
    setLogoBusy(false);
    notify("info", "تمت إعادة التعيين إلى الإعدادات الافتراضية.");
  };

  const readyImages = (): BrandImages => {
    if (!images || brandError || !brand) {
      throw new Error("لم يكتمل تحميل الهوية البصرية بعد. أعد المحاولة بعد لحظة.");
    }
    if (state.logoMode === "custom" && state.customLogo && !images.custom) {
      throw new Error("انتظر اكتمال تحميل الشعار ثم أعد المحاولة.");
    }
    return images;
  };

  const handleExport = async (format: "png" | "jpg") => {
    if (busy) return;
    setBusy(format);
    try {
      const blob = await renderHeaderBlob(state, readyImages(), format);
      downloadBlob(blob, buildExportFilename(state, region, format));
      notify("success", `تم تنزيل الترويسة بصيغة ${format.toUpperCase()}.`);
    } catch (error) {
      notify("error", errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const handleCopy = async () => {
    if (busy) return;
    setBusy("copy");
    try {
      if (!canCopyImageToClipboard()) {
        throw new Error(
          "هذا المتصفح لا يدعم نسخ الصور إلى الحافظة. استعمل زر تنزيل PNG بدلًا من ذلك.",
        );
      }
      const blob = await renderHeaderBlob(state, readyImages(), "png");
      await copyPngToClipboard(blob);
      notify("success", "تم نسخ الصورة بصيغة PNG إلى الحافظة.");
    } catch (error) {
      notify("error", errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="app-shell" id="top">
      <a className="skip-link" href="#workspace">
        تجاوز إلى مساحة العمل
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#top" aria-label="ترويسة — الصفحة الرئيسية">
            <BrandMark size={42} />
            <span className="brand-text">
              <span className="brand-name">ترويسة</span>
              <span className="brand-tag">ترويسات المؤسسات التعليمية</span>
            </span>
          </a>
          <div className="topbar-actions">
            <span className="privacy-pill">
              <ShieldIcon size={15} />
              ملفاتك لا تغادر متصفحك
            </span>
            <button type="button" className="btn btn-ghost btn-small" onClick={handleResetAll}>
              <RotateIcon size={15} />
              إعادة التعيين
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-mark" aria-hidden="true" />
              أداة مجانية للأطر التربوية والإدارية
            </p>
            <h1 id="hero-title">
              ترويسة مؤسستك، <br className="hero-break" />
              <span className="hero-accent">جاهزة في دقيقة.</span>
            </h1>
            <p className="lede">
              اختر الجهة والإقليم، اكتب اسم مؤسستك، ونزّل ترويسة أنيقة بصيغة PNG — دون تثبيت أي برنامج
              ودون رفع أي ملف.
            </p>
          </div>

          <ol className="steps" aria-label="ثلاث خطوات لإنشاء الترويسة">
            <li>
              <span className="step-number" aria-hidden="true">
                1
              </span>
              <span>
                <strong>اختر الجهة والإقليم</strong>
                <small>تُكتب الأكاديمية والمديرية تلقائيًا.</small>
              </span>
            </li>
            <li>
              <span className="step-number" aria-hidden="true">
                2
              </span>
              <span>
                <strong>أضف اسم المؤسسة والشعار</strong>
                <small>أو استعمل شعار الوزارة الرسمي.</small>
              </span>
            </li>
            <li>
              <span className="step-number" aria-hidden="true">
                3
              </span>
              <span>
                <strong>نزّل الصورة</strong>
                <small>PNG أو JPG، جاهزة للطباعة وWord.</small>
              </span>
            </li>
          </ol>
        </section>

        <section id="workspace" className="workspace" aria-label="مساحة إعداد الترويسة">
          <PreviewPanel
            state={state}
            region={region}
            images={images}
            brandError={brandError}
            logoBusy={logoBusy}
            busy={busy}
            onExport={(format) => {
              void handleExport(format);
            }}
            onCopy={() => {
              void handleCopy();
            }}
            onRetryBrand={() => {
              setBrandError(false);
              setBrandAttempt((attempt) => attempt + 1);
            }}
          />

          <ControlPanel
            state={state}
            region={region}
            onPatch={patchState}
            onRegionChange={handleRegionChange}
            onDirectorateChange={handleDirectorateChange}
            onRestoreLines={handleRestoreLines}
            onLayoutChange={handleLayoutChange}
            onLogoUpload={handleLogoUpload}
            onLogoRemove={handleLogoRemove}
            logoWarning={logoWarning}
            logoBusy={logoBusy}
          />
        </section>

        <section className="trust-strip" aria-label="مزايا الأداة">
          <article className="trust-card">
            <span className="trust-icon" aria-hidden="true">
              <ImageIcon size={20} />
            </span>
            <div>
              <h3>جاهزة للطباعة وWord</h3>
              <p>دقة تصل إلى 2480 بكسل، بخلفية بيضاء أو شفافة، وبصيغتي PNG وJPG.</p>
            </div>
          </article>
          <article className="trust-card">
            <span className="trust-icon" aria-hidden="true">
              <PaletteIcon size={20} />
            </span>
            <div>
              <h3>عربية وتيفيناغ</h3>
              <p>خطوط رسمية مضمّنة داخل الأداة، دون حاجة إلى تثبيت أي خط على جهازك.</p>
            </div>
          </article>
          <article className="trust-card">
            <span className="trust-icon" aria-hidden="true">
              <ShieldIcon size={20} />
            </span>
            <div>
              <h3>خصوصية كاملة</h3>
              <p>تُرسم الصورة وتُصدَّر داخل متصفحك؛ لا خادم ولا رفع لشعارك أو بيانات مؤسستك.</p>
            </div>
          </article>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <p className="footer-disclaimer">
            أداة مستقلة غير تابعة لـ{MINISTRY.ministryAr}. تحقّق من النموذج المعتمد لدى مؤسستك قبل
            الاستعمال الرسمي، واحترم دليل استعمال الشعار الرسمي عند إدراجه.
          </p>
          <p className="footer-meta">
            <a href={MINISTRY.officialPortal} target="_blank" rel="noreferrer noopener">
              البوابة الرسمية للوزارة
            </a>
            <span aria-hidden="true">·</span>
            <span>الهوية البصرية {MINISTRY.version}</span>
            <span aria-hidden="true">·</span>
            <span>صُنعت بعناية للأطر التربوية</span>
          </p>
        </div>
      </footer>

      <div className="toast-region" aria-live="polite" aria-atomic="true">
        {toast ? (
          <div
            key={toast.id}
            className={`toast toast--${toast.tone}`}
            role={toast.tone === "error" ? "alert" : "status"}
          >
            <span className="toast-icon" aria-hidden="true">
              {toastIcon(toast.tone)}
            </span>
            <span>{toast.message}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default App;
