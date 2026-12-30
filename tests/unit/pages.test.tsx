import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { makeFiles } from "@/prerender";
import { pages } from "@/routes/pages";
import { pages as expectedPages } from "../pages";

const template = readFileSync("index.html", "utf8");
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");
const meta = (page: Document, name: string) =>
  page.querySelector(`meta[name="${name}"], meta[property="${name}"]`)?.getAttribute("content");

describe("the files that the build makes", () => {
  const files = makeFiles(template);

  it("has a file for each page, a page for wrong addresses, and a site map", () => {
    expect(Object.keys(files).sort()).toEqual([
      "404.html", "index.html", "sitemap.xml",
      ...expectedPages.filter(({ path }) => path !== "/").map(({ path }) => `${path.slice(1)}.html`),
    ].sort());
  });

  it.each(pages)("describes $path to search engines and in shared links", ({ path, title, description }) => {
    const page = parse(files[path === "/" ? "index.html" : `${path.slice(1)}.html`]);

    expect(page.querySelectorAll("title")).toHaveLength(1);
    expect(page.title).toBe(title);
    expect(meta(page, "description")).toBe(description);
    expect(meta(page, "og:title")).toBe(title);
    expect(meta(page, "og:description")).toBe(description);
    expect(meta(page, "og:url")).toBe(`https://alpha2omega.nz${path}`);
    expect(page.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`https://alpha2omega.nz${path}`);
    expect(meta(page, "robots")).toBeUndefined();
    expect(page.querySelectorAll("h1")).toHaveLength(1);
    const image = new URL(meta(page, "og:image")!);
    expect(existsSync(`public${image.pathname}`)).toBe(true);
  });

  it("uses each title and description once, short enough for Google to show", () => {
    for (const texts of [pages.map(page => page.title), pages.map(page => page.description)]) {
      expect(new Set(texts).size).toBe(pages.length);
    }
    for (const { title, description } of pages) {
      expect(title.length, title).toBeLessThanOrEqual(60);
      expect(description.length, description).toBeLessThanOrEqual(155);
    }
  });

  it("names the site for Google on the home page", () => {
    const data = parse(files["index.html"]).querySelector('script[type="application/ld+json"]');
    expect(JSON.parse(data!.textContent!)).toMatchObject({ "@type": "WebSite", name: "Alpha2Omega", url: "https://alpha2omega.nz/" });
  });

  it("draws the contact page as the live site shows it, not as staging does", () => {
    expect(files["contact.html"]).toContain("Characters left");
    expect(files["contact.html"]).not.toContain("test copy");
  });

  it("keeps the page for wrong addresses out of Google, and empty until its script runs", () => {
    const page = parse(files["404.html"]);
    expect(meta(page, "robots")).toBe("noindex");
    expect(page.querySelector("#root")!.innerHTML).toBe("");
  });

  it("stops the build when index.html has lost what it fills in", () => {
    expect(() => makeFiles("<html></html>")).toThrow(/lost its page-head markers/);
  });
});
