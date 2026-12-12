import { fileURLToPath, URL } from "node:url"
import { defineConfig } from "vite"
import vue from "@vitejs/plugin-vue"
import tailwindcss from "@tailwindcss/vite"

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  base: "./",
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      "@hyrule-report/core": r("../../packages/core/src/index.ts"),
      "@hyrule-report/botw": r("../../packages/botw/src/index.ts"),
      "@hyrule-report/card": r("../../packages/card/src/index.ts"),
      "@": r("./src")
    }
  },
  build: { target: "es2022", chunkSizeWarningLimit: 1200 }
})
