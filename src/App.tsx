import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getEmblemAsset, getOfficialLockupAsset } from "./brand/lockups";
import type { LogoLanguage, OfficialShape } from "./brand/languages";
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
  switchLogoLanguage,
  switchOfficialShape,
  type HeaderState,
  type LayoutMode,
} from "./lib/header-config";
import {
  canCopyImageToClipboard,
  copyPngToClipboard,
  downloadBlob,
  renderHeaderBlob,
  type BrandImages,
} from "./lib/header-canvas";
import { loadImage } from "./lib/image";

type ToastTone = "success" | "error" | "info";

interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

interface LoadedAssets {
  lockupKey: string;
  customSrc: string | null;
  images: BrandImages;
}

interface AssetError {
  lockupKey: string;
  customSrc: string | null;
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
  const [loaded, setLoaded] = useState<LoadedAssets | null>(null);
  const [assetError, setAssetError] = useState<AssetError | null>(null);
  const [assetAttempt, setAssetAttempt] = useState(0);
  const [busy, setBusy] = useState<ExportKind | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | null>(null);

  const region = getRegion(state.regionId);
  const logoWarning = state.logoMode === "custom" && isLogoTooLargeToPersist(state.customLogo);
  const customSrc = state.logoMode === "custom" ? state.customLogo : null;

  const officialLockup = useMemo(
    () =>
      getOfficialLockupAsset({
        shape: state.officialShape,
        language: state.logoLanguage,
        showCountry: state.showCountry,
      }),
    [state.officialShape, state.logoLanguage, state.showCountry],
  );
  const emblemAsset = useMemo(() => getEmblemAsset(), []);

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

    const customPromise: Promise<HTMLImageElement | null> = customSrc
      ? loadImage(customSrc).catch(() => {
          if (!cancelled) {
            setState((previous) =>
              previous.customLogo === customSrc
                ? { ...previous, logoMode: "official", customLogo: null, customLogoName: "" }
                : previous,
            );
            notify("error", "تعذّر تحميل الشعار المرفوع؛ أعدنا شعار الوزارة الرسمي.");
          }
          return null;
        })
      : Promise.resolve(null);

    Promise.all([officialLockup.image, emblemAsset.image, customPromise])
      .then(([officialLockupImage, emblemImage, customImage]) => {
        if (cancelled) return;
        setLoaded({
          lockupKey: officialLockup.key,
          customSrc,
          images: {
            officialLockup: officialLockupImage,
            emblem: emblemImage,
            custom: customImage,
          },
        });
        setAssetError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setAssetError({
          lockupKey: officialLockup.key,
          customSrc,
          message: "تعذّر تحميل الهوية البصرية.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [officialLockup, emblemAsset, customSrc, assetAttempt, notify]);

  const images = useMemo<BrandImages | null>(() => {
    if (!loaded) return null;
    if (loaded.lockupKey !== officialLockup.key) return null;
    if (loaded.customSrc !== customSrc) return null;
    return loaded.images;
  }, [loaded, officialLockup.key, customSrc]);

  const loadError =
    images === null &&
    assetError &&
    assetError.lockupKey === officialLockup.key &&
    assetError.customSrc === customSrc
      ? assetError.message
      : null;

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
    notify("info", "تمت استعادة النصوص التلقائية للجهة والمديرية بجميع اللغات.");
  };

  const handleLayoutChange = (layout: LayoutMode) => {
    setState((previous) => switchLayout(previous, layout));
  };

  const handleOfficialShapeChange = (shape: OfficialShape) => {
    setState((previous) => switchOfficialShape(previous, shape));
  };

  const handleLanguageChange = (language: LogoLanguage) => {
    setState((previous) => switchLogoLanguage(previous, language));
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
    notify("info", "تمت استعادة شعار الوزارة الرسمي.");
  };

  const handleResetAll = () => {
    if (!window.confirm("هل تريد إعادة تعيين جميع الإعدادات إلى الوضع الافتراضي؟")) return;
    setState(createDefaultState());
    notify("info", "تمت إعادة التعيين إلى الإعدادات الافتراضية.");
  };

  const readyImages = (): BrandImages => {
    if (!images) {
      throw new Error(loadError ?? "لم يكتمل تحميل الهوية البصرية بعد. أعد المحاولة بعد لحظة.");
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

  const loadingMessage = customSrc ? "جارٍ تحميل الشعار…" : "جارٍ تحميل الهوية البصرية…";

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
              اختر الجهة والإقليم، وحدّد نسخة الشعار الرسمية (عريض أو مربع، بالعربية والأمازيغية أو
              الفرنسية)، ثم نزّل ترويسة متجهية الوضوح بصيغة PNG — دون تثبيت أي برنامج ودون رفع أي
              ملف.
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
                <strong>حدّد نسخة الشعار ولغتها</strong>
                <small>عريض أو مربع، عربية/أمازيغية/فرنسية.</small>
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
            errorMessage={loadError}
            loadingMessage={loadingMessage}
            busy={busy}
            onExport={(format) => {
              void handleExport(format);
            }}
            onCopy={() => {
              void handleCopy();
            }}
            onRetry={() => {
              setAssetError(null);
              setAssetAttempt((attempt) => attempt + 1);
            }}
          />

          <ControlPanel
            state={state}
            region={region}
            officialLogoUrl={state.layout === "classic" ? emblemAsset.url : officialLockup.url}
            onPatch={patchState}
            onRegionChange={handleRegionChange}
            onDirectorateChange={handleDirectorateChange}
            onRestoreLines={handleRestoreLines}
            onLayoutChange={handleLayoutChange}
            onOfficialShapeChange={handleOfficialShapeChange}
            onLanguageChange={handleLanguageChange}
            onLogoUpload={handleLogoUpload}
            onLogoRemove={handleLogoRemove}
            logoWarning={logoWarning}
            logoBusy={Boolean(customSrc) && images === null && !loadError}
          />
        </section>

        <section className="trust-strip" aria-label="مزايا الأداة">
          <article className="trust-card">
            <span className="trust-icon" aria-hidden="true">
              <ImageIcon size={20} />
            </span>
            <div>
              <h3>هوية متجهية وتصدير بدقة الطباعة</h3>
              <p>
                الشعار الرسمي مبني من مسارات SVG أصلية، ويُصدَّر بدقة تصل إلى 2480 بكسل بصيغة PNG أو
                JPG.
              </p>
            </div>
          </article>
          <article className="trust-card">
            <span className="trust-icon" aria-hidden="true">
              <PaletteIcon size={20} />
            </span>
            <div>
              <h3>خمس تركيبات لغوية وعرضان</h3>
              <p>
                عربي/أمازيغي، عربي/فرنسي، أو لغة واحدة، بشكل عريض أو مربع، مع سطر المملكة المغربية
                اختياريًا.
              </p>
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
