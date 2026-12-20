/// <reference types="vite/client" />
import "@fontsource-variable/cairo";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-500.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-700.css";
import "@fontsource/noto-sans-tifinagh/tifinagh-400.css";
import "@fontsource/reem-kufi/arabic-500.css";
import "@fontsource/reem-kufi/arabic-600.css";
import "@fontsource/reem-kufi/arabic-700.css";
import { getOfficialLockupAsset } from "../../src/brand/lockups";
import type { LogoLanguage } from "../../src/brand/languages";
import { REGIONS, linesFor } from "../../src/data/education";
import { createDocxBlob } from "../../src/lib/docx";
import { ensureHeaderFonts, renderHeaderBlob, type BrandImages } from "../../src/lib/header-canvas";
import {
  BOARDS,
  createDefaultState,
  getCanvasSize,
  resizeWidth,
  selectDirectorate,
  selectRegion,
  switchLogoLanguage,
  switchMode,
  type HeaderMode,
  type HeaderState,
} from "../../src/lib/header-config";

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function blobToBase64(blob: Blob): Promise<string> {
  return bytesToBase64(new Uint8Array(await blob.arrayBuffer()));
}

async function buildState(spec: {
  logoOnly?: boolean;
  regionId?: string;
  directorateId?: string;
  mode: HeaderMode;
  language: LogoLanguage;
  width: number;
}): Promise<HeaderState> {
  let state = createDefaultState();
  state = switchMode(state, spec.mode);
  state = switchLogoLanguage(state, spec.language);
  if (spec.logoOnly) {
    state = { ...state, showAcademy: false, showDirectorate: false, showSchool: false };
  } else {
    state = selectRegion(state, spec.regionId ?? state.regionId);
    state = selectDirectorate(state, spec.directorateId ?? state.directorateId);
    state = { ...state, showAcademy: true, showDirectorate: true, showSchool: false };
  }
  state = resizeWidth(state, spec.width);
  if (!spec.logoOnly) {
    const board = BOARDS[spec.mode];
    state = {
      ...state,
      height: Math.round((spec.width * board.baseHeight) / board.baseWidth),
    };
  }
  return state;
}

async function loadImages(state: HeaderState): Promise<BrandImages> {
  const asset = getOfficialLockupAsset({
    shape: state.mode,
    language: state.logoLanguage,
    showCountry: state.showCountry,
  });
  return { officialLockup: await asset.image };
}

const api = {
  async siteData() {
    return {
      regions: REGIONS.map((region) => ({
        id: region.id,
        nameAr: region.nameAr,
        nameFr: region.nameFr,
        nameTif: region.nameTif,
        directorates: region.directorates.map((directorate) => ({
          id: directorate.id,
          nameAr: directorate.nameAr,
          nameFr: directorate.nameFr,
          nameTif: directorate.nameTif ?? "",
          lines: linesFor(region, directorate),
        })),
      })),
    };
  },
  async generateVariant(spec: {
    logoOnly?: boolean;
    regionId?: string;
    directorateId?: string;
    mode: HeaderMode;
    language: LogoLanguage;
    width: number;
  }) {
    const state = await buildState(spec);
    const images = await loadImages(state);
    await ensureHeaderFonts();
    await document.fonts.ready;
    const pngBlob = await renderHeaderBlob(state, images, "png");
    const jpgBlob = await renderHeaderBlob(state, images, "jpg");
    const size = getCanvasSize(state);
    const docxBlob = createDocxBlob(
      new Uint8Array(await pngBlob.arrayBuffer()),
      size.width,
      size.height,
      {
        rtlBody: true,
      },
    );
    return {
      width: size.width,
      height: size.height,
      png: await blobToBase64(pngBlob),
      jpg: await blobToBase64(jpgBlob),
      docx: await blobToBase64(docxBlob),
    };
  },
};

declare global {
  interface Window {
    __tarwissa: typeof api;
  }
}

window.__tarwissa = api;
document.getElementById("status")!.textContent = "ready";
