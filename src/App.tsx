import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { LogoLanguage } from "./brand/languages";
import { getOfficialLockupAsset } from "./brand/lockups";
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
  getCanvasSize,
  loadState,
  saveState,
  selectDirectorate,
  selectRegion,
  switchLogoLanguage,
  switchMode,
  type HeaderMode,
  type HeaderState,
} from "./lib/header-config";
import { createDocxBlob } from "./lib/docx";
import {
  canCopyImageToClipboard,
  copyPngToClipboard,
  downloadBlob,
  renderHeaderBlob,
  type BrandImages,
} from "./lib/header-canvas";

type ToastTone = "success" | "error" | "info";

interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

interface LoadedAsset {
  lockupKey: string;
  image: HTMLImageElement;
}

interface AssetError {
  lockupKey: string;
  message: string;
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
  const [loaded, setLoaded] = useState<LoadedAsset | null>(null);
  const [assetError, setAssetError] = useState<AssetError | null>(null);
  const [assetAttempt, setAssetAttempt] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const [busy, setBusy] = useState<ExportKind | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | null>(null);

  const region = getRegion(state.regionId);

  const officialLockup = useMemo(
    () =>
      getOfficialLockupAsset({
        shape: state.mode,
        language: state.logoLanguage,
        showCountry: state.showCountry,
        emblemScale: state.emblemScale,
      }),
    [state.mode, state.logoLanguage, state.showCountry, state.emblemScale],
  );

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
    officialLockup.image
      .then((image) => {
        if (cancelled) return;
        setLoaded({ lockupKey: officialLockup.key, image });
        setAssetError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setAssetError({ lockupKey: officialLockup.key, message: "تعذّر تحميل الهوية البصرية." });
      });
    return () => {
      cancelled = true;
    };
  }, [officialLockup, assetAttempt]);

  const images = useMemo<BrandImages | null>(
    () =>
      loaded && loaded.lockupKey === officialLockup.key ? { officialLockup: loaded.image } : null,
    [loaded, officialLockup.key],
  );

  const loadError =
    images === null && assetError && assetError.lockupKey === officialLockup.key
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

  const handleModeChange = (mode: HeaderMode) => {
    setState((previous) => switchMode(previous, mode));
  };

  const handleLanguageChange = (language: LogoLanguage) => {
    setState((previous) => switchLogoLanguage(previous, language));
  };

  const handleResetAll = () => {
    if (!window.confirm("هل تريد إعادة تعيين جميع الإعدادات إلى الوضع الافتراضي؟")) return;
    setState(createDefaultState());
    setResetNonce((nonce) => nonce + 1);
    notify("info", "تمت إعادة التعيين إلى الإعدادات الافتراضية.");
  };

  const readyImages = (): BrandImages => {
    if (!images) {
      throw new Error(loadError ?? "لم يكتمل تحميل الهوية البصرية بعد. أعد المحاولة بعد لحظة.");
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

  const handleExportDocx = async () => {
    if (busy) return;
    setBusy("docx");
    try {
      const pngBlob = await renderHeaderBlob(state, readyImages(), "png");
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      const { width, height } = getCanvasSize(state);
      const blob = createDocxBlob(pngBytes, width, height, { rtlBody: true });
      downloadBlob(blob, buildExportFilename(state, region, "docx"));
      notify("success", "تم تنزيل ملف Word (.docx) مع الترويسة.");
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
          <a className="brand" href="/" aria-label="ترويسة — الصفحة الرئيسية">
            <BrandMark size={42} />
            <span className="brand-text">
              <span className="brand-name">ترويسة</span>
              <span className="brand-tag">ترويسات المؤسسات التعليمية</span>
            </span>
          </a>
          <nav className="topbar-nav" aria-label="التنقل الرئيسي">
            <a href="/">الرئيسية</a>
            <a href="/logos/">شعارات جاهزة</a>
            <a href="/regions/">الجهات والمديريات</a>
          </nav>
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
              اختر الجهة والإقليم، وحدّد نسخة الشعار الرسمية (عريض أو في الوسط، بالعربية والأمازيغية أو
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
                <strong>اختر «عريض» أو «في الوسط»</strong>
                <small>نفس هوية الوزارة، مع مسافات وحجم خط مناسبين.</small>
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
            loadingMessage="جارٍ تحميل الهوية البصرية…"
            busy={busy}
            onExport={(format) => {
              void handleExport(format);
            }}
            onCopy={() => {
              void handleCopy();
            }}
            onExportDocx={() => {
              void handleExportDocx();
            }}
            onRetry={() => {
              setAssetError(null);
              setAssetAttempt((attempt) => attempt + 1);
            }}
          />

          <ControlPanel
            key={resetNonce}
            state={state}
            region={region}
            onPatch={patchState}
            onRegionChange={handleRegionChange}
            onDirectorateChange={handleDirectorateChange}
            onModeChange={handleModeChange}
            onLanguageChange={handleLanguageChange}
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
              <h3>خمس تركيبات لغوية ونمطان</h3>
              <p>عريض أو في الوسط، بنفس هوية الوزارة؛ يتغيّر التباعد وحجم الخط فقط.</p>
            </div>
          </article>
          <article className="trust-card">
            <span className="trust-icon" aria-hidden="true">
              <ShieldIcon size={20} />
            </span>
            <div>
              <h3>خصوصية كاملة</h3>
              <p>تُرسم الصورة وتُصدَّر داخل متصفحك؛ لا خادم ولا رفع لأي ملف أو بيانات مؤسستك.</p>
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
            <span>
              صُنع بواسطة{" "}
              <a href="https://yfdevlab.com" target="_blank" rel="noreferrer noopener">
                YF Dev Lab
              </a>{" "}
              — تواصل معنا على{" "}
              <a href="mailto:contact@yfdevlab.com" dir="ltr">
                contact@yfdevlab.com
              </a>
            </span>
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
