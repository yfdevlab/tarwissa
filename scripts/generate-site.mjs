import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const MEDIA = path.join(PUBLIC, "media");
const SITE_URL = (process.env.SITE_URL || "https://tarwissa.yfdevlab.com").replace(/\/+$/, "");
const WIDTH = 1200;
const FORCE = process.argv.includes("--force");
const FORCE_REGIONS = FORCE || process.argv.includes("--force-regions");
const SKIP_ASSETS = process.argv.includes("--skip-assets");
const MANIFEST_PATH = path.join(MEDIA, "manifest.json");

const MODES = [
  {
    id: "square",
    labelAr: "مربّع",
    labelFr: "carré",
    keywords: ["مربع", "square logo", "logo carré"],
  },
  {
    id: "centered",
    labelAr: "في الوسط",
    labelFr: "centré",
    keywords: ["في الوسط", "centered", "centré"],
  },
  {
    id: "wide",
    labelAr: "عريض",
    labelFr: "large",
    keywords: ["عريض", "wide", "large", "header large"],
  },
];

const LOGO_LANGS = [
  {
    id: "ar",
    labelAr: "العربية فقط",
    labelFr: "arabe uniquement",
    keywords: ["عربية فقط", "arabic only", "arabe"],
  },
  {
    id: "ar-fr",
    labelAr: "العربية + الفرنسية",
    labelFr: "arabe + français",
    keywords: ["عربية فرنسية", "arabic french", "bilingue arabe français"],
  },
  {
    id: "ar-am",
    labelAr: "العربية + الأمازيغية (تيفيناغ)",
    labelFr: "arabe + amazigh (tifinagh)",
    keywords: ["عربية أمازيغية", "tifinagh", "amazigh", "arabe tifinagh"],
  },
];

const FR_ONLY_LANG = {
  id: "fr",
  labelAr: "الفرنسية فقط",
  labelFr: "français uniquement",
  keywords: ["فرنسية فقط", "french only", "français uniquement"],
};
const AM_ONLY_LANG = {
  id: "am",
  labelAr: "الأمازيغية فقط (تيفيناغ)",
  labelFr: "amazigh uniquement (tifinagh)",
  keywords: ["أمازيغية فقط", "amazigh only", "tifinagh uniquement"],
};
const REGIONAL_VARIANTS = [
  {
    mode: MODES.find((mode) => mode.id === "wide"),
    lang: LOGO_LANGS.find((lang) => lang.id === "ar-fr"),
  },
  {
    mode: MODES.find((mode) => mode.id === "wide"),
    lang: LOGO_LANGS.find((lang) => lang.id === "ar-am"),
  },
  {
    mode: MODES.find((mode) => mode.id === "centered"),
    lang: LOGO_LANGS.find((lang) => lang.id === "ar"),
  },
  { mode: MODES.find((mode) => mode.id === "centered"), lang: FR_ONLY_LANG },
  { mode: MODES.find((mode) => mode.id === "centered"), lang: AM_ONLY_LANG },
];

const AUTHOR_ORG = {
  "@type": "Organization",
  name: "YF Dev Lab",
  url: "https://yfdevlab.com",
  email: "contact@yfdevlab.com",
  contactPoint: {
    "@type": "ContactPoint",
    email: "contact@yfdevlab.com",
    contactType: "customer support",
  },
};

const COMMON_KEYWORDS = [
  "ترويسة",
  "ترويسة إدارية",
  "ترويسة مدرسية",
  "ترويسة ورقية",
  "ترويسة جاهزة",
  "ورق ممهر",
  "ورق ذو ترويسة",
  "رأس صفحة",
  "رأسية",
  "شعار وزارة التربية الوطنية",
  "وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل",
  "المملكة المغربية",
  "الأكاديمية الجهوية للتربية والتكوين",
  "المديرية الإقليمية",
  "مؤسسة تعليمية",
  "مدرسة",
  "ثانوية",
  "إعدادية",
  "تحميل PNG",
  "تحميل JPG",
  "ملف Word",
  "docx",
  "en-tête",
  "en-tête administratif",
  "en-tête scolaire",
  "papier à en-tête",
  "papier entête",
  "en-tête Word",
  "modèle d'en-tête",
  "logo ministère éducation nationale Maroc",
  "logo ministère de l'éducation nationale",
  "en-tête académie régionale",
  "direction provinciale",
  "Maroc",
  "header",
  "letterhead",
  "school header",
  "official letterhead",
  "document header",
  "Morocco ministry of education logo",
  "Moroccan school header template",
  "Word header template",
  "PNG header",
  "JPG header",
  "Arabic French header",
  "Amazigh Tifinagh header",
  "printable header",
];

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function siteUrl(relativePath) {
  if (/^https?:\/\//.test(relativePath)) return relativePath;
  return `${SITE_URL}${relativePath.startsWith("/") ? relativePath : `/${relativePath}`}`;
}

function uniqueKeywords(values) {
  return [...new Set(values.filter(Boolean).map((value) => String(value).trim()))];
}

function jsonLdScript(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

function renderHead({ title, description, keywords, canonicalPath, ogImage, ogImageAlt, jsonLd }) {
  const canonical = siteUrl(canonicalPath);
  const imageUrl = siteUrl(ogImage);
  return `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#123f2c" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="keywords" content="${esc(uniqueKeywords(keywords).join(", "))}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <meta name="author" content="ترويسة — Tarwissa" />
    <link rel="canonical" href="${esc(canonical)}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="preload" href="/fonts/cairo-arabic.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="/site.css" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="ترويسة — Tarwissa" />
    <meta property="og:locale" content="ar_MA" />
    <meta property="og:locale:alternate" content="fr_FR" />
    <meta property="og:locale:alternate" content="en_US" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${esc(canonical)}" />
    <meta property="og:image" content="${esc(imageUrl)}" />
    <meta property="og:image:alt" content="${esc(ogImageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${esc(imageUrl)}" />
    <meta name="twitter:image:alt" content="${esc(ogImageAlt)}" />
    ${jsonLd ? jsonLdScript(jsonLd) : ""}
  </head>`;
}

function brandMarkSvg() {
  return `<svg width="42" height="42" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="brand-mark-bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#17583b" />
                <stop offset="1" stop-color="#0c3322" />
              </linearGradient>
            </defs>
            <rect width="48" height="48" rx="13" fill="url(#brand-mark-bg)" />
            <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="12.25" fill="none" stroke="#e7c985" stroke-opacity="0.35" />
            <g fill="none" stroke="#d9b46a" stroke-width="2" stroke-linejoin="round">
              <rect x="14" y="14" width="20" height="20" rx="1.5" />
              <rect x="14" y="14" width="20" height="20" rx="1.5" transform="rotate(45 24 24)" />
            </g>
            <circle cx="24" cy="24" r="3" fill="#f8f3e8" />
          </svg>`;
}

function siteHeader(active = "") {
  return `<header class="topbar">
      <div class="topbar-inner">
        <a class="brand" href="/" aria-label="ترويسة — الصفحة الرئيسية">
          ${brandMarkSvg()}
          <span class="brand-text">
            <span class="brand-name">ترويسة</span>
            <span class="brand-tag">ترويسات المؤسسات التعليمية</span>
          </span>
        </a>
        <nav class="topbar-nav" aria-label="التنقل الرئيسي">
          <a href="/"${active === "home" ? ' aria-current="page"' : ""}>الرئيسية</a>
          <a href="/logos/"${active === "logos" ? ' aria-current="page"' : ""}>شعارات جاهزة</a>
          <a href="/regions/"${active === "regions" ? ' aria-current="page"' : ""}>الجهات والمديريات</a>
        </nav>
        <div class="topbar-actions">
          <a class="btn btn-primary btn-small" href="/customize/">أنشئ ترويستك الآن</a>
        </div>
      </div>
    </header>`;
}

function ctaBand(title = "أضف اسم مؤسستك وخصّص ترويستك في دقيقة") {
  return `<section class="cta-band" aria-label="تخصيص الترويسة">
      <div>
        <h2>${esc(title)}</h2>
        <p>اختر الجهة والمديرية، أضف اسم مؤسستك، ثم نزّل ترويستك بصيغة PNG أو JPG أو Word. كل شيء يعمل داخل متصفحك دون رفع أي ملف.</p>
      </div>
      <a class="btn btn-big" href="/customize/">خصّص ترويستك الآن ←</a>
    </section>`;
}

function siteFooter() {
  return `<footer class="site-footer">
      <div class="wrap site-footer-inner">
        <div>
          <a class="brand" href="/" aria-label="ترويسة — الصفحة الرئيسية">
            ${brandMarkSvg()}
            <span class="brand-text">
              <span class="brand-name">ترويسة</span>
              <span class="brand-tag">ترويسات المؤسسات التعليمية</span>
            </span>
          </a>
          <p>أداة مستقلة لإنشاء وتحميل ترويسات إدارية أنيقة للمؤسسات التعليمية: PNG، JPG، وملفات Word جاهزة للكتابة. لا تُرفع بياناتك إلى أي خادم.</p>
        </div>
        <div class="footer-links">
          <a href="/">الرئيسية</a>
          <a href="/logos/">شعارات الوزارة الجاهزة</a>
          <a href="/regions/">جميع الجهات والمديريات</a>
          <a href="/customize/">صانع الترويسة</a>
        </div>
        <p class="footer-credit">صُنع بواسطة <a href="https://yfdevlab.com" target="_blank" rel="noopener noreferrer">YF Dev Lab</a> — تواصل معنا على <a href="mailto:contact@yfdevlab.com" dir="ltr">contact@yfdevlab.com</a></p>
        <p class="footer-keywords">كلمات مفتاحية: ترويسة، ترويسة مدرسية، ترويسة إدارية، ورق ممهر، رأس صفحة، شعار وزارة التربية الوطنية، أكاديمية جهوية، مديرية إقليمية، المغرب — En-tête administratif, papier à en-tête, en-tête scolaire, logo ministère de l'éducation nationale Maroc — School letterhead, official document header, Morocco ministry of education logo, Word header, PNG header, JPG header.</p>
      </div>
    </footer>`;
}

function downloadButtons({ png, jpg, docx, title }) {
  return `<div class="download-row">
          <a class="btn btn-primary btn-small" href="${esc(png)}" download aria-label="تحميل PNG: ${esc(title)}">تحميل PNG</a>
          <a class="btn btn-outline btn-small" href="${esc(jpg)}" download aria-label="تحميل JPG: ${esc(title)}">تحميل JPG</a>
          <a class="btn btn-word btn-small" href="${esc(docx)}" download aria-label="تحميل Word: ${esc(title)}">تحميل Word</a>
        </div>`;
}

function variantCard({ basePath, width, height, title, description, alt, heading = "h3" }) {
  const png = `${basePath}.png`;
  const jpg = `${basePath}.jpg`;
  const docx = `${basePath}.docx`;
  return `<article class="variant-card">
        <div class="variant-preview">
          <img src="${esc(png)}" alt="${esc(alt)}" title="${esc(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async" />
        </div>
        <div class="variant-body">
          <${heading}>${esc(title)}</${heading}>
          <p>${esc(description)}</p>
          ${downloadButtons({ png, jpg, docx, title })}
        </div>
      </article>`;
}

function variantJsonLd({ title, alt, basePath, width, height }) {
  const png = siteUrl(`${basePath}.png`);
  const jpg = siteUrl(`${basePath}.jpg`);
  const docx = siteUrl(`${basePath}.docx`);
  return {
    "@type": "CreativeWork",
    name: title,
    description: alt,
    image: png,
    thumbnailUrl: png,
    encoding: [
      { "@type": "MediaObject", contentUrl: png, encodingFormat: "image/png", width, height },
      { "@type": "MediaObject", contentUrl: jpg, encodingFormat: "image/jpeg", width, height },
      {
        "@type": "DigitalDocument",
        contentUrl: docx,
        encodingFormat: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        name: `${title} — Word`,
      },
    ],
  };
}

function itemListJsonLd(items) {
  return {
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item,
    })),
  };
}

function breadcrumbJsonLd(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: siteUrl(item.path),
    })),
  };
}

function renderPage({ head, body }) {
  return `${head}
  <body>
    ${body}
  </body>
</html>
`;
}

async function copyFonts() {
  const fontsDir = path.join(PUBLIC, "fonts");
  await fs.mkdir(fontsDir, { recursive: true });
  const copies = [
    [
      "node_modules/@fontsource-variable/cairo/files/cairo-arabic-wght-normal.woff2",
      "cairo-arabic.woff2",
    ],
    [
      "node_modules/@fontsource-variable/cairo/files/cairo-latin-wght-normal.woff2",
      "cairo-latin.woff2",
    ],
    [
      "node_modules/@fontsource/reem-kufi/files/reem-kufi-arabic-600-normal.woff2",
      "reem-kufi-arabic-600.woff2",
    ],
    [
      "node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2",
      "ibm-plex-arabic-400.woff2",
    ],
    [
      "node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-500-normal.woff2",
      "ibm-plex-arabic-500.woff2",
    ],
    [
      "node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2",
      "ibm-plex-arabic-600.woff2",
    ],
    [
      "node_modules/@fontsource/noto-sans-tifinagh/files/noto-sans-tifinagh-tifinagh-400-normal.woff2",
      "noto-sans-tifinagh-400.woff2",
    ],
  ];
  for (const [from, to] of copies) {
    await fs.copyFile(path.join(ROOT, from), path.join(fontsDir, to));
  }
}

async function startDevServer() {
  const proc = spawn(
    "pnpm",
    ["exec", "vp", "dev", "--host", "127.0.0.1", "--port", "5175", "--strictPort", "--bypass-lock"],
    { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] },
  );
  let output = "";
  proc.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  proc.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch("http://127.0.0.1:5175/tools/generator/");
      if (response.ok) return proc;
    } catch {
      // Server still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  proc.kill("SIGTERM");
  throw new Error(`Vite dev server did not start.\n${output}`);
}

async function main() {
  await fs.mkdir(MEDIA, { recursive: true });
  await copyFonts();

  let manifest = { variants: {} };
  if (fsSync.existsSync(MANIFEST_PATH)) {
    try {
      manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, "utf8"));
      manifest.variants ??= {};
    } catch {
      manifest = { variants: {} };
    }
  }

  let server = null;
  let browser = null;
  let page = null;
  let siteData = null;

  async function ensureBrowser() {
    if (page) return;
    server = await startDevServer();
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
      headless: true,
      args: ["--no-sandbox"],
    });
    page = await browser.newPage();
    await page.goto("http://127.0.0.1:5175/tools/generator/", { waitUntil: "networkidle" });
    await page.waitForFunction(() => Boolean(window.__tarwissa), null, { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    siteData = await page.evaluate(() => window.__tarwissa.siteData());
  }

  async function generateAsset(key, spec, baseDir, baseName, force = FORCE) {
    const dir = path.join(PUBLIC, baseDir);
    const pngPath = path.join(dir, `${baseName}.png`);
    const jpgPath = path.join(dir, `${baseName}.jpg`);
    const docxPath = path.join(dir, `${baseName}.docx`);
    const existing = manifest.variants[key];
    if (
      !force &&
      existing &&
      fsSync.existsSync(pngPath) &&
      fsSync.existsSync(jpgPath) &&
      fsSync.existsSync(docxPath)
    ) {
      return existing;
    }
    if (SKIP_ASSETS) {
      throw new Error(`Missing assets for ${key}; run without --skip-assets.`);
    }
    await ensureBrowser();
    const result = await page.evaluate(
      (variantSpec) => window.__tarwissa.generateVariant(variantSpec),
      spec,
    );
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(pngPath, Buffer.from(result.png, "base64"));
    await fs.writeFile(jpgPath, Buffer.from(result.jpg, "base64"));
    await fs.writeFile(docxPath, Buffer.from(result.docx, "base64"));
    const entry = {
      width: result.width,
      height: result.height,
      basePath: `/${baseDir}/${baseName}`,
    };
    manifest.variants[key] = entry;
    return entry;
  }

  // Load existing data if possible, otherwise start browser.
  if (SKIP_ASSETS && fsSync.existsSync(MANIFEST_PATH)) {
    // Need siteData for pages; still use browser once.
  }
  await ensureBrowser();

  // Generate logo-only variants.
  for (const mode of MODES) {
    for (const lang of LOGO_LANGS) {
      const key = `logo:${mode.id}:${lang.id}`;
      await generateAsset(
        key,
        { logoOnly: true, mode: mode.id, language: lang.id, width: WIDTH },
        "media/logos",
        `tarwissa-logo-${mode.id}-${lang.id}`,
      );
    }
  }

  // Generate regional + directorate variants.
  const expectedRegionalKeys = new Set();
  for (const region of siteData.regions) {
    for (const directorate of region.directorates) {
      for (const variant of REGIONAL_VARIANTS) {
        const { mode, lang } = variant;
        const key = `region:${region.id}:${directorate.id}:${mode.id}:${lang.id}`;
        expectedRegionalKeys.add(key);
        await generateAsset(
          key,
          {
            regionId: region.id,
            directorateId: directorate.id,
            mode: mode.id,
            language: lang.id,
            width: WIDTH,
          },
          `media/regions/${region.id}/${directorate.id}`,
          `${directorate.id}-${mode.id}-${lang.id}`,
          FORCE_REGIONS,
        );
      }
    }
  }

  // Remove obsolete regional variants from older catalogues.
  for (const key of Object.keys(manifest.variants)) {
    if (key.startsWith("region:") && !expectedRegionalKeys.has(key)) {
      const entry = manifest.variants[key];
      if (entry?.basePath) {
        for (const extension of [".png", ".jpg", ".docx"]) {
          await fs.rm(path.join(PUBLIC, `${entry.basePath}${extension}`), { force: true });
        }
      }
      delete manifest.variants[key];
    }
  }

  await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);

  if (browser) await browser.close();
  if (server) server.kill("SIGTERM");

  // Static HTML generation
  const today = new Date().toISOString().slice(0, 10);

  async function writeHtml(relativePath, html) {
    const full = path.join(PUBLIC, relativePath);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, html);
  }

  // 1) Logo-only index page.
  const logoVariants = [];
  for (const mode of MODES) {
    for (const lang of LOGO_LANGS) {
      const entry = manifest.variants[`logo:${mode.id}:${lang.id}`];
      const title = `شعار الوزارة الرسمي — نمط ${mode.labelAr} — ${lang.labelAr}`;
      const alt = `شعار وزارة التربية الوطنية المغربية الرسمي ${title} — Logo / header ministère de l'éducation nationale Maroc (${mode.labelFr}, ${lang.labelFr}) PNG JPG Word`;
      const description = `شعار الوزارة الرسمي جاهز للتحميل بصيغة PNG و JPG وملف Word، بنمط ${mode.labelAr} وباللغة ${lang.labelAr}. مناسب للترويسات الإدارية والوثائق المدرسية.`;
      logoVariants.push({ mode, lang, entry, title, alt, description });
    }
  }
  const logoItemsLd = logoVariants.map(({ entry, title, alt }) =>
    variantJsonLd({
      title,
      alt,
      basePath: entry.basePath,
      width: entry.width,
      height: entry.height,
    }),
  );
  const logoHead = renderHead({
    title: "شعارات وترويسات الوزارة الرسمية جاهزة للتحميل | PNG JPG Word — ترويسة",
    description:
      "حمّل شعار وزارة التربية الوطنية المغربية الرسمي وترويسة الوزارة جاهزة بصيغة PNG و JPG و Word لأنماط مربّع، في الوسط، وعريض، بالعربية أو العربية والفرنسية أو العربية والأمازيغية. Logo ministère de l'éducation nationale Maroc, official ministry header / letterhead.",
    keywords: [
      ...COMMON_KEYWORDS,
      "شعار الوزارة",
      "شعار وزارة التربية الوطنية PNG",
      "شعار الوزارة SVG",
      "logo ministère éducation Maroc PNG",
      ...MODES.flatMap((mode) => mode.keywords),
      ...LOGO_LANGS.flatMap((lang) => lang.keywords),
    ],
    canonicalPath: "/logos/",
    ogImage: logoVariants[0].entry.basePath + ".png",
    ogImageAlt: logoVariants[0].alt,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          name: "شعارات وترويسات الوزارة الرسمية جاهزة للتحميل",
          url: siteUrl("/logos/"),
          creator: AUTHOR_ORG,
          publisher: AUTHOR_ORG,
          inLanguage: "ar",
          description:
            "صفحة تحميل شعار وزارة التربية الوطنية المغربية الرسمي وترويسات الوزارة بصيغ PNG و JPG و Word.",
          mainEntity: itemListJsonLd(logoItemsLd),
        },
        breadcrumbJsonLd([
          { name: "الرئيسية", path: "/" },
          { name: "شعارات جاهزة", path: "/logos/" },
        ]),
      ],
    },
  });
  const logoCards = logoVariants
    .map(({ entry, title, alt, description }) =>
      variantCard({
        basePath: entry.basePath,
        width: entry.width,
        height: entry.height,
        title,
        description,
        alt,
        heading: "h2",
      }),
    )
    .join("\n");
  const logoPage = renderPage({
    head: logoHead,
    body: `${siteHeader("logos")}
    <main>
      <div class="wrap">
        <nav class="breadcrumbs" aria-label="مسار التنقل">
          <ol>
            <li><a href="/">الرئيسية</a></li>
            <li aria-current="page">شعارات جاهزة</li>
          </ol>
        </nav>
        <section class="page-hero">
          <div class="page-hero-inner">
            <span class="eyebrow">شعار الوزارة الرسمي — Logo ministère — Official header</span>
            <h1>شعارات وترويسات الوزارة الرسمية جاهزة للتحميل</h1>
            <p class="lede">حمّل الشعار الرسمي لوزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل بدون اسم مؤسسة، بجميع الأنماط: مربّع، في الوسط، وعريض، وبالعربية فقط أو العربية والفرنسية أو العربية والأمازيغية (تيفيناغ). كل نسخة متاحة بصيغة PNG و JPG وملف Word جاهز للكتابة، مع إمكانية تخصيص ترويستك وإضافة اسم مؤسستك من صانع الترويسة.</p>
            <div class="hero-actions">
              <a class="btn btn-big btn-primary" href="/customize/">خصّص ترويستك الآن ←</a>
              <a class="btn btn-big btn-outline" href="/regions/">ترويسات الجهات والمديريات</a>
            </div>
          </div>
        </section>
        <section class="section" aria-label="أنماط الشعار الرسمي">
          <div class="variant-grid variant-grid--logos">
            ${logoCards}
          </div>
        </section>
        <p class="note section">هذه الصور والملفات جاهزة للاستعمال المباشر في Word والطباعة والعروض. لاستعمال رسمي، احترم دليل استعمال الشعار الرسمي المعتمد لدى مؤسستك.</p>
        ${ctaBand()}
      </div>
    </main>
    ${siteFooter()}`,
  });
  await writeHtml("logos/index.html", logoPage);

  // 2) Regional + directorate pages.
  const regionalPages = [];
  for (const region of siteData.regions) {
    for (const directorate of region.directorates) {
      const lines = directorate.lines;
      const pagePath = `/regions/${region.id}/${directorate.id}/`;
      const variants = [];
      for (const variant of REGIONAL_VARIANTS) {
        const { mode, lang } = variant;
        const key = `region:${region.id}:${directorate.id}:${mode.id}:${lang.id}`;
        const entry = manifest.variants[key];
        const title = `ترويسة ${mode.labelAr} — ${lang.labelAr}`;
        const alt = `ترويسة ${lines.academyAr} و${lines.directorateAr} — نمط ${mode.labelAr} — ${lang.labelAr} — En-tête ${region.nameFr} ${directorate.nameFr} — header PNG JPG Word`;
        const description = `ترويسة ${lines.academyAr} و${lines.directorateAr} جاهزة للتحميل بصيغة PNG و JPG وملف Word، بنمط ${mode.labelAr} — ${lang.labelAr}. بدون اسم مؤسسة، جاهزة للطباعة والاستعمال في Word.`;
        variants.push({ mode, lang, entry, title, alt, description });
      }
      const itemsLd = variants.map(({ entry, title, alt }) =>
        variantJsonLd({
          title,
          alt,
          basePath: entry.basePath,
          width: entry.width,
          height: entry.height,
        }),
      );
      const title = `ترويسة ${region.nameAr} — ${directorate.nameAr} | PNG JPG Word — ترويسة`;
      const description = `ترويسة ${lines.academyAr} و${lines.directorateAr} جاهزة للتحميل بصيغة PNG و JPG وملف Word: نمط عريض بالعربية والفرنسية أو العربية والأمازيغية، ونمط في الوسط بالعربية فقط أو الفرنسية فقط أو الأمازيغية فقط. En-tête ${directorate.nameFr} (${region.nameFr}) — header / letterhead Morocco.`;
      const keywords = [
        ...COMMON_KEYWORDS,
        `ترويسة ${region.nameAr}`,
        `ترويسة ${directorate.nameAr}`,
        `ترويسة أكاديمية ${region.nameAr}`,
        `ترويسة مديرية ${directorate.nameAr}`,
        `أكاديمية ${region.nameAr}`,
        `مديرية ${directorate.nameAr}`,
        `الأكاديمية الجهوية للتربية والتكوين لجهة ${region.nameAr}`,
        `المديرية الإقليمية ${directorate.nameAr}`,
        region.nameFr,
        directorate.nameFr,
        region.nameTif,
        directorate.nameTif,
        `en-tête ${region.nameFr}`,
        `en-tête ${directorate.nameFr}`,
        `en-tête académie régionale ${region.nameFr}`,
        `direction provinciale ${directorate.nameFr}`,
        `header ${region.nameFr}`,
        `letterhead ${directorate.nameFr}`,
        `logo académie ${region.nameFr}`,
        lines.academyAr,
        lines.directorateAr,
        lines.academyFr,
        lines.directorateFr,
        lines.academyTif,
        lines.directorateTif,
        ...REGIONAL_VARIANTS.flatMap((variant) => [
          ...variant.mode.keywords,
          ...variant.lang.keywords,
        ]),
      ];
      const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            name: title,
            url: siteUrl(pagePath),
            inLanguage: "ar",
            description,
            keywords: uniqueKeywords(keywords).join(", "),
            mainEntity: itemListJsonLd(itemsLd),
          },
          breadcrumbJsonLd([
            { name: "الرئيسية", path: "/" },
            { name: "الجهات والمديريات", path: "/regions/" },
            { name: region.nameAr, path: `/regions/#${region.id}` },
            { name: directorate.nameAr, path: pagePath },
          ]),
        ],
      };
      const head = renderHead({
        title,
        description,
        keywords,
        canonicalPath: pagePath,
        ogImage: variants[0].entry.basePath + ".png",
        ogImageAlt: variants[0].alt,
        jsonLd,
      });
      const cards = variants
        .map(({ entry, title: cardTitle, description: cardDescription, alt }) =>
          variantCard({
            basePath: entry.basePath,
            width: entry.width,
            height: entry.height,
            title: cardTitle,
            description: cardDescription,
            alt,
            heading: "h2",
          }),
        )
        .join("\n");
      const siblings = region.directorates
        .filter((item) => item.id !== directorate.id)
        .slice(0, 12)
        .map(
          (item) => `<a href="/regions/${esc(region.id)}/${esc(item.id)}/">${esc(item.nameAr)}</a>`,
        )
        .join("");
      const pageHtml = renderPage({
        head,
        body: `${siteHeader("regions")}
    <main>
      <div class="wrap">
        <nav class="breadcrumbs" aria-label="مسار التنقل">
          <ol>
            <li><a href="/">الرئيسية</a></li>
            <li><a href="/regions/">الجهات والمديريات</a></li>
            <li><a href="/regions/#${esc(region.id)}">${esc(region.nameAr)}</a></li>
            <li aria-current="page">${esc(directorate.nameAr)}</li>
          </ol>
        </nav>
        <section class="page-hero">
          <div class="page-hero-inner">
            <span class="eyebrow">ترويسة جاهزة — En-tête — Header / Letterhead</span>
            <h1>ترويسة ${esc(region.nameAr)} — ${esc(directorate.nameAr)} جاهزة للتحميل</h1>
            <p class="lede">حمّل ترويسة ${esc(lines.academyAr)} و${esc(lines.directorateAr)} بدون اسم مؤسسة، بصيغة PNG و JPG وملف Word: نمط عريض بالعربية والفرنسية أو العربية والأمازيغية (تيفيناغ)، ونمط في الوسط بالعربية فقط أو الفرنسية فقط أو الأمازيغية فقط. <span dir="ltr">En-tête ${esc(region.nameFr)} — ${esc(directorate.nameFr)} (${esc(directorate.nameTif || region.nameTif)}).</span></p>
            <div class="hero-actions">
              <a class="btn btn-big btn-primary" href="/customize/">خصّص ترويستك الآن ←</a>
              <a class="btn btn-big btn-outline" href="/regions/#${esc(region.id)}">بقية مديريات ${esc(region.nameAr)}</a>
            </div>
          </div>
        </section>
        <section class="section" aria-label="أنماط الترويسة الجاهزة">
          <div class="variant-grid">
            ${cards}
          </div>
        </section>
        <section class="section panel" aria-label="مديريات أخرى في الجهة">
          <h2>مديريات أخرى في جهة ${esc(region.nameAr)}</h2>
          <p class="note">ترويسات جاهزة لمديريات إقليمية أخرى تابعة لنفس الأكاديمية الجهوية.</p>
          <div class="related-links">${siblings}</div>
        </section>
        ${ctaBand(`أضف اسم مؤسستك إلى ترويسة ${region.nameAr} — ${directorate.nameAr}`)}
      </div>
    </main>
    ${siteFooter()}`,
      });
      await writeHtml(`regions/${region.id}/${directorate.id}/index.html`, pageHtml);
      regionalPages.push({
        region,
        directorate,
        path: pagePath,
        previewBase: variants[0].entry.basePath,
        previewWidth: variants[0].entry.width,
        previewHeight: variants[0].entry.height,
        alt: variants[0].alt,
      });
    }
  }

  // 3) Regions directory page.
  const regionsBlocks = siteData.regions
    .map((region) => {
      const links = region.directorates
        .map(
          (directorate) =>
            `<li><a href="/regions/${esc(region.id)}/${esc(directorate.id)}/"><span>${esc(directorate.nameAr)}</span><small dir="ltr">${esc(directorate.nameFr)}</small></a></li>`,
        )
        .join("");
      return `<section class="region-block" id="${esc(region.id)}">
          <h2>${esc(region.nameAr)}</h2>
          <p class="region-meta" dir="ltr">${esc(region.nameFr)} — <span class="tif">${esc(region.nameTif)}</span></p>
          <ul class="directory-list">${links}</ul>
        </section>`;
    })
    .join("\n");
  const regionsHead = renderHead({
    title: "جميع ترويسات الجهات والمديريات بالمغرب | PNG JPG Word — ترويسة",
    description:
      "دليل ترويسات الأكاديميات الجهوية للتربية والتكوين والمديريات الإقليمية بالمغرب: 12 جهة و82 مديرية إقليمية، ترويسات جاهزة للتحميل بصيغة PNG و JPG و Word بالعربية والفرنسية والأمازيغية: نمط عريض ثنائي اللغة ونمط في الوسط بلغة واحدة.",
    keywords: [
      ...COMMON_KEYWORDS,
      "قائمة الأكاديميات الجهوية",
      "قائمة المديريات الإقليمية",
      "12 جهة",
      "82 مديرية",
      "AREF Maroc",
      "directions provinciales Maroc",
      ...siteData.regions.flatMap((region) => [
        region.nameAr,
        region.nameFr,
        `ترويسة ${region.nameAr}`,
        `en-tête ${region.nameFr}`,
      ]),
    ],
    canonicalPath: "/regions/",
    ogImage:
      logoVariants.find((item) => item.mode.id === "wide" && item.lang.id === "ar-fr").entry
        .basePath + ".png",
    ogImageAlt: "ترويسة الوزارة الرسمية — نمط عريض بالعربية والفرنسية",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: "جميع ترويسات الجهات والمديريات بالمغرب",
          url: siteUrl("/regions/"),
          creator: AUTHOR_ORG,
          publisher: AUTHOR_ORG,
          inLanguage: "ar",
          description:
            "دليل ترويسات الجهات والمديريات الإقليمية بالمغرب مع روابط التحميل بصيغ PNG و JPG و Word.",
          mainEntity: itemListJsonLd(
            regionalPages.map(
              ({ region, directorate, path, previewBase, previewWidth, previewHeight, alt }) => ({
                "@type": "WebPage",
                name: `ترويسة ${region.nameAr} — ${directorate.nameAr}`,
                url: siteUrl(path),
                image: siteUrl(`${previewBase}.png`),
                description: alt,
                encoding: [
                  {
                    "@type": "MediaObject",
                    contentUrl: siteUrl(`${previewBase}.png`),
                    encodingFormat: "image/png",
                    width: previewWidth,
                    height: previewHeight,
                  },
                  {
                    "@type": "MediaObject",
                    contentUrl: siteUrl(`${previewBase}.jpg`),
                    encodingFormat: "image/jpeg",
                    width: previewWidth,
                    height: previewHeight,
                  },
                  {
                    "@type": "DigitalDocument",
                    contentUrl: siteUrl(`${previewBase}.docx`),
                    encodingFormat:
                      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                  },
                ],
              }),
            ),
          ),
        },
        breadcrumbJsonLd([
          { name: "الرئيسية", path: "/" },
          { name: "الجهات والمديريات", path: "/regions/" },
        ]),
      ],
    },
  });
  const regionsPage = renderPage({
    head: regionsHead,
    body: `${siteHeader("regions")}
    <main>
      <div class="wrap">
        <nav class="breadcrumbs" aria-label="مسار التنقل">
          <ol>
            <li><a href="/">الرئيسية</a></li>
            <li aria-current="page">الجهات والمديريات</li>
          </ol>
        </nav>
        <section class="page-hero">
          <div class="page-hero-inner">
            <span class="eyebrow">12 جهة — 82 مديرية إقليمية — AREF & Directions Provinciales</span>
            <h1>ترويسات الجهات والمديريات الإقليمية بالمغرب</h1>
            <p class="lede">اختر جهتك أو مديريتك الإقليمية للحصول على صفحة ترويسة جاهزة للتحميل بصيغة PNG و JPG وملف Word: نمط عريض بالعربية والفرنسية أو العربية والأمازيغية (تيفيناغ)، ونمط في الوسط بالعربية فقط أو الفرنسية فقط أو الأمازيغية فقط. جميع الصفحات بدون اسم مؤسسة، ويمكنك إضافة اسم مؤسستك من صانع الترويسة.</p>
            <div class="hero-actions">
              <a class="btn btn-big btn-primary" href="/customize/">خصّص ترويستك الآن ←</a>
              <a class="btn btn-big btn-outline" href="/logos/">شعارات الوزارة الجاهزة</a>
            </div>
          </div>
        </section>
        <section class="section">
          ${regionsBlocks}
        </section>
        ${ctaBand()}
      </div>
    </main>
    ${siteFooter()}`,
  });
  await writeHtml("regions/index.html", regionsPage);

  // 4) Landing page (root index.html).
  const featured = siteData.regions.map((region) => {
    const directorate = region.directorates[0];
    const match = regionalPages.find(
      (item) => item.region.id === region.id && item.directorate.id === directorate.id,
    );
    return { region, directorate, match };
  });
  const featuredCards = featured
    .map(
      ({ region, directorate, match }) => `<a class="region-card" href="${esc(match.path)}">
          <img src="${esc(match.previewBase)}.png" alt="${esc(match.alt)}" title="${esc(match.alt)}" width="${match.previewWidth}" height="${match.previewHeight}" loading="lazy" decoding="async" />
          <span class="region-card-copy">
            <strong>${esc(region.nameAr)} — ${esc(directorate.nameAr)}</strong>
            <span dir="ltr">${esc(region.nameFr)} · ${esc(directorate.nameFr)}</span>
          </span>
        </a>`,
    )
    .join("\n");
  const heroLogo = manifest.variants["logo:wide:ar-fr"];
  const landingTitle =
    "ترويسة — صانع الترويسات والشعارات الجاهزة للمؤسسات التعليمية بالمغرب | Header, Letterhead, En-tête";
  const landingDescription =
    "ترويسة: أنشئ وحمّل ترويسة إدارية أو مدرسية أنيقة للمؤسسات التعليمية بالمغرب بصيغة PNG و JPG و Word، أو حمّل شعار وزارة التربية الوطنية الرسمي وترويسات الجهات والمديريات جاهزة. En-tête administratif, papier à en-tête, school letterhead, official header Morocco.";
  const faq = [
    {
      q: "ما هي ترويسة؟",
      a: "الترويسة (En-tête / Header / Letterhead) هي الجزء العلوي من الوثيقة الإدارية الذي يحمل اسم المملكة المغربية ووزارة التربية الوطنية والأكاديمية الجهوية والمديرية الإقليمية واسم المؤسسة التعليمية. توفر لك ترويسة نماذج جاهزة للتحميل وأداة لتخصيصها وإضافة اسم مؤسستك.",
    },
    {
      q: "هل يمكنني تحميل شعار وزارة التربية الوطنية المغربية بدون اسم مؤسسة؟",
      a: "نعم، صفحة الشعارات الجاهزة توفر شعار الوزارة الرسمي بجميع الأنماط: مربّع، في الوسط، وعريض، بالعربية فقط أو العربية والفرنسية أو العربية والأمازيغية (تيفيناغ)، مع روابط تحميل PNG و JPG وملف Word.",
    },
    {
      q: "هل الترويسات الجاهزة متوفرة لجميع الجهات والمديريات؟",
      a: "نعم، نوفر صفحة ترويسة لكل مديرية إقليمية من المديريات الـ 82 التابعة للجهات الـ 12 بالمغرب، مع خمس تركيبات: عريض بالعربية والفرنسية، عريض بالعربية والأمازيغية، وفي الوسط بالعربية فقط أو الفرنسية فقط أو الأمازيغية فقط.",
    },
    {
      q: "كيف أضيف اسم مؤسستي إلى الترويسة؟",
      a: "اضغط على زر «خصّص ترويستك الآن» وانتقل إلى صانع الترويسة، ثم اختر الجهة والمديرية واكتب اسم مؤسستك بالعربية أو الفرنسية أو الأمازيغية، وحمّل النتيجة بصيغة PNG أو JPG أو Word.",
    },
    {
      q: "هل ملفات Word جاهزة للكتابة؟",
      a: "نعم، ملفات Word (.docx) تحتوي على الترويسة في أعلى الصفحة مع فقرة جاهزة للكتابة، ويمكن تحميلها مباشرة من صفحات الترويسات الجاهزة أو من صانع الترويسة.",
    },
  ];
  const landingJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "ترويسة — Tarwissa",
        url: siteUrl("/"),
        inLanguage: ["ar", "fr", "en"],
        creator: AUTHOR_ORG,
        publisher: AUTHOR_ORG,
        description: landingDescription,
        keywords: uniqueKeywords(COMMON_KEYWORDS).join(", "),
      },
      {
        "@type": "WebPage",
        name: landingTitle,
        url: siteUrl("/"),
        creator: AUTHOR_ORG,
        publisher: AUTHOR_ORG,
        inLanguage: "ar",
        description: landingDescription,
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: siteUrl(`${heroLogo.basePath}.png`),
          width: heroLogo.width,
          height: heroLogo.height,
          caption: "ترويسة وزارة التربية الوطنية المغربية — نمط عريض بالعربية والفرنسية",
        },
        mainEntity: itemListJsonLd(
          featured.map(({ region, directorate, match }) => ({
            "@type": "WebPage",
            name: `ترويسة ${region.nameAr} — ${directorate.nameAr}`,
            url: siteUrl(match.path),
            image: siteUrl(`${match.previewBase}.png`),
            description: match.alt,
          })),
        ),
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };
  const landingHead = renderHead({
    title: landingTitle,
    description: landingDescription,
    keywords: [
      ...COMMON_KEYWORDS,
      "ترويسة",
      "ترويسة جاهزة",
      "شعار الوزارة",
      "ترويسة الوزارة",
      "صانع الترويسة",
      "مولد الترويسة",
      "قالب ترويسة",
      "نماذج ترويسات",
      "en-tête",
      "papier à en-tête",
      "modèle en-tête",
      "générateur d'en-tête",
      "header maker",
      "letterhead generator",
      "school header generator",
      "Morocco education logo",
      "ministry of education Morocco logo",
      "Arabic French Amazigh header",
      "Tifinagh header",
      ...siteData.regions.flatMap((region) => [
        `ترويسة ${region.nameAr}`,
        `en-tête ${region.nameFr}`,
        `header ${region.nameFr}`,
      ]),
    ],
    canonicalPath: "/",
    ogImage: `${heroLogo.basePath}.png`,
    ogImageAlt: "ترويسة وزارة التربية الوطنية المغربية الرسمية — نمط عريض بالعربية والفرنسية",
    jsonLd: landingJsonLd,
  });
  const landingPage = renderPage({
    head: landingHead,
    body: `${siteHeader("home")}
    <main>
      <section class="hero-landing">
        <div class="wrap hero-landing-grid">
          <div class="page-hero-inner">
            <span class="eyebrow">أداة مجانية — جاهزة للطباعة — بدون رفع أي ملف</span>
            <h1>ترويسة مؤسستك التعليمية، <span>جاهزة في دقيقة.</span></h1>
            <p class="lede">أنشئ ترويسة إدارية أنيقة للمؤسسات التعليمية بالمغرب، أو حمّل شعار وزارة التربية الوطنية الرسمي وترويسات الجهات والمديريات الإقليمية جاهزة بصيغة PNG و JPG وملف Word. ترويسة (En-tête / Header / Letterhead) تجمع الهوية الرسمية للمملكة المغربية والأكاديمية الجهوية والمديرية الإقليمية في تصميم واحد متقن.</p>
            <div class="hero-actions">
              <a class="btn btn-big btn-primary" href="/customize/">خصّص ترويستك الآن ←</a>
              <a class="btn btn-big btn-outline" href="/logos/">شعارات جاهزة للتحميل</a>
              <a class="btn btn-big btn-outline" href="/regions/">الجهات والمديريات</a>
            </div>
          </div>
          <figure class="hero-preview-card">
            <img src="${esc(heroLogo.basePath)}.png" alt="ترويسة وزارة التربية الوطنية المغربية الرسمية — نمط عريض بالعربية والفرنسية — Header / Letterhead / En-tête" title="ترويسة وزارة التربية الوطنية المغربية الرسمية — Header / Letterhead" width="${heroLogo.width}" height="${heroLogo.height}" decoding="async" />
            <figcaption>ترويسة الوزارة الرسمية — نمط عريض بالعربية والفرنسية — جاهزة للتحميل</figcaption>
          </figure>
        </div>
      </section>

      <div class="wrap">
        <section class="section feature-grid" aria-label="مزايا ترويسة">
          <article class="feature-card">
            <span class="icon-badge" aria-hidden="true">1</span>
            <h2>هوية رسمية دقيقة</h2>
            <p>الشعار الرسمي لوزارة التربية الوطنية مبني من مسارات SVG أصلية، مع خطوط عربية وفرنسية وأمازيغية (تيفيناغ) واضحة ومناسبة للطباعة والوثائق الإدارية.</p>
          </article>
          <article class="feature-card">
            <span class="icon-badge" aria-hidden="true">2</span>
            <h2>أنماط ولغات متعددة</h2>
            <p>اختر نمط مربّع أو في الوسط أو عريض، وبالعربية فقط أو العربية والفرنسية أو العربية والأمازيغية، مع إمكانية إخفاء أو تعديل سطور الأكاديمية والمديرية والمؤسسة.</p>
          </article>
          <article class="feature-card">
            <span class="icon-badge" aria-hidden="true">3</span>
            <h2>تحميل PNG و JPG و Word</h2>
            <p>نزّل ترويستك بدقة عالية بصيغة PNG أو JPG، أو ملف Word (.docx) جاهزًا للكتابة. جميع الملفات تُنشأ داخل متصفحك دون رفع أي بيانات إلى أي خادم.</p>
          </article>
        </section>

        <section class="section" aria-label="شعارات جاهزة">
          <div class="section-head">
            <div>
              <h2>شعارات الوزارة الجاهزة بدون اسم مؤسسة</h2>
              <p>جميع الأنماط: مربّع، في الوسط، عريض — بالعربية، العربية والفرنسية، العربية والأمازيغية.</p>
            </div>
            <a href="/logos/">عرض كل الشعارات ←</a>
          </div>
          <div class="feature-grid">
            ${MODES.map((mode) => {
              const entry = manifest.variants[`logo:${mode.id}:ar-fr`];
              return `<article class="variant-card">
                <div class="variant-preview">
                  <img src="${esc(entry.basePath)}.png" alt="شعار وزارة التربية الوطنية المغربية — نمط ${esc(mode.labelAr)} — Logo ministère éducation Maroc" title="شعار الوزارة — ${esc(mode.labelAr)}" width="${entry.width}" height="${entry.height}" loading="lazy" decoding="async" />
                </div>
                <div class="variant-body">
                  <h3>شعار الوزارة — ${esc(mode.labelAr)}</h3>
                  <p>جاهز للتحميل بصيغة PNG و JPG و Word، بالعربية والفرنسية، مع نسخ أخرى بالعربية فقط أو العربية والأمازيغية.</p>
                  <div class="download-row">
                    <a class="btn btn-primary btn-small" href="/logos/">عرض جميع الأنماط</a>
                  </div>
                </div>
              </article>`;
            }).join("\n")}
          </div>
        </section>

        <section class="section" aria-label="ترويسات الجهات والمديريات">
          <div class="section-head">
            <div>
              <h2>ترويسات الجهات والمديريات الإقليمية</h2>
              <p>12 جهة و82 مديرية إقليمية — اختر جهتك أو مديريتك لتحميل الترويسة الجاهزة.</p>
            </div>
            <a href="/regions/">عرض جميع الجهات والمديريات ←</a>
          </div>
          <div class="regions-grid">
            ${featuredCards}
          </div>
        </section>

        <section class="section panel" aria-label="كيف تستعمل ترويسة">
          <h2>كيف تحصل على ترويستك؟</h2>
          <div class="feature-grid" style="margin-top: 14px">
            <article class="feature-card">
              <span class="icon-badge" aria-hidden="true">1</span>
              <h3>اختر الصفحة الجاهزة أو صانع الترويسة</h3>
              <p>حمّل مباشرة من صفحات الشعارات أو الجهات والمديريات، أو انتقل إلى صانع الترويسة لتخصيص كامل.</p>
            </article>
            <article class="feature-card">
              <span class="icon-badge" aria-hidden="true">2</span>
              <h3>أضف اسم مؤسستك</h3>
              <p>اختر الجهة والمديرية، واكتب اسم المؤسسة بالعربية أو الفرنسية أو الأمازيغية، وعدّل النصوص عند الحاجة.</p>
            </article>
            <article class="feature-card">
              <span class="icon-badge" aria-hidden="true">3</span>
              <h3>نزّل الترويسة</h3>
              <p>اختر المقاس المناسب، ثم نزّل PNG أو JPG أو ملف Word جاهزًا للطباعة والكتابة.</p>
            </article>
          </div>
        </section>

        <section class="section" aria-label="أسئلة شائعة">
          <h2>أسئلة شائعة حول الترويسات والشعارات</h2>
          <div class="faq-list" style="margin-top: 14px">
            ${faq.map((item) => `<details><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`).join("\n")}
          </div>
        </section>

        ${ctaBand()}
      </div>
    </main>
    ${siteFooter()}`,
  });
  await fs.writeFile(path.join(ROOT, "index.html"), landingPage);

  // 5) robots.txt, sitemap.xml, llms.txt
  const allPaths = [
    { path: "/", priority: "1.0", changefreq: "weekly" },
    { path: "/logos/", priority: "0.9", changefreq: "monthly" },
    { path: "/regions/", priority: "0.9", changefreq: "weekly" },
    { path: "/customize/", priority: "0.8", changefreq: "monthly" },
    ...regionalPages.map((item) => ({ path: item.path, priority: "0.8", changefreq: "monthly" })),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allPaths
  .map(
    (entry) => `  <url>
    <loc>${esc(siteUrl(entry.path))}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
  await fs.writeFile(path.join(PUBLIC, "sitemap.xml"), sitemap);
  await fs.writeFile(
    path.join(PUBLIC, "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl("/sitemap.xml")}\n`,
  );
  await fs.writeFile(
    path.join(PUBLIC, "llms.txt"),
    `# ترويسة — Tarwissa\n\n> Moroccan school & ministry header / letterhead generator with pre-generated PNG, JPG and Word (.docx) downloads.\n\n## Pages\n- ${siteUrl("/")}: landing, details and featured headers\n- ${siteUrl("/logos/")}: official ministry logo/header variants (square, centered, wide; Arabic, Arabic+French, Arabic+Amazigh)\n- ${siteUrl("/regions/")}: all 12 regional academies and 82 provincial directorates\n- ${siteUrl("/customize/")}: customize a header with your school name\n\n## Keywords\nترويسة، ترويسة مدرسية، ترويسة إدارية، ورق ممهر، شعار وزارة التربية الوطنية، أكاديمية جهوية، مديرية إقليمية — en-tête, papier à en-tête, en-tête scolaire, logo ministère éducation Maroc — school letterhead, official header, Morocco ministry of education logo, Word header, PNG header, JPG header.\n`,
  );

  console.log(`Generated ${regionalPages.length} regional pages + logos/regions/landing.`);
  console.log(`Site URL: ${SITE_URL}`);
  console.log(`Variants in manifest: ${Object.keys(manifest.variants).length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
