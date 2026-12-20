export const MINISTRY = {
  countryAr: "المملكة المغربية",
  ministryAr: "وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل",
  countryTif: "ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ",
  ministryTif: "ⵜⴰⵎⴰⵡⴰⵙⵜ ⵏ ⵓⵙⴳⵎⵉ ⴰⵏⴰⵎⵓⵔ ⴷ ⵓⵙⵍⵎⴷ ⴰⵎⵣⵡⴰⵔⵓ ⴷ ⵜⵓⵏⵏⵓⵏⵜ ⴷ ⵓⵙⵎⵓⵜⵜⴳ ⴰⵎⵙⵙⴰⵏ ⴷ ⵓⵙⵎⵓⵙⵙⵓ",
  version: "الهوية البصرية v19Oct2026",
  officialPortal: "https://www.men.gov.ma/",
} as const;

export type FontKey = "naskh" | "kufi" | "cairo" | "amiri";

export interface HeaderFont {
  key: FontKey;
  /** Short Arabic label used on the font picker. */
  label: string;
  /** Full Arabic name used for accessibility and export notes. */
  name: string;
  family: string;
  /** CSS font-family value, including sensible Arabic fallbacks. */
  stack: string;
  /** Font size that keeps all four labels visually balanced in the picker. */
  sampleSize: number;
  /** Some faces (Amiri) have a smaller optical x-height; this equalises canvas sizes. */
  visualScale: number;
  credit: string;
}

export const HEADER_FONTS: readonly HeaderFont[] = [
  {
    key: "naskh",
    label: "نسخ",
    name: "نسخ رسمي",
    family: "Noto Naskh Arabic Variable",
    stack: '"Noto Naskh Arabic Variable", "Noto Naskh Arabic", "Traditional Arabic", serif',
    sampleSize: 20,
    visualScale: 1,
    credit: "Noto Naskh Arabic — Google Fonts, SIL OFL 1.1",
  },
  {
    key: "kufi",
    label: "كوفي",
    name: "كوفي حديث",
    family: "Noto Kufi Arabic Variable",
    stack: '"Noto Kufi Arabic Variable", "Noto Kufi Arabic", "Segoe UI", sans-serif',
    sampleSize: 15.5,
    visualScale: 1,
    credit: "Noto Kufi Arabic — Google Fonts, SIL OFL 1.1",
  },
  {
    key: "cairo",
    label: "القاهرة",
    name: "القاهرة",
    family: "Cairo Variable",
    stack: '"Cairo Variable", Cairo, "Segoe UI", sans-serif',
    sampleSize: 16.5,
    visualScale: 1,
    credit: "Cairo — Google Fonts, SIL OFL 1.1",
  },
  {
    key: "amiri",
    label: "أميري",
    name: "أميري الكلاسيكي",
    family: "Amiri",
    stack: '"Amiri", "Noto Naskh Arabic", serif',
    sampleSize: 19,
    visualScale: 1.1,
    credit: "Amiri — Google Fonts, SIL OFL 1.1",
  },
] as const;

export const TIFINAGH_FONT = {
  family: "Noto Sans Tifinagh",
  stack: '"Noto Sans Tifinagh", "Noto Sans Tifinagh Regular", sans-serif',
  credit: "Noto Sans Tifinagh — Google Fonts, SIL OFL 1.1",
} as const;

export function getHeaderFont(key: FontKey): HeaderFont {
  return HEADER_FONTS.find((font) => font.key === key) ?? HEADER_FONTS[0];
}
