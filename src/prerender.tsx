// Used only by scripts/prerender.mjs, when the site is built.
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "@/app/app";
import { pages, type SitePage } from "@/routes/pages";

const site = "https://alpha2omega.nz";
const shareImage = `${site}/share.jpg`;

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const address = (path: string) => site + path;

const websiteData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Alpha2Omega",
  alternateName: "alpha2omega.nz",
  url: address("/"),
};

const head = ({ path, title, description }: SitePage) => [
  `<title>${escape(title)}</title>`,
  `<meta name="description" content="${escape(description)}" />`,
  `<link rel="canonical" href="${address(path)}" />`,
  `<meta property="og:type" content="website" />`,
  `<meta property="og:site_name" content="Alpha2Omega" />`,
  `<meta property="og:locale" content="en_NZ" />`,
  `<meta property="og:url" content="${address(path)}" />`,
  `<meta property="og:title" content="${escape(title)}" />`,
  `<meta property="og:description" content="${escape(description)}" />`,
  `<meta property="og:image" content="${shareImage}" />`,
  `<meta property="og:image:width" content="1200" />`,
  `<meta property="og:image:height" content="630" />`,
  `<meta property="og:image:alt" content="Sunset at Doughboy Bay, Stewart Island" />`,
  `<meta name="twitter:card" content="summary_large_image" />`,
  // Tells Google which name to show for the site. It belongs on the home page only.
  ...(path === "/" ? [`<script type="application/ld+json">${JSON.stringify(websiteData)}</script>`] : []),
].join("\n    ");

const notFoundHead = [
  "<title>Page not found | Alpha2Omega</title>",
  '<meta name="robots" content="noindex" />',
].join("\n    ");

function fill(template: string, pageHead: string, body: string) {
  const headMarker = /<!--page-head-->[\s\S]*?<!--\/page-head-->/;
  const root = '<div id="root"></div>';
  if (!headMarker.test(template) || !template.includes(root)) {
    throw new Error("index.html has lost its page-head markers or its root element.");
  }
  return template.replace(headMarker, () => pageHead).replace(root, () => `<div id="root">${body}</div>`);
}

// Each file that the built site needs, given the index.html that Vite built.
export function makeFiles(template: string): Record<string, string> {
  const files: Record<string, string> = {
    // Left empty because GitHub Pages shows this file for every address that has no page.
    "404.html": fill(template, notFoundHead, ""),
    "sitemap.xml": [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...pages.map(({ path }) => `  <url><loc>${address(path)}</loc></url>`),
      "</urlset>",
      "",
    ].join("\n"),
  };
  for (const page of pages) {
    // GitHub Pages shows catalogue.html at /catalogue.
    const file = page.path === "/" ? "index.html" : `${page.path.slice(1)}.html`;
    files[file] = fill(template, head(page), renderToString(<StrictMode><App path={page.path} /></StrictMode>));
  }
  return files;
}
