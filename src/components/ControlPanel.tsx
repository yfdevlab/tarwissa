import { useState, type CSSProperties, type ReactNode } from "react";
import emblemUrl from "../assets/brand/emblem.webp";
import lockupUrl from "../assets/brand/lockup.webp";
import { REGIONS, getDirectorate, linesFor, type Region } from "../data/education";
import { HEADER_FONTS, getHeaderFont } from "../data/ministry";
import {
  DIMENSION_LIMITS,
  LAYOUTS,
  LAYOUT_ORDER,
  clamp,
  getActivePreset,
  type HeaderState,
  type LayoutMode,
} from "../lib/header-config";
import {
  BuildingIcon,
  CheckIcon,
  ChevronIcon,
  ImageIcon,
  PaletteIcon,
  RotateIcon,
  RulerIcon,
  SchoolIcon,
  UploadIcon,
} from "./Icons";

interface ControlPanelProps {
  state: HeaderState;
  region: Region;
  onPatch: (patch: Partial<HeaderState>) => void;
  onRegionChange: (regionId: string) => void;
  onDirectorateChange: (directorateId: string) => void;
  onRestoreLines: () => void;
  onLayoutChange: (layout: LayoutMode) => void;
  onLogoUpload: (file: File) => Promise<void>;
  onLogoRemove: () => void;
  logoWarning: boolean;
  logoBusy: boolean;
}

function SectionCard({
  step,
  title,
  icon,
  action,
  children,
}: {
  step: string;
  title: string;
  icon: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel-section" aria-labelledby={`section-title-${step}`}>
      <header className="panel-section-head">
        <span className="section-step" aria-hidden="true">
          {step}
        </span>
        <span className="section-icon" aria-hidden="true">
          {icon}
        </span>
        <h2 id={`section-title-${step}`}>{title}</h2>
        {action ? <div className="section-action">{action}</div> : null}
      </header>
      <div className="panel-section-body">{children}</div>
    </section>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

function SwitchRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="switch-row">
      <span className="switch-copy">
        <strong>{title}</strong>
        {description ? <small>{description}</small> : null}
      </span>
      <input
        type="checkbox"
        className="switch-input"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="switch-track" aria-hidden="true">
        <span className="switch-thumb" />
      </span>
    </label>
  );
}

function RangeField({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const percent = Math.round(((value - min) / (max - min)) * 100);
  return (
    <div className="range-field">
      <div className="range-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="range-value" dir="ltr">
          {Math.round(value)}%
        </output>
      </div>
      <input
        id={id}
        className="range-input"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--range-progress": `${percent}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

function DimensionField({
  id,
  label,
  value,
  min,
  max,
  onCommit,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  const commit = () => {
    const parsed = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const next = Math.round(clamp(parsed, min, max));
    setDraft(String(next));
    if (next !== value) onCommit(next);
  };

  return (
    <div className="field dimension-field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="input-unit">
        <input
          id={id}
          className="input input-number"
          type="number"
          inputMode="numeric"
          dir="ltr"
          min={min}
          max={max}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
        <span aria-hidden="true">px</span>
      </div>
    </div>
  );
}

function LayoutGlyph({ mode }: { mode: LayoutMode }) {
  if (mode === "official") {
    return (
      <svg viewBox="0 0 76 42" aria-hidden="true" focusable="false">
        <rect x="5" y="6" width="15" height="2.4" rx="1.2" fill="currentColor" opacity="0.55" />
        <rect x="5" y="11" width="11" height="2" rx="1" fill="currentColor" opacity="0.28" />
        <rect x="56" y="6" width="15" height="2.4" rx="1.2" fill="currentColor" opacity="0.55" />
        <rect x="60" y="11" width="11" height="2" rx="1" fill="currentColor" opacity="0.28" />
        <rect x="31" y="4" width="14" height="14" rx="3" fill="currentColor" opacity="0.16" />
        <circle cx="38" cy="11" r="3.4" fill="#b48a45" />
        <rect x="14" y="24" width="48" height="2.4" rx="1.2" fill="currentColor" opacity="0.8" />
        <rect x="26" y="31" width="24" height="2.4" rx="1.2" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 76 42" aria-hidden="true" focusable="false">
      <rect x="5" y="7" width="19" height="2.2" rx="1.1" fill="currentColor" opacity="0.6" />
      <rect x="5" y="12" width="15" height="2" rx="1" fill="currentColor" opacity="0.28" />
      <rect x="5" y="17" width="17" height="2" rx="1" fill="currentColor" opacity="0.28" />
      <rect x="52" y="7" width="19" height="2.2" rx="1.1" fill="currentColor" opacity="0.6" />
      <rect x="56" y="12" width="15" height="2" rx="1" fill="currentColor" opacity="0.28" />
      <rect x="54" y="17" width="17" height="2" rx="1" fill="currentColor" opacity="0.28" />
      <path d="M38 4.5 44 11l-6 6.5L32 11Z" fill="#b48a45" />
      <rect x="22" y="29" width="32" height="2.6" rx="1.3" fill="currentColor" opacity="0.8" />
      <rect x="12" y="35" width="52" height="1.8" rx="0.9" fill="currentColor" opacity="0.2" />
    </svg>
  );
}

export function ControlPanel({
  state,
  region,
  onPatch,
  onRegionChange,
  onDirectorateChange,
  onRestoreLines,
  onLayoutChange,
  onLogoUpload,
  onLogoRemove,
  logoWarning,
  logoBusy,
}: ControlPanelProps) {
  const directorate = getDirectorate(region, state.directorateId);
  const autoLines = linesFor(region, directorate);
  const linesAreAuto =
    state.academyAr === autoLines.academyAr &&
    state.directorateAr === autoLines.directorateAr &&
    state.academyTif === autoLines.academyTif &&
    state.directorateTif === autoLines.directorateTif;

  const activePreset = getActivePreset(state);
  const activeFont = getHeaderFont(state.fontKey);
  const logoSrc =
    state.logoMode === "custom" && state.customLogo
      ? state.customLogo
      : state.layout === "classic"
        ? emblemUrl
        : lockupUrl;
  const hasAutoDirTif = Boolean(autoLines.directorateTif);

  return (
    <aside className="control-panel" aria-label="إعدادات الترويسة">
      <div className="panel-intro">
        <span className="panel-kicker">إعدادات الترويسة</span>
        <p>عدّل ما تشاء؛ تتحدّث المعاينة فورًا.</p>
      </div>

      <SectionCard
        step="01"
        title="الجهة الإدارية"
        icon={<BuildingIcon size={18} />}
        action={
          <button
            type="button"
            className="text-action"
            onClick={onRestoreLines}
            disabled={linesAreAuto}
            title="إعادة النصوص إلى الصياغة التلقائية للجهة والمديرية المختارتين"
          >
            <RotateIcon size={14} />
            استعادة التلقائي
          </button>
        }
      >
        <div className="field-grid">
          <Field label="الجهة / الأكاديمية" htmlFor="region-select">
            <div className="select-wrap">
              <select
                id="region-select"
                className="input select"
                value={state.regionId}
                onChange={(event) => onRegionChange(event.target.value)}
              >
                {REGIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nameAr}
                  </option>
                ))}
              </select>
              <ChevronIcon size={16} className="select-chevron" />
            </div>
          </Field>

          <Field label="الإقليم / المديرية" htmlFor="directorate-select">
            <div className="select-wrap">
              <select
                id="directorate-select"
                className="input select"
                value={state.directorateId}
                onChange={(event) => onDirectorateChange(event.target.value)}
              >
                {region.directorates.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nameAr}
                  </option>
                ))}
              </select>
              <ChevronIcon size={16} className="select-chevron" />
            </div>
          </Field>
        </div>

        <Field label="نص سطر الأكاديمية" htmlFor="academy-ar">
          <input
            id="academy-ar"
            className="input"
            type="text"
            value={state.academyAr}
            maxLength={140}
            onChange={(event) => onPatch({ academyAr: event.target.value })}
            placeholder="الأكاديمية الجهوية للتربية والتكوين لجهة…"
          />
        </Field>

        <Field label="نص سطر المديرية" htmlFor="directorate-ar">
          <input
            id="directorate-ar"
            className="input"
            type="text"
            value={state.directorateAr}
            maxLength={140}
            onChange={(event) => onPatch({ directorateAr: event.target.value })}
            placeholder="المديرية الإقليمية بـ…"
          />
        </Field>

        <details className="tif-details">
          <summary>
            <span className="tif-badge" aria-hidden="true">
              ت
            </span>
            <span className="tif-summary-title">النصوص الأمازيغية (تيفيناغ)</span>
            <span className="tif-summary-hint">اختياري</span>
            <ChevronIcon size={16} className="details-chevron" />
          </summary>
          <div className="tif-body">
            <p className="field-hint">
              تظهر هذه السطور إلى يسار الشعار في النمط الكلاسيكي، وإلى يسار سطري الأكاديمية والمديرية
              في النمط الرسمي. اترك الحقل فارغًا لإخفاء سطره.
            </p>
            <Field label="الأكاديمية بتيفيناغ" htmlFor="academy-tif">
              <input
                id="academy-tif"
                className="input tif-input"
                type="text"
                dir="ltr"
                lang="zgh"
                value={state.academyTif}
                maxLength={180}
                onChange={(event) => onPatch({ academyTif: event.target.value })}
                placeholder="ⵜⴰⵙⴷⴰⵡⵉⵜ ⵜⴰⵎⵏⴰⴹⵜ…"
              />
            </Field>
            <Field
              label="المديرية بتيفيناغ"
              htmlFor="directorate-tif"
              hint={
                hasAutoDirTif
                  ? undefined
                  : "لم نعثر على التسمية الأمازيغية المضبوطة لهذه المديرية بعد؛ يمكنك كتابتها هنا."
              }
            >
              <input
                id="directorate-tif"
                className="input tif-input"
                type="text"
                dir="ltr"
                lang="zgh"
                value={state.directorateTif}
                maxLength={180}
                onChange={(event) => onPatch({ directorateTif: event.target.value })}
                placeholder="ⵜⴰⵎⵏⴰⴹⵜ ⵜⴰⵙⴳⴰⵡⴰⵏⵜ…"
              />
            </Field>
          </div>
        </details>
      </SectionCard>

      <SectionCard step="02" title="المؤسسة" icon={<SchoolIcon size={18} />}>
        <Field
          label="اسم المؤسسة"
          htmlFor="school-name"
          hint="اكتبه كما تريده في الترويسة: ثانوية، إعدادية، مدرسة ابتدائية…"
        >
          <input
            id="school-name"
            className="input"
            type="text"
            value={state.school}
            maxLength={100}
            onChange={(event) => onPatch({ school: event.target.value })}
            placeholder="مثال: ثانوية علال الفاسي التأهيلية"
          />
        </Field>
        <SwitchRow
          title="إظهار اسم المؤسسة أسفل الشعار"
          description="يظهر في الوسط أسفل الأكاديمية والمديرية."
          checked={state.showSchool}
          onChange={(showSchool) => onPatch({ showSchool })}
        />
      </SectionCard>

      <SectionCard step="03" title="الشعار" icon={<ImageIcon size={18} />}>
        <div className="logo-row">
          <div className="logo-thumb" aria-hidden="true">
            <img src={logoSrc} alt="" />
          </div>
          <div className="logo-copy">
            <strong>
              {state.logoMode === "custom"
                ? state.customLogoName || "شعار مخصص"
                : "شعار الوزارة الرسمي"}
            </strong>
            <span>
              {state.logoMode === "custom"
                ? "شعار مرفوع من جهازك — يُحفظ داخل متصفحك فقط."
                : "الهوية البصرية الجديدة 2026 (عربية وتيفيناغ)."}
            </span>
          </div>
          <label className={`btn btn-soft btn-small logo-upload ${logoBusy ? "is-busy" : ""}`}>
            <UploadIcon size={16} />
            {logoBusy ? "جارٍ الرفع…" : state.logoMode === "custom" ? "تغيير" : "رفع شعار"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              disabled={logoBusy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void onLogoUpload(file);
              }}
            />
          </label>
        </div>
        {state.logoMode === "custom" ? (
          <button type="button" className="text-action logo-restore" onClick={onLogoRemove}>
            <RotateIcon size={14} />
            استعادة شعار الوزارة الرسمي
          </button>
        ) : null}
        {logoWarning ? (
          <p className="inline-warning">
            الشعار كبير الحجم؛ لن يُحفظ تلقائيًا بعد إغلاق الصفحة. يمكنك تنزيل الترويسة الآن أو رفع شعار
            أخف.
          </p>
        ) : null}
        <RangeField
          id="logo-scale"
          label="حجم الشعار"
          value={state.logoScale * 100}
          min={70}
          max={130}
          onChange={(value) => onPatch({ logoScale: value / 100 })}
        />
        <p className="field-hint">
          يُفضَّل رفع شعار بخلفية شفافة (PNG). عند استعمال الشعار الرسمي، أبقه كما هو دون تعديل.
        </p>
      </SectionCard>

      <SectionCard step="04" title="النمط والخط" icon={<PaletteIcon size={18} />}>
        <div className="layout-options" role="group" aria-label="نمط الترويسة">
          {LAYOUT_ORDER.map((layout) => {
            const spec = LAYOUTS[layout];
            const selected = state.layout === layout;
            return (
              <button
                key={layout}
                type="button"
                className={`layout-option ${selected ? "is-selected" : ""}`}
                aria-pressed={selected}
                onClick={() => onLayoutChange(layout)}
              >
                <span className="layout-glyph">
                  <LayoutGlyph mode={layout} />
                </span>
                <span className="layout-copy">
                  <strong>{spec.label}</strong>
                  <small>{layout === "official" ? "الهوية الجديدة" : "الشعار في الوسط"}</small>
                </span>
                <span className="radio-dot" aria-hidden="true">
                  {selected ? <CheckIcon size={12} /> : null}
                </span>
              </button>
            );
          })}
        </div>
        <p className="field-hint layout-hint">{LAYOUTS[state.layout].hint}.</p>

        <div className="field">
          <span className="field-label" id="font-picker-label">
            خط الترويسة
          </span>
          <div className="font-grid" role="group" aria-labelledby="font-picker-label">
            {HEADER_FONTS.map((font) => {
              const selected = state.fontKey === font.key;
              return (
                <button
                  key={font.key}
                  type="button"
                  className={`font-option ${selected ? "is-selected" : ""}`}
                  style={{ fontFamily: font.stack, fontSize: font.sampleSize }}
                  aria-pressed={selected}
                  title={font.name}
                  onClick={() => onPatch({ fontKey: font.key })}
                >
                  {font.label}
                </button>
              );
            })}
          </div>
          <p className="field-hint">
            الخط المختار: {activeFont.name}. سطور تيفيناغ تستعمل خط Noto Sans Tifinagh.
          </p>
        </div>

        <RangeField
          id="text-scale"
          label="حجم النصوص"
          value={state.textScale * 100}
          min={85}
          max={120}
          onChange={(value) => onPatch({ textScale: value / 100 })}
        />
      </SectionCard>

      <SectionCard step="05" title="المقاس والخلفية" icon={<RulerIcon size={18} />}>
        <div className="preset-grid" role="group" aria-label="مقاسات جاهزة">
          {LAYOUTS[state.layout].presets.map((preset) => {
            const selected = activePreset?.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`preset-btn ${selected ? "is-selected" : ""}`}
                aria-pressed={selected}
                onClick={() => onPatch({ width: preset.width, height: preset.height })}
              >
                <strong>{preset.label}</strong>
                <span dir="ltr">
                  {preset.width} × {preset.height}
                </span>
              </button>
            );
          })}
        </div>
        <div className="field-grid field-grid--dims">
          <DimensionField
            key={`width-${state.width}`}
            id="width-input"
            label="العرض"
            value={state.width}
            min={DIMENSION_LIMITS.minWidth}
            max={DIMENSION_LIMITS.maxWidth}
            onCommit={(width) => onPatch({ width })}
          />
          <DimensionField
            key={`height-${state.height}`}
            id="height-input"
            label="الارتفاع"
            value={state.height}
            min={DIMENSION_LIMITS.minHeight}
            max={DIMENSION_LIMITS.maxHeight}
            onCommit={(height) => onPatch({ height })}
          />
        </div>
        <p className="field-hint">
          إذا غيّرت النسبة، يبقى التصميم موحّدًا ويتوسّط تلقائيًا داخل المقاس المطلوب.
        </p>
        <SwitchRow
          title="خلفية شفافة"
          description="مناسبة لـ Word والعروض. تُستبدل بخلفية بيضاء تلقائيًا عند تنزيل JPG."
          checked={state.transparent}
          onChange={(transparent) => onPatch({ transparent })}
        />
      </SectionCard>
    </aside>
  );
}
