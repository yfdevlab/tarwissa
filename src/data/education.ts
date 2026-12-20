export interface Directorate {
  id: string;
  nameAr: string;
  nameFr: string;
  /** Only filled where the Tifinagh toponym is attested; otherwise the user can type it. */
  nameTif?: string;
}

export interface Region {
  id: string;
  nameAr: string;
  nameFr: string;
  nameTif: string;
  directorates: Directorate[];
}

export const REGIONS: Region[] = [
  {
    id: "tanger-tetouan-al-hoceima",
    nameAr: "طنجة-تطوان-الحسيمة",
    nameFr: "Tanger-Tétouan-Al Hoceïma",
    nameTif: "ⵟⴰⵏⵊⴰ ⵜⵉⵟⴰⵡⵉⵏ ⵍⵃⵓⵙⵉⵎⴰ",
    directorates: [
      { id: "tanger-assilah", nameAr: "طنجة-أصيلة", nameFr: "Tanger-Assilah" },
      { id: "tetouan", nameAr: "تطوان", nameFr: "Tétouan" },
      { id: "mdiq-fnideq", nameAr: "المضيق-الفنيدق", nameFr: "M’diq-Fnideq" },
      { id: "al-hoceima", nameAr: "الحسيمة", nameFr: "Al Hoceïma" },
      { id: "chefchaouen", nameAr: "شفشاون", nameFr: "Chefchaouen" },
      { id: "larache", nameAr: "العرائش", nameFr: "Larache" },
      { id: "ouazzane", nameAr: "وزان", nameFr: "Ouezzane" },
      { id: "fahs-anjra", nameAr: "الفحص-أنجرة", nameFr: "Fahs-Anjra" },
    ],
  },
  {
    id: "oriental",
    nameAr: "الشرق",
    nameFr: "L’Oriental",
    nameTif: "ⵓⴳⵎⵓⴹ",
    directorates: [
      { id: "oujda-angad", nameAr: "وجدة-أنكاد", nameFr: "Oujda-Angad" },
      { id: "berkane", nameAr: "بركان", nameFr: "Berkane" },
      { id: "nador", nameAr: "الناظور", nameFr: "Nador" },
      { id: "driouch", nameAr: "الدريوش", nameFr: "Driouch" },
      { id: "jerada", nameAr: "جرادة", nameFr: "Jerada" },
      { id: "taourirt", nameAr: "تاوريرت", nameFr: "Taourirt" },
      { id: "figuig", nameAr: "فجيج", nameFr: "Figuig" },
      { id: "guercif", nameAr: "جرسيف", nameFr: "Guercif" },
    ],
  },
  {
    id: "fes-meknes",
    nameAr: "فاس-مكناس",
    nameFr: "Fès-Meknès",
    nameTif: "ⴼⴰⵙ ⵎⴽⵏⴰⵙ",
    directorates: [
      { id: "fes", nameAr: "فاس", nameFr: "Fès", nameTif: "ⴼⴰⵙ" },
      { id: "meknes", nameAr: "مكناس", nameFr: "Meknès", nameTif: "ⵎⴽⵏⴰⵙ" },
      { id: "ifrane", nameAr: "إفران", nameFr: "Ifrane" },
      { id: "boulemane", nameAr: "بولمان", nameFr: "Boulemane" },
      { id: "sefrou", nameAr: "صفرو", nameFr: "Sefrou" },
      { id: "taounate", nameAr: "تاونات", nameFr: "Taounate" },
      { id: "taza", nameAr: "تازة", nameFr: "Taza" },
      { id: "el-hajeb", nameAr: "الحاجب", nameFr: "El Hajeb" },
      { id: "moulay-yacoub", nameAr: "مولاي يعقوب", nameFr: "Moulay Yacoub" },
    ],
  },
  {
    id: "rabat-sale-kenitra",
    nameAr: "الرباط-سلا-القنيطرة",
    nameFr: "Rabat-Salé-Kénitra",
    nameTif: "ⵕⵕⴱⴰⵟ ⵙⵍⴰ ⵍⵇⵏⵉⵟⵔⴰ",
    directorates: [
      { id: "rabat", nameAr: "الرباط", nameFr: "Rabat", nameTif: "ⵕⵕⴱⴰⵟ" },
      { id: "sale", nameAr: "سلا", nameFr: "Salé", nameTif: "ⵙⵍⴰ" },
      { id: "skhirat-temara", nameAr: "الصخيرات-تمارة", nameFr: "Skhirate-Témara" },
      { id: "kenitra", nameAr: "القنيطرة", nameFr: "Kénitra" },
      { id: "sidi-kacem", nameAr: "سيدي قاسم", nameFr: "Sidi Kacem" },
      { id: "sidi-slimane", nameAr: "سيدي سليمان", nameFr: "Sidi Slimane" },
      { id: "khemisset", nameAr: "الخميسات", nameFr: "Khémisset" },
    ],
  },
  {
    id: "beni-mellal-khenifra",
    nameAr: "بني ملال-خنيفرة",
    nameFr: "Béni Mellal-Khénifra",
    nameTif: "ⴱⵏⵉ ⵎⵍⵍⴰⵍ ⵅⵏⵉⴼⵔⴰ",
    directorates: [
      { id: "beni-mellal", nameAr: "بني ملال", nameFr: "Béni Mellal" },
      { id: "khenifra", nameAr: "خنيفرة", nameFr: "Khénifra" },
      { id: "khouribga", nameAr: "خريبكة", nameFr: "Khouribga" },
      { id: "fquih-ben-salah", nameAr: "الفقيه بن صالح", nameFr: "Fquih Ben Salah" },
      { id: "azilal", nameAr: "أزيلال", nameFr: "Azilal" },
    ],
  },
  {
    id: "casablanca-settat",
    nameAr: "الدار البيضاء-سطات",
    nameFr: "Casablanca-Settat",
    nameTif: "ⵜⴰⴷⴷⴰⵔⵜ ⵜⵓⵎⵍⵉⵍⵜ ⵥⵟⵟⴰⵜ",
    directorates: [
      { id: "casablanca-anfa", nameAr: "الدار البيضاء-أنفا", nameFr: "Casablanca-Anfa" },
      { id: "al-fida-mers-sultan", nameAr: "الفداء-مرس السلطان", nameFr: "Al Fida-Mers Sultan" },
      {
        id: "ain-sebaa-hay-mohammadi",
        nameAr: "عين السبع-الحي المحمدي",
        nameFr: "Aïn Sebaâ-Hay Mohammadi",
      },
      { id: "ain-chock", nameAr: "عين الشق", nameFr: "Aïn Chock" },
      { id: "hay-hassani", nameAr: "الحي الحسني", nameFr: "Hay Hassani" },
      { id: "moulay-rachid", nameAr: "مولاي رشيد", nameFr: "Moulay Rachid" },
      { id: "sidi-bernoussi", nameAr: "سيدي البرنوصي", nameFr: "Sidi Bernoussi" },
      { id: "ben-msick", nameAr: "بن مسيك", nameFr: "Ben M’sick" },
      { id: "mohammedia", nameAr: "المحمدية", nameFr: "Mohammedia" },
      { id: "nouaceur", nameAr: "النواصر", nameFr: "Nouaceur" },
      { id: "mediouna", nameAr: "مديونة", nameFr: "Médiouna" },
      { id: "berrechid", nameAr: "برشيد", nameFr: "Berrechid" },
      { id: "settat", nameAr: "سطات", nameFr: "Settat" },
      { id: "el-jadida", nameAr: "الجديدة", nameFr: "El Jadida" },
      { id: "sidi-bennour", nameAr: "سيدي بنور", nameFr: "Sidi Bennour" },
      { id: "benslimane", nameAr: "بنسليمان", nameFr: "Benslimane" },
    ],
  },
  {
    id: "marrakech-safi",
    nameAr: "مراكش-آسفي",
    nameFr: "Marrakech-Safi",
    nameTif: "ⵎⵕⵕⴰⴽⵛ ⴰⵙⴼⵉ",
    directorates: [
      { id: "marrakech", nameAr: "مراكش", nameFr: "Marrakech", nameTif: "ⵎⵕⵕⴰⴽⵛ" },
      { id: "safi", nameAr: "آسفي", nameFr: "Safi", nameTif: "ⴰⵙⴼⵉ" },
      { id: "essaouira", nameAr: "الصويرة", nameFr: "Essaouira", nameTif: "ⵚⵚⵡⵉⵕⴰ" },
      {
        id: "kelaa-sraghna",
        nameAr: "قلعة السراغنة",
        nameFr: "El Kelâa des Sraghna",
        nameTif: "ⵇⵍⵄⴰⵜ ⵙⵙⵔⴰⵖⵏⴰ",
      },
      { id: "rehamna", nameAr: "الرحامنة", nameFr: "Rehamna", nameTif: "ⵕⵕⵃⴰⵎⵏⴰ" },
      { id: "al-haouz", nameAr: "الحوز", nameFr: "Al Haouz", nameTif: "ⵍⵃⵓⵣ" },
      { id: "chichaoua", nameAr: "شيشاوة", nameFr: "Chichaoua", nameTif: "ⵛⵉⵛⴰⵡⴰ" },
      { id: "youssoufia", nameAr: "اليوسفية", nameFr: "Youssoufia", nameTif: "ⵍⵢⵓⵙⵓⴼⵉⵢⵢⴰ" },
    ],
  },
  {
    id: "draa-tafilalet",
    nameAr: "درعة-تافيلالت",
    nameFr: "Drâa-Tafilalet",
    nameTif: "ⴷⵔⴰ ⵜⴰⴼⵉⵍⴰⵍⵜ",
    directorates: [
      { id: "errachidia", nameAr: "الرشيدية", nameFr: "Errachidia" },
      { id: "ouarzazate", nameAr: "ورزازات", nameFr: "Ouarzazate", nameTif: "ⵡⴰⵔⵣⴰⵣⴰⵜ" },
      { id: "tinghir", nameAr: "تنغير", nameFr: "Tinghir", nameTif: "ⵜⵉⵏⵖⵉⵔ" },
      { id: "zagora", nameAr: "زاكورة", nameFr: "Zagora", nameTif: "ⵣⴰⴳⵓⵔⴰ" },
      { id: "midelt", nameAr: "ميدلت", nameFr: "Midelt", nameTif: "ⵎⵉⴷⵍⵜ" },
    ],
  },
  {
    id: "souss-massa",
    nameAr: "سوس ماسة",
    nameFr: "Souss-Massa",
    nameTif: "ⵙⵓⵙ ⵎⴰⵙⵙⴰ",
    directorates: [
      {
        id: "agadir-ida-outanane",
        nameAr: "أكادير إداوتنان",
        nameFr: "Agadir Ida-Outanane",
        nameTif: "ⴰⴳⴰⴷⵉⵔ ⵉⴷⴰⵡⵜⴰⵏⴰⵏ",
      },
      {
        id: "inezgane-ait-melloul",
        nameAr: "إنزكان آيت ملول",
        nameFr: "Inezgane-Aït Melloul",
        nameTif: "ⵉⵏⵣⴳⴳⴰⵏ ⴰⵢⵜ ⵎⵍⵍⵓⵍ",
      },
      {
        id: "chtouka-ait-baha",
        nameAr: "شتوكة آيت باها",
        nameFr: "Chtouka-Aït Baha",
        nameTif: "ⵛⵜⵓⴽⴰ ⴰⵢⵜ ⴱⴰⵀⴰ",
      },
      { id: "taroudant", nameAr: "تارودانت", nameFr: "Taroudant", nameTif: "ⵜⴰⵔⵓⴷⴰⵏⵜ" },
      { id: "tiznit", nameAr: "تيزنيت", nameFr: "Tiznit", nameTif: "ⵜⵉⵣⵏⵉⵜ" },
      { id: "tata", nameAr: "طاطا", nameFr: "Tata", nameTif: "ⵟⴰⵟⴰ" },
    ],
  },
  {
    id: "guelmim-oued-noun",
    nameAr: "كلميم-واد نون",
    nameFr: "Guelmim-Oued Noun",
    nameTif: "ⴳⵍⵎⵉⵎ ⵡⴰⴷ ⵏⵓⵏ",
    directorates: [
      { id: "guelmim", nameAr: "كلميم", nameFr: "Guelmim", nameTif: "ⴳⵍⵎⵉⵎ" },
      { id: "assa-zag", nameAr: "آسا الزاك", nameFr: "Assa-Zag" },
      { id: "sidi-ifni", nameAr: "سيدي إفني", nameFr: "Sidi Ifni" },
      { id: "tan-tan", nameAr: "طانطان", nameFr: "Tan-Tan" },
    ],
  },
  {
    id: "laayoune-sakia-el-hamra",
    nameAr: "العيون-الساقية الحمراء",
    nameFr: "Laâyoune-Sakia El Hamra",
    nameTif: "ⵍⵄⵢⵓⵏ ⵙⵙⴰⵇⵢⴰ ⵍⵃⵎⵕⴰ",
    directorates: [
      { id: "laayoune", nameAr: "العيون", nameFr: "Laâyoune", nameTif: "ⵍⵄⵢⵓⵏ" },
      { id: "boujdour", nameAr: "بوجدور", nameFr: "Boujdour" },
      { id: "es-semara", nameAr: "السمارة", nameFr: "Es-Semara" },
      { id: "tarfaya", nameAr: "طرفاية", nameFr: "Tarfaya" },
    ],
  },
  {
    id: "dakhla-oued-ed-dahab",
    nameAr: "الداخلة-وادي الذهب",
    nameFr: "Dakhla-Oued Ed-Dahab",
    nameTif: "ⴷⴷⴰⵅⵍⴰ ⵡⴰⴷ ⴷⴷⴰⵀⴰⴱ",
    directorates: [
      { id: "oued-ed-dahab", nameAr: "وادي الذهب", nameFr: "Oued Ed-Dahab", nameTif: "ⵡⴰⴷ ⴷⴷⴰⵀⴰⴱ" },
      { id: "aousserd", nameAr: "أوسرد", nameFr: "Aousserd", nameTif: "ⴰⵡⵙⵔⴷ" },
    ],
  },
];

export const DEFAULT_REGION_ID = "souss-massa";
export const DEFAULT_DIRECTORATE_ID = "agadir-ida-outanane";
export const DEFAULT_SCHOOL = "ثانوية علال الفاسي التأهيلية";

export interface SchoolExample {
  id: string;
  labelAr: string;
  schoolAr: string;
  schoolFr: string;
}

export const SCHOOL_EXAMPLES: readonly SchoolExample[] = [
  {
    id: "primary",
    labelAr: "مدرسة ابتدائية",
    schoolAr: "مدرسة النخيل الابتدائية",
    schoolFr: "École Ennakhil Primaire",
  },
  {
    id: "group",
    labelAr: "مجموعة مدارس",
    schoolAr: "مجموعة مدارس الأطلس",
    schoolFr: "Groupe Scolaire Al Atlas",
  },
  {
    id: "middle",
    labelAr: "ثانوية إعدادية",
    schoolAr: "الثانوية الإعدادية الأمل",
    schoolFr: "Collège Al Amal",
  },
  {
    id: "high",
    labelAr: "ثانوية تأهيلية",
    schoolAr: "الثانوية التأهيلية ابن رشد",
    schoolFr: "Lycée Ibn Rochd",
  },
  {
    id: "vocational",
    labelAr: "مركز تكوين مهني",
    schoolAr: "مركز التكوين المهني والتمهين",
    schoolFr: "Centre de Formation Professionnelle",
  },
];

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

export function buildAcademyLineFr(region: Region): string {
  const name = region.nameFr.startsWith("L’") ? `l’${region.nameFr.slice(2)}` : region.nameFr;
  return `Académie Régionale d’Éducation et de Formation de la Région de ${name}`;
}

export function buildAcademyLineTif(region: Region): string {
  return `ⵜⴰⵙⴷⴰⵡⵉⵜ ⵜⴰⵎⵏⴰⴹⵜ ⵏ ⵓⵙⴳⵎⵉ ⴷ ⵓⵙⵎⵓⵜⵜⴳ ⵏ ⵜⵎⵏⴰⴹⵜ ⵏ ${region.nameTif}`;
}

const FRENCH_VOWEL_START = /^[aeiouàâäéèêëîïôöùûü]/i;

export function buildDirectorateLineAr(directorate: Directorate): string {
  return `المديرية الإقليمية ب${directorate.nameAr}`;
}

export function buildDirectorateLineFr(directorate: Directorate): string {
  const preposition = FRENCH_VOWEL_START.test(directorate.nameFr) ? "d’" : "de ";
  return `Direction Provinciale ${preposition}${directorate.nameFr}`;
}

export function buildDirectorateLineTif(directorate: Directorate): string {
  return directorate.nameTif ? `ⵜⴰⵎⵏⴰⴹⵜ ⵜⴰⵙⴳⴰⵡⴰⵏⵜ ⵏ ${directorate.nameTif}` : "";
}

export interface AdministrativeLines {
  academyAr: string;
  directorateAr: string;
  academyFr: string;
  directorateFr: string;
  academyTif: string;
  directorateTif: string;
}

export function linesFor(region: Region, directorate: Directorate): AdministrativeLines {
  return {
    academyAr: buildAcademyLineAr(region),
    directorateAr: buildDirectorateLineAr(directorate),
    academyFr: buildAcademyLineFr(region),
    directorateFr: buildDirectorateLineFr(directorate),
    academyTif: buildAcademyLineTif(region),
    directorateTif: buildDirectorateLineTif(directorate),
  };
}
