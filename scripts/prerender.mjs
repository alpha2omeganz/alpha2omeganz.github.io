// Runs after `vite build`. Turns the one index.html that Vite made into a file for each page, with that page's
// words, title and description already in it, so that search engines can read them. Also writes the site map.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

// A second build of the app, which runs here instead of in a browser. It isn't part of the site.
const appDirectory = resolve("node_modules/.prerender");
await build({
  logLevel: "warn",
  publicDir: false,
  build: { ssr: "src/prerender.tsx", outDir: appDirectory, emptyOutDir: true },
  // Some packages offer Node.js a form that can't be imported by name, so all of them are built in.
  ssr: { noExternal: true },
});

const { makeFiles } = await import(pathToFileURL(join(appDirectory, "prerender.js")).href);
const files = makeFiles(readFileSync("out/index.html", "utf8"));
for (const [name, contents] of Object.entries(files)) {
  const path = join("out", name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}
rmSync(appDirectory, { recursive: true });
console.log(`Wrote ${Object.keys(files).join(", ")}`);
