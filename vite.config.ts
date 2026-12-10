import { copyFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    {
      name: "github-pages-spa-fallback",
      writeBundle() {
        copyFileSync(
          resolve(rootDirectory, "out", "index.html"),
          resolve(rootDirectory, "out", "404.html"),
        );
      },
    },
  ],
  resolve: {
    alias: {
      "@": resolve(rootDirectory, "src"),
    },
  },
  build: {
    outDir: "out",
  },
});
