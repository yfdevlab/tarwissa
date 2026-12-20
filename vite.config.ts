import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig({
  fmt: {},
  lint: {
    plugins: ["react", "typescript", "oxc"],
    rules: {
      "react/rules-of-hooks": "error",
      "react/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
        },
      ],
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
  build: {
    // Vector fragments for the official lockup add ~380 kB raw (~80 kB gzip) to the main chunk.
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      input: {
        landing: "index.html",
        customize: "customize/index.html",
      },
    },
  },
  plugins: lazyPlugins(() => [react(), cloudflare()]),
});
