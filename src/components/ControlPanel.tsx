import { useState, type CSSProperties, type ReactNode } from "react";
import {
  LOGO_LANGUAGE_OPTIONS,
  getLogoLanguage,
  type BrandLang,
  type LogoLanguage,
  type OfficialShape,
} from "../brand/languages";
import { REGIONS, getDirectorate, linesFor, type Region } from "../data/education";
import { HEADER_FONTS, getHeaderFont } from "../data/ministry";
import {
  DIMENSION_LIMITS,
  LAYOUT_ORDER,
  clamp,
  getActivePreset,
  getBoard,
  type HeaderState,
  type LayoutMode,
} from "../lib/header-config";
import {
  BuildingIcon,
  CheckIcon,
  ChevronIcon,
  ImageIcon,
  PaletteIcon,
  PencilIcon,
  RotateIcon,
  RulerIcon,
  SchoolIcon,
  UploadIcon,
} from "./Icons";

interface ControlPanelProps {
  state: HeaderState;
  region: Region;
  officialLogoUrl: string;
  onPatch: (patch: Partial<HeaderState>) => void;
  onRegionChange: (regionId: string) => void;
  onDirectorateChange: (directorateId: string) => void;
  onLayoutChange: (layout: LayoutMode) => void;
  onOfficialShapeChange: (shape: OfficialShape) => void;
  onLanguageChange: (language: LogoLanguage) => void;
  onLogoUpload: (file: File) => Promise<void>;
  onLogoRemove: () => void;
  logoWarning: boolean;
  logoBusy: boolean;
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

function ShapeGlyph({ shape }: { shape: OfficialShape }) {
  if (shape === "wide") {
    return (
      <svg viewBox="0 0 64 34" aria-hidden="true" focusable="false">
        <rect x="3" y="7" width="15" height="2.2" rx="1.1" fill="currentColor" opacity="0.6" />
        <rect x="3" y="12" width="11" height="2" rx="1" fill="currentColor" opacity="0.28" />
        <rect x="46" y="7" width="15" height="2.2" rx="1.1" fill="currentColor" opacity="0.6" />
        <rect x="50" y="12" width="11" height="2" rx="1" fill="currentColor" opacity="0.28" />
        <rect x="25" y="4" width="14" height="17" rx="3" fill="currentColor" opacity="0.16" />
        <circle cx="32" cy="12.5" r="3.6" fill="#b48a45" />
        <rect x="18" y="26" width="28" height="2.4" rx="1.2" fill="currentColor" opacity="0.7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 34" aria-hidden="true" focusable="false">
      <rect x="22" y="3" width="20" height="2.2" rx="1.1" fill="currentColor" opacity="0.55" />
      <rect x="25" y="7" width="14" height="2" rx="1" fill="currentColor" opacity="0.28" />
      <rect x="25" y="9.5" width="14" height="12" rx="3" fill="currentColor" opacity="0.16" />
      <circle cx="32" cy="15.5" r="3.2" fill="#b48a45" />
      <rect x="19" y="24" width="26" height="2.2" rx="1.1" fill="currentColor" opacity="0.7" />
      <rect x="24" y="29" width="16" height="2" rx="1" fill="currentColor" opacity="0.3" />
    </svg>
  );
}

export function ControlPanel({
  state,
  region,
  officialLogoUrl,
  onPatch,
  onRegionChange,
  onDirectorateChange,
  onLayoutChange,
  onOfficialShapeChange,
  onLanguageChange,
  onLogoUpload,
  onLogoRemove,
  logoWarning,
  logoBusy,
}: ControlPanelProps) {
  const directorate = getDirectorate(region, state.directorateId);
  const autoLines = linesFor(region, directorate);
  const [openEditors, setOpenEditors] = useState<Record<EditorKey, boolean>>({
    academy: false,
    directorate: false,
    school: false,
  });

  const board = getBoard(state);
  const activePreset = getActivePreset(state);
  const activeFont = getHeaderFont(state.fontKey);
  const isOfficialLayout = state.layout === "official";
  const usesOfficialLogo = state.logoMode === "official";
  const languageOption = getLogoLanguage(state.logoLanguage);
  const languages: readonly BrandLang[] = isOfficialLayout
    ? languageOption.languages
    : (["ar", "am"] as const);
  const primaryLanguage: BrandLang = languages[0];
  const showArFields = languages.includes("ar");
  const showFrFields = languages.includes("fr");
  const showTifFields = languages.includes("am");
  const secondarySchoolLanguage: BrandLang | null =
    isOfficialLayout && languageOption.languages.length === 2 ? languageOption.languages[1] : null;

  const selectInFrench = isOfficialLayout && primaryLanguage === "fr";
  const regionOptionLabel = (item: Region) => (selectInFrench ? item.nameFr : item.nameAr);
  const directorateOptionLabel = (item: Region["directorates"][number]) =>
    selectInFrench ? item.nameFr : item.nameAr;

  const logoSrc =
    state.logoMode === "custom" && state.customLogo ? state.customLogo : officialLogoUrl;
  const shapeLabel = state.officialShape === "square" ? "مربع" : "عريض";
  const officialLogoCaption = isOfficialLayout
    ? `${shapeLabel} · ${languageOption.label}${state.showCountry ? "" : " · دون سطر المملكة"}`
    : "الرمز المتجهي · عربية + تيفيناغ";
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
            placeholder="Lycée Al Fassi Qualifiant"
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
          placeholder="مثال: ثانوية علال الفاسي التأهيلية"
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
              placeholder="Lycée Al Fassi Qualifiant"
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

      <SectionCard step="01" title="الجهة الإدارية" icon={<BuildingIcon size={18} />}>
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
            تم إخفاء سطري الأكاديمية والمديرية من الترويسة. يمكنك إعادة إظهار أي منهما من المفتاحين
            أعلاه.
          </p>
        ) : null}
      </SectionCard>

      <SectionCard step="02" title="المؤسسة" icon={<SchoolIcon size={18} />}>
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

      <SectionCard step="03" title="الهوية البصرية والنمط" icon={<ImageIcon size={18} />}>
        <div className="layout-options" role="group" aria-label="نمط الترويسة">
          {LAYOUT_ORDER.map((layout) => {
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
                  <strong>{layout === "official" ? "رسمي 2026" : "كلاسيكي"}</strong>
                  <small>
                    {layout === "official" ? "هوية الوزارة المتجهية" : "الرمز في الوسط"}
                  </small>
                </span>
                <span className="radio-dot" aria-hidden="true">
                  {selected ? <CheckIcon size={12} /> : null}
                </span>
              </button>
            );
          })}
        </div>
        <p className="field-hint layout-hint">{board.hint}</p>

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
                : `${officialLogoCaption} — متجهي SVG.`}
            </span>
          </div>
          <label className={`btn btn-soft btn-small logo-upload ${logoBusy ? "is-busy" : ""}`}>
            <UploadIcon size={16} />
            {logoBusy ? "جارٍ التحميل…" : state.logoMode === "custom" ? "تغيير" : "رفع شعار"}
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

        {isOfficialLayout ? (
          <>
            <div className="field">
              <span className="field-label" id="official-shape-label">
                شكل الشعار الرسمي
              </span>
              <div className="shape-grid" role="group" aria-labelledby="official-shape-label">
                {(["wide", "square"] as const).map((shape) => {
                  const selected = state.officialShape === shape;
                  return (
                    <button
                      key={shape}
                      type="button"
                      className={`shape-option ${selected ? "is-selected" : ""}`}
                      aria-pressed={selected}
                      disabled={!usesOfficialLogo}
                      onClick={() => onOfficialShapeChange(shape)}
                    >
                      <span className="shape-glyph">
                        <ShapeGlyph shape={shape} />
                      </span>
                      <span className="shape-copy">
                        <strong>{shape === "wide" ? "عريض (أفقي)" : "مربع (عمودي)"}</strong>
                        <small>{shape === "wide" ? "النص بجانب الشعار" : "الشعار في الوسط"}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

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
              description={
                usesOfficialLogo
                  ? "يظهر أعلى الشعار باللغات المختارة، ويُحذف منها كلها عند إيقافه."
                  : "يُطبَّق على الشعار الرسمي؛ الشعار المرفوع يُستعمل كما هو."
              }
              checked={state.showCountry}
              disabled={!usesOfficialLogo}
              onChange={(showCountry) => onPatch({ showCountry })}
            />
            {!usesOfficialLogo ? (
              <p className="field-hint">
                تستعمل حاليًا شعارًا مرفوعًا من جهازك، لذلك لا تؤثر خيارات شكل الشعار وسطر المملكة في
                الرسم. لغة السطور (العربية/الفرنسية/تيفيناغ) تبقى مطبَّقة.
              </p>
            ) : null}
          </>
        ) : (
          <p className="field-hint">
            النمط الكلاسيكي يستعمل رمز الوزارة المتجهي في الوسط مع العربية وتيفيناغ على الجانبين.
            يمكنك رفع شعار مؤسستك بدلًا منه.
          </p>
        )}

        <RangeField
          id="logo-scale"
          label="حجم الشعار"
          value={state.logoScale * 100}
          min={70}
          max={130}
          onChange={(value) => onPatch({ logoScale: value / 100 })}
        />
        <p className="field-hint">
          الشعار الرسمي مبني من مسارات SVG أصلية، لذلك يبقى حادًا في كل المقاسات. عند استعماله، أبقه
          كما هو دون إعادة تلوين أو تشويه.
        </p>
      </SectionCard>

      <SectionCard step="04" title="الخط والحجم" icon={<PaletteIcon size={18} />}>
        {isOfficialLayout ? (
          <div className="theme-note" role="note">
            <span className="theme-note-badge" aria-hidden="true">
              Aa
            </span>
            <div>
              <strong>سطور الجهة والمديرية والمؤسسة تتبع خط الهوية الرسمية</strong>
              <p>
                تُكتب هذه السطور تلقائيًا بخط <bdi lang="en">Cairo</bdi> (الأقرب لخط الشعار الرسمي)
                وبتيفيناغ <bdi lang="en">Noto Sans Tifinagh</bdi>، بنفس الأسود والذهب المستعملين في
                الشعار. لتغيير الخط اختر نمط «كلاسيكي» من القسم أعلاه.
              </p>
            </div>
          </div>
        ) : (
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
              الخط المختار: {activeFont.name}. سطور تيفيناغ تستعمل خط{" "}
              <bdi lang="en">Noto Sans Tifinagh</bdi>.
            </p>
          </div>
        )}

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
