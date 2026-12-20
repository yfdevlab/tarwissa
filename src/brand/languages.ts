export type BrandLang = "ar" | "fr" | "am";
export type OfficialShape = "square" | "centered" | "wide";
export type LogoLanguage = "ar-am" | "ar-fr" | "ar" | "fr" | "am";

export interface LogoLanguageOption {
  id: LogoLanguage;
  label: string;
  badge: string;
  description: string;
  /** Primary language first; for bilingual sets the primary sits on the right (wide/centered) or top (square). */
  languages: readonly BrandLang[];
}

export const LOGO_LANGUAGE_OPTIONS: readonly LogoLanguageOption[] = [
  {
    id: "ar-am",
    label: "عربية + أمازيغية",
    badge: "ع · ⵜ",
    description: "العربية والأمازيغية (تيفيناغ) — التركيبة الرسمية للمحتويات العربية والأمازيغية.",
    languages: ["ar", "am"],
  },
  {
    id: "ar-fr",
    label: "عربية + فرنسية",
    badge: "ع · FR",
    description: "العربية والفرنسية — للمراسلات الإدارية باللغتين.",
    languages: ["ar", "fr"],
  },
  {
    id: "ar",
    label: "عربية فقط",
    badge: "ع",
    description: "العربية فقط — للوثائق المحررة بالعربية حصريًا.",
    languages: ["ar"],
  },
  {
    id: "fr",
    label: "فرنسية فقط",
    badge: "FR",
    description: "الفرنسية فقط — للوثائق المحررة بالفرنسية حصريًا.",
    languages: ["fr"],
  },
  {
    id: "am",
    label: "أمازيغية فقط",
    badge: "ⵜ",
    description: "الأمازيغية (تيفيناغ) فقط — للوثائق المحررة بالأمازيغية حصريًا.",
    languages: ["am"],
  },
] as const;

export const LOGO_LANGUAGE_IDS: readonly LogoLanguage[] = LOGO_LANGUAGE_OPTIONS.map(
  (option) => option.id,
);
export const OFFICIAL_SHAPES: readonly OfficialShape[] = ["square", "centered", "wide"];

export function getLogoLanguage(id: LogoLanguage): LogoLanguageOption {
  return LOGO_LANGUAGE_OPTIONS.find((option) => option.id === id) ?? LOGO_LANGUAGE_OPTIONS[0];
}

export function getLanguageLabel(id: LogoLanguage): string {
  return getLogoLanguage(id).label;
}

export function languageIncludes(id: LogoLanguage, language: BrandLang): boolean {
  return getLogoLanguage(id).languages.includes(language);
}
