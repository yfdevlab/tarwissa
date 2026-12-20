import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "tarwissa",
    compatibilityDate: "2026-12-20",
    assets: {
      notFoundHandling: "single-page-application",
    },
  },
});
