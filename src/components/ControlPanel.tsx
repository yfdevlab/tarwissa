import { useState, type CSSProperties, type ReactNode } from "react";
import {
  LOGO_LANGUAGE_OPTIONS,
  getLogoLanguage,
  type BrandLang,
  type LogoLanguage,
} from "../brand/languages";
import { REGIONS, SCHOOL_EXAMPLES, getDirectorate, linesFor, type Region } from "../data/education";
import {
  DIMENSION_LIMITS,
  MODE_ORDER,
  getActivePreset,
  getBoard,
  getCanvasSize,
  isLogoOnly,
  resizeWidth,
  setTextScale,
  type HeaderMode,
  type HeaderState,
} from "../lib/header-config";
import {
  BuildingIcon,
  CheckIcon,
  ChevronIcon,
  ImageIcon,
  PaletteIcon,
  PencilIcon,
  RotateIcon,
  SchoolIcon,
} from "./Icons";

interface ControlPanelProps {
  state: HeaderState;
  region: Region;
  onPatch: (patch: Partial<HeaderState>) => void;
  onRegionChange: (regionId: string) => void;
  onDirectorateChange: (directorateId: string) => void;
  onModeChange: (mode: HeaderMode) => void;
  onLanguageChange: (language: LogoLanguage) => void;
}

type EditorKey = "academy" | "directorate" | "school";
type LineKind = "academy" | "directorate";

function SectionCard({
  step,
  title,
  icon,
  children,
}: {
  step: string;
  title: string;
  icon: ReactNode;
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
  disabled = false,
}: {
  title: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className={`switch-row ${disabled ? "is-disabled" : ""}`}>
      <span className="switch-copy">
        <strong>{title}</strong>
        {description ? <small>{description}</small> : null}
      </span>
      <input
        type="checkbox"
        className="switch-input"
        checked={checked}
        disabled={disabled}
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
  formatValue = (current) => `${Math.round(current)}%`,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  formatValue?: (value: number) => string;
  onChange: (value: number) => void;
}) {
  const percent = Math.round(((value - min) / (max - min)) * 100);
  return (
    <div className="range-field">
      <div className="range-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="range-value" dir="ltr">
          {formatValue(value)}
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

function ModeGlyph({ mode }: { mode: HeaderMode }) {
  if (mode === "square") {
    return (
      <svg viewBox="0 0 76 42" aria-hidden="true" focusable="false">
        <rect x="31" y="2.5" width="14" height="1.8" rx="0.9" fill="currentColor" opacity="0.55" />
        <rect x="33" y="5.5" width="10" height="1.5" rx="0.75" fill="currentColor" opacity="0.28" />
        <rect
          x="31.5"
          y="8.5"
          width="13"
          height="11.5"
          rx="2.5"
          fill="currentColor"
          opacity="0.16"
        />
        <circle cx="38" cy="14.2" r="3" fill="#b48a45" />
        <rect x="28" y="22" width="20" height="1.8" rx="0.9" fill="currentColor" opacity="0.55" />
        <rect
          x="31"
          y="25.5"
          width="14"
          height="1.5"
          rx="0.75"
          fill="currentColor"
          opacity="0.28"
        />
        <rect x="18" y="32" width="40" height="2.2" rx="1.1" fill="currentColor" opacity="0.8" />
        <rect x="25" y="36.5" width="26" height="2" rx="1" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }
  if (mode === "centered") {
    return (
      <svg viewBox="0 0 76 42" aria-hidden="true" focusable="false">
        <rect x="18" y="6" width="13" height="2" rx="1" fill="currentColor" opacity="0.55" />
        <rect x="22" y="10.5" width="9" height="1.8" rx="0.9" fill="currentColor" opacity="0.28" />
        <rect x="45" y="6" width="13" height="2" rx="1" fill="currentColor" opacity="0.55" />
        <rect x="45" y="10.5" width="9" height="1.8" rx="0.9" fill="currentColor" opacity="0.28" />
        <rect x="31" y="4" width="14" height="13" rx="3" fill="currentColor" opacity="0.16" />
        <circle cx="38" cy="10.5" r="3.2" fill="#b48a45" />
        <rect x="16" y="25" width="44" height="2.4" rx="1.2" fill="currentColor" opacity="0.8" />
        <rect x="24" y="31.5" width="28" height="2.2" rx="1.1" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 76 42" aria-hidden="true" focusable="false">
      <rect x="3" y="6" width="17" height="2" rx="1" fill="currentColor" opacity="0.55" />
      <rect x="7" y="10.5" width="10" height="1.8" rx="0.9" fill="currentColor" opacity="0.28" />
      <rect x="56" y="6" width="17" height="2" rx="1" fill="currentColor" opacity="0.55" />
      <rect x="59" y="10.5" width="10" height="1.8" rx="0.9" fill="currentColor" opacity="0.28" />
      <rect x="31" y="4" width="14" height="13" rx="3" fill="currentColor" opacity="0.16" />
      <circle cx="38" cy="10.5" r="3.2" fill="#b48a45" />
      <rect x="3" y="25" width="70" height="2.4" rx="1.2" fill="currentColor" opacity="0.8" />
      <rect x="14" y="31.5" width="48" height="2.2" rx="1.1" fill="currentColor" opacity="0.35" />
    </svg>
  );
}

const MODE_DESCRIPTIONS: Record<HeaderMode, string> = {
  square: "شعار مربّع في الوسط، ترويسة أطول قليلًا.",
  centered: "الشعار الأفقي في الوسط بتباعد طبيعي.",
  wide: "تباعد إضافي حول الشعار لتمتد السطور إلى حافتيه.",
};

export function ControlPanel({
  state,
  region,
  onPatch,
  onRegionChange,
  onDirectorateChange,
  onModeChange,
  onLanguageChange,
}: ControlPanelProps) {
  const directorate = getDirectorate(region, state.directorateId);
  const autoLines = linesFor(region, directorate);
  const [openEditors, setOpenEditors] = useState<Record<EditorKey, boolean>>({
    academy: false,
    directorate: false,
    school: false,
  });

  const board = getBoard(state);
  const logoOnly = isLogoOnly(state);
  const activePreset = getActivePreset(state);
  const languageOption = getLogoLanguage(state.logoLanguage);
  const languages: readonly BrandLang[] = languageOption.languages;
  const primaryLanguage: BrandLang = languages[0];
  const showArFields = languages.includes("ar");
  const showFrFields = languages.includes("fr");
  const showTifFields = languages.includes("am");
  const secondarySchoolLanguage: BrandLang | null = languages.length === 2 ? languages[1] : null;

  const selectInFrench = primaryLanguage === "fr";
  const regionOptionLabel = (item: Region) => (selectInFrench ? item.nameFr : item.nameAr);
  const directorateOptionLabel = (item: Region["directorates"][number]) =>
    selectInFrench ? item.nameFr : item.nameAr;

  const hasAutoDirectorateTif = Boolean(autoLines.directorateTif);

  const academyIsCustom =
    (showArFields && state.academyAr !== autoLines.academyAr) ||
    (showFrFields && state.academyFr !== autoLines.academyFr) ||
    (showTifFields && state.academyTif !== autoLines.academyTif);
  const directorateIsCustom =
    (showArFields && state.directorateAr !== autoLines.directorateAr) ||
    (showFrFields && state.directorateFr !== autoLines.directorateFr) ||
    (showTifFields && state.directorateTif !== autoLines.directorateTif);
  const secondarySchoolValue =
    secondarySchoolLanguage === "fr"
      ? state.schoolFr
      : secondarySchoolLanguage === "am"
        ? state.schoolTif
        : "";
  const secondarySchoolIsSet = secondarySchoolValue.trim() !== "";
  const secondarySchoolLabel = secondarySchoolLanguage === "fr" ? "بالفرنسية" : "بتيفيناغ";

  const toggleEditor = (key: EditorKey) => {
    setOpenEditors((previous) => ({ ...previous, [key]: !previous[key] }));
  };

  const closeEditor = (key: EditorKey) => {
    setOpenEditors((previous) => (previous[key] ? { ...previous, [key]: false } : previous));
  };

  const handleAcademyToggle = (checked: boolean) => {
    if (!checked) closeEditor("academy");
    onPatch({ showAcademy: checked });
  };

  const handleDirectorateToggle = (checked: boolean) => {
    if (!checked) closeEditor("directorate");
    onPatch({ showDirectorate: checked });
  };

  const handleSchoolToggle = (checked: boolean) => {
    if (!checked) closeEditor("school");
    onPatch({ showSchool: checked });
  };

  const restoreLine = (kind: LineKind) => {
    if (kind === "academy") {
      onPatch({
        academyAr: autoLines.academyAr,
        academyFr: autoLines.academyFr,
        academyTif: autoLines.academyTif,
      });
    } else {
      onPatch({
        directorateAr: autoLines.directorateAr,
        directorateFr: autoLines.directorateFr,
        directorateTif: autoLines.directorateTif,
      });
    }
  };

  const editTrigger = (key: EditorKey, closedLabel: string, openLabel: string, custom: boolean) => (
    <button
      type="button"
      className={`edit-trigger ${openEditors[key] ? "is-open" : ""} ${custom ? "is-custom" : ""}`}
      aria-expanded={openEditors[key]}
      aria-controls={`${key}-editor`}
      onClick={() => toggleEditor(key)}
    >
      <PencilIcon size={15} />
      <span>{openEditors[key] ? openLabel : closedLabel}</span>
      {custom && !openEditors[key] ? <span className="edit-badge">نص مخصص</span> : null}
      <ChevronIcon size={15} className="edit-chevron" />
    </button>
  );

  const renderLineEditor = (kind: LineKind) => {
    const isAcademy = kind === "academy";
    const title = isAcademy ? "الأكاديمية" : "المديرية";
    const isCustom = isAcademy ? academyIsCustom : directorateIsCustom;
    return (
      <div className="editor-panel" id={`${kind}-editor`}>
        {showArFields ? (
          <Field label={`نص ${title} (بالعربية)`} htmlFor={`${kind}-ar`}>
            <input
              id={`${kind}-ar`}
              className="input"
              type="text"
              value={isAcademy ? state.academyAr : state.directorateAr}
              maxLength={160}
              onChange={(event) =>
                onPatch(
                  isAcademy
                    ? { academyAr: event.target.value }
                    : { directorateAr: event.target.value },
                )
              }
              placeholder={
                isAcademy ? "الأكاديمية الجهوية للتربية والتكوين لجهة…" : "المديرية الإقليمية بـ…"
              }
            />
          </Field>
        ) : null}
        {showFrFields ? (
          <Field label={`نص ${title} (بالفرنسية)`} htmlFor={`${kind}-fr`}>
            <input
              id={`${kind}-fr`}
              className="input input-ltr"
              type="text"
              dir="ltr"
              value={isAcademy ? state.academyFr : state.directorateFr}
              maxLength={180}
              onChange={(event) =>
                onPatch(
                  isAcademy
                    ? { academyFr: event.target.value }
                    : { directorateFr: event.target.value },
                )
              }
              placeholder={
                isAcademy
                  ? "Académie Régionale d’Éducation et de Formation…"
                  : "Direction Provinciale de…"
              }
            />
          </Field>
        ) : null}
        {showTifFields ? (
          <Field
            label={`نص ${title} (بتيفيناغ)`}
            htmlFor={`${kind}-tif`}
            hint={
              !isAcademy && !hasAutoDirectorateTif
                ? "لم نعثر على التسمية الأمازيغية المضبوطة لهذه المديرية بعد؛ يمكنك كتابتها هنا أو ترك الحقل فارغًا."
                : undefined
            }
          >
            <input
              id={`${kind}-tif`}
              className="input tif-input"
              type="text"
              dir="ltr"
              lang="zgh"
              value={isAcademy ? state.academyTif : state.directorateTif}
              maxLength={200}
              onChange={(event) =>
                onPatch(
                  isAcademy
                    ? { academyTif: event.target.value }
                    : { directorateTif: event.target.value },
                )
              }
              placeholder={isAcademy ? "ⵜⴰⵙⴷⴰⵡⵉⵜ ⵜⴰⵎⵏⴰⴹⵜ…" : "ⵜⴰⵎⵏⴰⴹⵜ ⵜⴰⵙⴳⴰⵡⴰⵏⵜ…"}
            />
          </Field>
        ) : null}
        <div className="editor-foot">
          <span className="editor-hint">عدّل الصياغة كما تريدها أن تظهر في الترويسة.</span>
          <button
            type="button"
            className="text-action"
            onClick={() => restoreLine(kind)}
            disabled={!isCustom}
          >
            <RotateIcon size={14} />
            استعادة النص التلقائي
          </button>
        </div>
      </div>
    );
  };

  const regionSelect = (
    <div className="select-wrap">
      <select
        id="region-select"
        className={`input select ${selectInFrench ? "input-ltr" : ""}`}
        value={state.regionId}
        onChange={(event) => onRegionChange(event.target.value)}
      >
        {REGIONS.map((item) => (
          <option key={item.id} value={item.id}>
            {regionOptionLabel(item)}
          </option>
        ))}
      </select>
      <ChevronIcon size={16} className="select-chevron" />
    </div>
  );

  const directorateSelect = (
    <div className="select-wrap">
      <select
        id="directorate-select"
        className={`input select ${selectInFrench ? "input-ltr" : ""}`}
        value={state.directorateId}
        onChange={(event) => onDirectorateChange(event.target.value)}
      >
        {region.directorates.map((item) => (
          <option key={item.id} value={item.id}>
            {directorateOptionLabel(item)}
          </option>
        ))}
      </select>
      <ChevronIcon size={16} className="select-chevron" />
    </div>
  );

  const primarySchoolField = (() => {
    if (primaryLanguage === "fr") {
      return (
        <Field label="اسم المؤسسة (بالفرنسية)" htmlFor="school-name">
          <input
            id="school-name"
            className="input input-ltr"
            type="text"
            dir="ltr"
            value={state.schoolFr}
            maxLength={100}
            onChange={(event) => onPatch({ schoolFr: event.target.value })}
            placeholder="Exemple : Collège Al Amal"
          />
        </Field>
      );
    }
    if (primaryLanguage === "am") {
      return (
        <Field label="اسم المؤسسة (بتيفيناغ)" htmlFor="school-name">
          <input
            id="school-name"
            className="input tif-input"
            type="text"
            dir="ltr"
            lang="zgh"
            value={state.schoolTif}
            maxLength={100}
            onChange={(event) => onPatch({ schoolTif: event.target.value })}
            placeholder="ⵜⴰⵏⴰⵡⴰⵢⵜ ⵏ ⵍⵎⵄⵔⵉⴼ..."
          />
        </Field>
      );
    }
    return (
      <Field
        label={languages.length > 1 ? "اسم المؤسسة (بالعربية)" : "اسم المؤسسة"}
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
          placeholder="مثال: الثانوية الإعدادية الأمل"
        />
      </Field>
    );
  })();

  const secondarySchoolEditor =
    secondarySchoolLanguage && openEditors.school ? (
      <div className="editor-panel" id="school-editor">
        {secondarySchoolLanguage === "fr" ? (
          <Field
            label="اسم المؤسسة (بالفرنسية) — اختياري"
            htmlFor="school-fr"
            hint="إن أدخلته، ظهر سطرًا ثانيًا أصغر تحت الاسم العربي بنفس طابع الترويسة."
          >
            <input
              id="school-fr"
              className="input input-ltr"
              type="text"
              dir="ltr"
              value={state.schoolFr}
              maxLength={100}
              onChange={(event) => onPatch({ schoolFr: event.target.value })}
              placeholder="Exemple : Collège Al Amal"
            />
          </Field>
        ) : (
          <Field
            label="اسم المؤسسة (بتيفيناغ) — اختياري"
            htmlFor="school-tif"
            hint="إن أدخلته، ظهر سطرًا ثانيًا أصغر تحت الاسم العربي بنفس طابع الترويسة."
          >
            <input
              id="school-tif"
              className="input tif-input"
              type="text"
              dir="ltr"
              lang="zgh"
              value={state.schoolTif}
              maxLength={100}
              onChange={(event) => onPatch({ schoolTif: event.target.value })}
              placeholder="ⵜⴰⵏⴰⵡⴰⵢⵜ ⵏ ⵍⵎⵄⵔⵉⴼ..."
            />
          </Field>
        )}
        {secondarySchoolIsSet ? (
          <div className="editor-foot">
            <span className="editor-hint">اترك الحقل فارغًا أو احذفه لإخفاء السطر الإضافي.</span>
            <button
              type="button"
              className="text-action"
              onClick={() =>
                onPatch(secondarySchoolLanguage === "fr" ? { schoolFr: "" } : { schoolTif: "" })
              }
            >
              <RotateIcon size={14} />
              حذف الاسم الإضافي
            </button>
          </div>
        ) : null}
      </div>
    ) : null;

  return (
    <aside className="control-panel" aria-label="إعدادات الترويسة">
      <div className="panel-intro">
        <span className="panel-kicker">إعدادات الترويسة</span>
        <p>عدّل ما تشاء؛ تتحدّث المعاينة فورًا.</p>
      </div>

      <SectionCard step="01" title="الهوية البصرية والنمط" icon={<ImageIcon size={18} />}>
        <div className="layout-options" role="group" aria-label="نمط الترويسة">
          {MODE_ORDER.map((mode) => {
            const selected = state.mode === mode;
            return (
              <button
                key={mode}
                type="button"
                className={`layout-option ${selected ? "is-selected" : ""}`}
                aria-pressed={selected}
                onClick={() => onModeChange(mode)}
              >
                <span className="layout-glyph">
                  <ModeGlyph mode={mode} />
                </span>
                <span className="layout-copy">
                  <strong>{getBoard({ mode }).label}</strong>
                  <small>{MODE_DESCRIPTIONS[mode]}</small>
                </span>
                <span className="radio-dot" aria-hidden="true">
                  {selected ? <CheckIcon size={12} /> : null}
                </span>
              </button>
            );
          })}
        </div>
        <p className="field-hint layout-hint">{board.hint}</p>

        <div className="field">
          <span className="field-label" id="logo-language-label">
            لغة الشعار والسطور
          </span>
          <div className="language-grid" role="group" aria-labelledby="logo-language-label">
            {LOGO_LANGUAGE_OPTIONS.map((option) => {
              const selected = state.logoLanguage === option.id;
              const isPair = option.languages.length === 2;
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`language-option ${isPair ? "language-option--pair" : "language-option--single"} ${selected ? "is-selected" : ""}`}
                  aria-pressed={selected}
                  title={option.description}
                  onClick={() => onLanguageChange(option.id)}
                >
                  <span className="language-badge" aria-hidden="true">
                    {option.badge}
                  </span>
                  <span className="language-label">{option.label}</span>
                  {selected ? (
                    <span className="language-check" aria-hidden="true">
                      <CheckIcon size={11} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="field-hint">{languageOption.description}</p>
        </div>

        <SwitchRow
          title="إظهار سطر «المملكة المغربية»"
          description="يظهر أعلى الشعار باللغات المختارة، ويُحذف منها كلها عند إيقافه."
          checked={state.showCountry}
          onChange={(showCountry) => onPatch({ showCountry })}
        />

        <RangeField
          id="emblem-scale"
          label="حجم شعار المملكة (النشل الملكي)"
          value={state.emblemScale * 100}
          min={85}
          max={115}
          onChange={(value) => onPatch({ emblemScale: value / 100 })}
        />
        <p className="field-hint">
          يكبّر أو يصغّر شعار المملكة داخل الهوية الرسمية دون تغيير حجم النصوص أو أبعاد الترويسة.
        </p>

        <div className="field">
          <span className="field-label">حجم الترويسة</span>
          <div className="preset-grid" role="group" aria-label="مقاسات جاهزة">
            {board.presets.map((preset) => {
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
                    {(() => {
                      const size = getCanvasSize({
                        ...state,
                        width: preset.width,
                        height: preset.height,
                      });
                      return `${size.width} × ${size.height}`;
                    })()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <RangeField
          id="width-slider"
          label="عرض الترويسة"
          value={state.width}
          min={DIMENSION_LIMITS.minWidth}
          max={DIMENSION_LIMITS.maxWidth}
          step={10}
          formatValue={(value) => `${Math.round(value)} px`}
          onChange={(width) => onPatch(resizeWidth(state, width))}
        />
        <p className="field-hint">
          {logoOnly
            ? "كل السطور مخفية، لذا تُقصّ الصورة حول الشعار الرسمي فقط بنسبة شكله. أعد إظهار أي سطر من القسمين 02 أو 03 للعودة إلى مقاس الترويسة الكامل."
            : "اسحب مؤشر العرض أو اختر مقاسًا جاهزًا؛ تغيير العرض لا يغيّر الارتفاع. يتغيّر الارتفاع مع حجم الشعار والنصوص."}{" "}
          الشعار الرسمي مبني من مسارات SVG أصلية، لذلك يبقى حادًا في كل المقاسات؛ أبقه كما هو دون
          إعادة تلوين أو تشويه.
        </p>
      </SectionCard>

      <SectionCard step="02" title="الجهة الإدارية" icon={<BuildingIcon size={18} />}>
        <div className="feature-block">
          <SwitchRow
            title="إظهار سطر الأكاديمية"
            description="الأكاديمية الجهوية للتربية والتكوين — تظهر تحت الشعار مباشرة."
            checked={state.showAcademy}
            onChange={handleAcademyToggle}
          />
          {state.showAcademy ? (
            <div className="feature-body">
              <Field label="الجهة / الأكاديمية" htmlFor="region-select">
                {regionSelect}
              </Field>
              {editTrigger(
                "academy",
                "تعديل نص الأكاديمية",
                "إغلاق محرر نص الأكاديمية",
                academyIsCustom,
              )}
              {openEditors.academy ? renderLineEditor("academy") : null}
            </div>
          ) : null}
        </div>

        <div className="feature-block">
          <SwitchRow
            title="إظهار سطر المديرية"
            description="المديرية الإقليمية — تظهر تحت سطر الأكاديمية."
            checked={state.showDirectorate}
            onChange={handleDirectorateToggle}
          />
          {state.showDirectorate ? (
            <div className="feature-body">
              {!state.showAcademy ? (
                <Field label="الجهة" htmlFor="region-select">
                  {regionSelect}
                </Field>
              ) : null}
              <Field label="الإقليم / المديرية" htmlFor="directorate-select">
                {directorateSelect}
              </Field>
              {editTrigger(
                "directorate",
                "تعديل نص المديرية",
                "إغلاق محرر نص المديرية",
                directorateIsCustom,
              )}
              {openEditors.directorate ? renderLineEditor("directorate") : null}
            </div>
          ) : null}
        </div>

        {!state.showAcademy && !state.showDirectorate ? (
          <p className="field-hint">
            {!state.showSchool
              ? "تم إخفاء كل السطور؛ ستُصدَّر صورة الشعار الرسمي فقط بحجم يناسب شكله."
              : "تم إخفاء سطري الأكاديمية والمديرية من الترويسة. يمكنك إعادة إظهار أي منهما من المفتاحين أعلاه."}
          </p>
        ) : null}
      </SectionCard>

      <SectionCard step="03" title="المؤسسة" icon={<SchoolIcon size={18} />}>
        <div className="feature-block">
          <SwitchRow
            title="إظهار اسم المؤسسة"
            description="يظهر في الوسط أسفل الشعار وسطور الجهة."
            checked={state.showSchool}
            onChange={handleSchoolToggle}
          />
          {state.showSchool ? (
            <div className="feature-body">
              {primarySchoolField}
              {primaryLanguage !== "am" ? (
                <div className="field">
                  <span className="field-label">أمثلة سريعة حسب المستوى</span>
                  <div className="example-chips" role="group" aria-label="أمثلة أسماء المؤسسات">
                    {SCHOOL_EXAMPLES.map((example) => (
                      <button
                        key={example.id}
                        type="button"
                        className="example-chip"
                        onClick={() =>
                          onPatch({ school: example.schoolAr, schoolFr: example.schoolFr })
                        }
                      >
                        {example.labelAr}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {secondarySchoolLanguage ? (
                <>
                  {editTrigger(
                    "school",
                    secondarySchoolIsSet
                      ? `تعديل اسم المؤسسة ${secondarySchoolLabel}`
                      : `إضافة اسم المؤسسة ${secondarySchoolLabel} — اختياري`,
                    "إغلاق خيارات اسم المؤسسة",
                    false,
                  )}
                  {secondarySchoolEditor}
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </SectionCard>

      <SectionCard step="04" title="الخط والحجم" icon={<PaletteIcon size={18} />}>
        <div className="theme-note" role="note">
          <span className="theme-note-badge" aria-hidden="true">
            Aa
          </span>
          <div>
            <strong>خط الهوية الرسمية ثابت في النمطين</strong>
            <p>
              تُكتب سطور الجهة والمديرية والمؤسسة دائمًا بخط <bdi lang="en">Cairo</bdi> (الأقرب لخط
              الشعار الرسمي) وبتيفيناغ <bdi lang="en">Noto Sans Tifinagh</bdi>، بنفس الأسود والذهب
              المستعملين في الشعار. يضبط المؤشر أدناه حجم الشعار الرسمي والسطور المضافة معًا.
            </p>
          </div>
        </div>

        <RangeField
          id="text-scale"
          label="حجم الشعار والنصوص"
          value={state.textScale * 100}
          min={70}
          max={130}
          onChange={(value) => onPatch(setTextScale(state, value / 100))}
        />
        <p className="field-hint">
          يضبط حجم الشعار الرسمي وسطور الجهة والمؤسسة معًا؛ يتغيّر ارتفاع الصورة معه، بينما يبقى العرض
          كما هو.
        </p>
      </SectionCard>
    </aside>
  );
}
