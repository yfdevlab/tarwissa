export interface Directorate {
  id: string;
  nameAr: string;
  /** Only filled where the Tifinagh toponym is attested; otherwise the user can type it. */
  nameTif?: string;
}

export interface Region {
  id: string;
  nameAr: string;
  nameTif: string;
  directorates: Directorate[];
}

export const REGIONS: Region[] = [
  {
    id: "tanger-tetouan-al-hoceima",
    nameAr: "طنجة-تطوان-الحسيمة",
    nameTif: "ⵟⴰⵏⵊⴰ ⵜⵉⵟⴰⵡⵉⵏ ⵍⵃⵓⵙⵉⵎⴰ",
    directorates: [
      { id: "tanger-assilah", nameAr: "طنجة-أصيلة" },
      { id: "tetouan", nameAr: "تطوان" },
      { id: "mdiq-fnideq", nameAr: "المضيق-الفنيدق" },
      { id: "al-hoceima", nameAr: "الحسيمة" },
      { id: "chefchaouen", nameAr: "شفشاون" },
      { id: "larache", nameAr: "العرائش" },
      { id: "ouazzane", nameAr: "وزان" },
      { id: "fahs-anjra", nameAr: "الفحص-أنجرة" },
    ],
  },
  {
    id: "oriental",
    nameAr: "الشرق",
    nameTif: "ⵓⴳⵎⵓⴹ",
    directorates: [
      { id: "oujda-angad", nameAr: "وجدة-أنكاد" },
      { id: "berkane", nameAr: "بركان" },
      { id: "nador", nameAr: "الناظور" },
      { id: "driouch", nameAr: "الدريوش" },
      { id: "jerada", nameAr: "جرادة" },
      { id: "taourirt", nameAr: "تاوريرت" },
      { id: "figuig", nameAr: "فجيج" },
      { id: "guercif", nameAr: "جرسيف" },
    ],
  },
  {
    id: "fes-meknes",
    nameAr: "فاس-مكناس",
    nameTif: "ⴼⴰⵙ ⵎⴽⵏⴰⵙ",
    directorates: [
      { id: "fes", nameAr: "فاس", nameTif: "ⴼⴰⵙ" },
      { id: "meknes", nameAr: "مكناس", nameTif: "ⵎⴽⵏⴰⵙ" },
      { id: "ifrane", nameAr: "إفران" },
      { id: "boulemane", nameAr: "بولمان" },
      { id: "sefrou", nameAr: "صفرو" },
      { id: "taounate", nameAr: "تاونات" },
      { id: "taza", nameAr: "تازة" },
      { id: "el-hajeb", nameAr: "الحاجب" },
      { id: "moulay-yacoub", nameAr: "مولاي يعقوب" },
    ],
  },
  {
    id: "rabat-sale-kenitra",
    nameAr: "الرباط-سلا-القنيطرة",
    nameTif: "ⵕⵕⴱⴰⵟ ⵙⵍⴰ ⵍⵇⵏⵉⵟⵔⴰ",
    directorates: [
      { id: "rabat", nameAr: "الرباط", nameTif: "ⵕⵕⴱⴰⵟ" },
      { id: "sale", nameAr: "سلا", nameTif: "ⵙⵍⴰ" },
      { id: "skhirat-temara", nameAr: "الصخيرات-تمارة" },
      { id: "kenitra", nameAr: "القنيطرة" },
      { id: "sidi-kacem", nameAr: "سيدي قاسم" },
      { id: "sidi-slimane", nameAr: "سيدي سليمان" },
      { id: "khemisset", nameAr: "الخميسات" },
    ],
  },
  {
    id: "beni-mellal-khenifra",
    nameAr: "بني ملال-خنيفرة",
    nameTif: "ⴱⵏⵉ ⵎⵍⵍⴰⵍ ⵅⵏⵉⴼⵔⴰ",
    directorates: [
      { id: "beni-mellal", nameAr: "بني ملال" },
      { id: "khenifra", nameAr: "خنيفرة" },
      { id: "khouribga", nameAr: "خريبكة" },
      { id: "fquih-ben-salah", nameAr: "الفقيه بن صالح" },
      { id: "azilal", nameAr: "أزيلال" },
    ],
  },
  {
    id: "casablanca-settat",
    nameAr: "الدار البيضاء-سطات",
    nameTif: "ⵜⴰⴷⴷⴰⵔⵜ ⵜⵓⵎⵍⵉⵍⵜ ⵥⵟⵟⴰⵜ",
    directorates: [
      { id: "casablanca-anfa", nameAr: "الدار البيضاء-أنفا" },
      { id: "al-fida-mers-sultan", nameAr: "الفداء-مرس السلطان" },
      { id: "ain-sebaa-hay-mohammadi", nameAr: "عين السبع-الحي المحمدي" },
      { id: "ain-chock", nameAr: "عين الشق" },
      { id: "hay-hassani", nameAr: "الحي الحسني" },
      { id: "moulay-rachid", nameAr: "مولاي رشيد" },
      { id: "sidi-bernoussi", nameAr: "سيدي البرنوصي" },
      { id: "ben-msick", nameAr: "بن مسيك" },
      { id: "mohammedia", nameAr: "المحمدية" },
      { id: "nouaceur", nameAr: "النواصر" },
      { id: "mediouna", nameAr: "مديونة" },
      { id: "berrechid", nameAr: "برشيد" },
      { id: "settat", nameAr: "سطات" },
      { id: "el-jadida", nameAr: "الجديدة" },
      { id: "sidi-bennour", nameAr: "سيدي بنور" },
      { id: "benslimane", nameAr: "بنسليمان" },
    ],
  },
  {
    id: "marrakech-safi",
    nameAr: "مراكش-آسفي",
    nameTif: "ⵎⵕⵕⴰⴽⵛ ⴰⵙⴼⵉ",
    directorates: [
      { id: "marrakech", nameAr: "مراكش", nameTif: "ⵎⵕⵕⴰⴽⵛ" },
      { id: "safi", nameAr: "آسفي", nameTif: "ⴰⵙⴼⵉ" },
      { id: "essaouira", nameAr: "الصويرة", nameTif: "ⵚⵚⵡⵉⵕⴰ" },
      { id: "kelaa-sraghna", nameAr: "قلعة السراغنة", nameTif: "ⵇⵍⵄⴰⵜ ⵙⵙⵔⴰⵖⵏⴰ" },
      { id: "rehamna", nameAr: "الرحامنة", nameTif: "ⵕⵕⵃⴰⵎⵏⴰ" },
      { id: "al-haouz", nameAr: "الحوز", nameTif: "ⵍⵃⵓⵣ" },
      { id: "chichaoua", nameAr: "شيشاوة", nameTif: "ⵛⵉⵛⴰⵡⴰ" },
      { id: "youssoufia", nameAr: "اليوسفية", nameTif: "ⵍⵢⵓⵙⵓⴼⵉⵢⵢⴰ" },
    ],
  },
  {
    id: "draa-tafilalet",
    nameAr: "درعة-تافيلالت",
    nameTif: "ⴷⵔⴰ ⵜⴰⴼⵉⵍⴰⵍⵜ",
    directorates: [
      { id: "errachidia", nameAr: "الرشيدية" },
      { id: "ouarzazate", nameAr: "ورزازات", nameTif: "ⵡⴰⵔⵣⴰⵣⴰⵜ" },
      { id: "tinghir", nameAr: "تنغير", nameTif: "ⵜⵉⵏⵖⵉⵔ" },
      { id: "zagora", nameAr: "زاكورة", nameTif: "ⵣⴰⴳⵓⵔⴰ" },
      { id: "midelt", nameAr: "ميدلت", nameTif: "ⵎⵉⴷⵍⵜ" },
    ],
  },
  {
    id: "souss-massa",
    nameAr: "سوس ماسة",
    nameTif: "ⵙⵓⵙ ⵎⴰⵙⵙⴰ",
    directorates: [
      { id: "agadir-ida-outanane", nameAr: "أكادير إداوتنان", nameTif: "ⴰⴳⴰⴷⵉⵔ ⵉⴷⴰⵡⵜⴰⵏⴰⵏ" },
      { id: "inezgane-ait-melloul", nameAr: "إنزكان آيت ملول", nameTif: "ⵉⵏⵣⴳⴳⴰⵏ ⴰⵢⵜ ⵎⵍⵍⵓⵍ" },
      { id: "chtouka-ait-baha", nameAr: "شتوكة آيت باها", nameTif: "ⵛⵜⵓⴽⴰ ⴰⵢⵜ ⴱⴰⵀⴰ" },
      { id: "taroudant", nameAr: "تارودانت", nameTif: "ⵜⴰⵔⵓⴷⴰⵏⵜ" },
      { id: "tiznit", nameAr: "تيزنيت", nameTif: "ⵜⵉⵣⵏⵉⵜ" },
      { id: "tata", nameAr: "طاطا", nameTif: "ⵟⴰⵟⴰ" },
    ],
  },
  {
    id: "guelmim-oued-noun",
    nameAr: "كلميم-واد نون",
    nameTif: "ⴳⵍⵎⵉⵎ ⵡⴰⴷ ⵏⵓⵏ",
    directorates: [
      { id: "guelmim", nameAr: "كلميم", nameTif: "ⴳⵍⵎⵉⵎ" },
      { id: "assa-zag", nameAr: "آسا الزاك" },
      { id: "sidi-ifni", nameAr: "سيدي إفني" },
      { id: "tan-tan", nameAr: "طانطان" },
    ],
  },
  {
    id: "laayoune-sakia-el-hamra",
    nameAr: "العيون-الساقية الحمراء",
    nameTif: "ⵍⵄⵢⵓⵏ ⵙⵙⴰⵇⵢⴰ ⵍⵃⵎⵕⴰ",
    directorates: [
      { id: "laayoune", nameAr: "العيون", nameTif: "ⵍⵄⵢⵓⵏ" },
      { id: "boujdour", nameAr: "بوجدور" },
      { id: "es-semara", nameAr: "السمارة" },
      { id: "tarfaya", nameAr: "طرفاية" },
    ],
  },
  {
    id: "dakhla-oued-ed-dahab",
    nameAr: "الداخلة-وادي الذهب",
    nameTif: "ⴷⴷⴰⵅⵍⴰ ⵡⴰⴷ ⴷⴷⴰⵀⴰⴱ",
    directorates: [
      { id: "oued-ed-dahab", nameAr: "وادي الذهب", nameTif: "ⵡⴰⴷ ⴷⴷⴰⵀⴰⴱ" },
      { id: "aousserd", nameAr: "أوسرد", nameTif: "ⴰⵡⵙⵔⴷ" },
    ],
  },
];

export const DEFAULT_REGION_ID = "souss-massa";
export const DEFAULT_DIRECTORATE_ID = "agadir-ida-outanane";
export const DEFAULT_SCHOOL = "ثانوية علال الفاسي التأهيلية";

export function getRegion(regionId: string): Region {
  return REGIONS.find((region) => region.id === regionId) ?? REGIONS[0];
}

export function getDirectorate(region: Region, directorateId: string): Directorate {
  return (
    region.directorates.find((directorate) => directorate.id === directorateId) ??
    region.directorates[0]
  );
}

export function buildAcademyLineAr(region: Region): string {
  return `الأكاديمية الجهوية للتربية والتكوين لجهة ${region.nameAr}`;
}

export function buildAcademyLineTif(region: Region): string {
  return `ⵜⴰⵙⴷⴰⵡⵉⵜ ⵜⴰⵎⵏⴰⴹⵜ ⵏ ⵓⵙⴳⵎⵉ ⴷ ⵓⵙⵎⵓⵜⵜⴳ ⵏ ⵜⵎⵏⴰⴹⵜ ⵏ ${region.nameTif}`;
}

export function buildDirectorateLineAr(directorate: Directorate): string {
  return `المديرية الإقليمية ب${directorate.nameAr}`;
}

export function buildDirectorateLineTif(directorate: Directorate): string {
  return directorate.nameTif ? `ⵜⴰⵎⵏⴰⴹⵜ ⵜⴰⵙⴳⴰⵡⴰⵏⵜ ⵏ ${directorate.nameTif}` : "";
}

export interface AdministrativeLines {
  academyAr: string;
  directorateAr: string;
  academyTif: string;
  directorateTif: string;
}

export function linesFor(region: Region, directorate: Directorate): AdministrativeLines {
  return {
    academyAr: buildAcademyLineAr(region),
    directorateAr: buildDirectorateLineAr(directorate),
    academyTif: buildAcademyLineTif(region),
    directorateTif: buildDirectorateLineTif(directorate),
  };
}
