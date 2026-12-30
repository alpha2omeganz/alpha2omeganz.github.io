import { Route } from "@playwright/test";
import { pages } from "../pages";
import { API, expect, fillInMessage, LIVE, test } from "./site";

for (const { name, path, text } of pages) {
  test(`the ${name} page opens at its own address, with every picture`, async ({ page }) => {
    const response = await page.goto(path);
    // GitHub Pages can show a page and still tell Google that it doesn't exist.
    expect(response?.status()).toBe(200);
    await expect(page.getByText(text).first()).toBeVisible();

    const images = page.locator("img");
    expect(await images.count()).toBeGreaterThan(0);
    await expect.poll(() => images.evaluateAll(all => (all as Array<HTMLImageElement>)
      .filter(image => !image.complete || image.naturalWidth === 0)
      .map(image => image.getAttribute("src")))).toEqual([]);
  });
}

test("each page's words, title and description are there before any script runs", async ({ request }) => {
  const titles = new Set<string>();
  for (const { path, text } of pages) {
    const html = await (await request.get(path)).text();
    expect(html).toContain(text);
    expect(html).toContain(`<link rel="canonical" href="https://alpha2omega.nz${path}" />`);
    expect(html).toMatch(/<meta name="description" content="[^"]{50,}" \/>/);
    titles.add(html.match(/<title>(.+)<\/title>/)![1]);
  }
  expect(titles.size).toBe(pages.length);
});

test("the site map lists every page, and robots.txt says where it is", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://alpha2omega.nz/sitemap.xml");
  expect(robots).not.toContain("Disallow");

  const siteMap = await request.get("/sitemap.xml");
  expect(siteMap.status()).toBe(200);
  const listed = Array.from((await siteMap.text()).matchAll(/<loc>https:\/\/alpha2omega\.nz([^<]+)<\/loc>/g), ([, path]) => path);
  expect(listed.sort()).toEqual(pages.map(({ path }) => path).sort());
});

for (const [address, path, title] of [
  ["/catalogue/", "/catalogue", "Catalogue of free Christian books | Alpha2Omega"],
  ["/about/author.html", "/about/author", "About the author, Peter Dennis | Alpha2Omega"],
  ["/index", "/", "Alpha2Omega | Free Christian books from New Zealand"],
  ["/index.html", "/", "Alpha2Omega | Free Christian books from New Zealand"],
]) {
  test(`${address} leads to ${path}`, async ({ page }) => {
    await page.goto(address);
    await expect(page).toHaveURL(path);
    await expect(page).toHaveTitle(title);
    await expect(page.getByText("404 - Page Not Found")).toBeHidden();
  });
}

test("an address that doesn't exist says so", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("404 - Page Not Found")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("the menu opens each page", async ({ page, isMobile }) => {
  // The mobile menu slides into place each time, which adds up.
  test.slow(isMobile);
  await page.goto("/");
  const links = isMobile
    ? ["About The Gospel", "About the ministry", "About the series", "About the author", "Catalogue", "Contact", "Home"]
    : ["The Gospel", "Ministry", "Series", "Author", "CATALOGUE", "CONTACT", "HOME"];
  const paths = ["/about/gospel", "/about/ministry", "/about/series", "/about/author", "/catalogue", "/contact", "/"];

  for (const [index, link] of links.entries()) {
    if (isMobile) {
      await page.locator(".hamburger-react").click();
    } else if (paths[index].startsWith("/about")) {
      await page.getByText("ABOUT", { exact: true }).click();
    }
    await page.getByRole("link", { name: link, exact: true }).click();
    await expect(page).toHaveURL(paths[index]);
    await expect(page.getByText(pages.find(({ path }) => path === paths[index])!.text).first()).toBeVisible();
  }
});

test("a visitor can send a message", async ({ page }) => {
  let message: unknown;
  await page.route(API, async route => {
    message = route.request().postDataJSON();
    await route.fulfill({ json: { message: "ok" }, headers: { "access-control-allow-origin": "*" } });
  });
  await page.goto(`${LIVE}/contact`);
  await fillInMessage(page);
  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
  await page.getByRole("button", { name: "I'm not a robot" }).click();
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByText("Thank you. Your message has been sent.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send" })).toBeHidden();
  expect(message).toEqual({
    firstName: "Ada",
    lastName: "Reader",
    email: "ada@example.com",
    subject: "A question",
    message: "Where can I find the Sigma series?",
    recaptcha: "token for 6Lc0jhwqAAAAABLh_I3tv2wqjqCIZMAVHu5_NPTZ",
  });
});

test("keeps what a visitor types before the page's script has loaded", async ({ page }) => {
  let load = () => {};
  const loaded = new Promise<void>(resolve => { load = resolve; });
  await page.route("**/assets/*.js", async route => {
    await loaded;
    await route.fallback();
  });
  await page.goto(`${LIVE}/contact`, { waitUntil: "commit" });
  await page.getByLabel("First Name").fill("Ada");
  await page.getByLabel("Message").fill("Hello there");

  load();
  await expect(page.getByRole("button", { name: "I'm not a robot" })).toBeVisible();
  await page.getByLabel("Last Name").fill("Reader");
  await expect(page.getByLabel("First Name")).toHaveValue("Ada");
  await expect(page.getByLabel("Message")).toHaveValue("Hello there");
  await expect(page.getByText("Characters left: 1013")).toBeVisible();
});

test("staging can't send a message to the ministry", async ({ page }) => {
  await page.goto("https://staging.alpha2omega.nz/contact");
  await expect(page.getByText("This is a test copy of the website, so it can't send messages.")).toBeVisible();
  await fillInMessage(page);
  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
});

test("a message can't be sent until the required fields are filled in", async ({ page }) => {
  await page.goto(`${LIVE}/contact`);
  await page.getByRole("button", { name: "I'm not a robot" }).click();
  await page.getByRole("button", { name: "Send" }).click();

  // Any request to the API would fail the test, because nothing stands in for it here.
  await expect(page.getByLabel("First Name")).toBeFocused();
  await expect(page.getByRole("button", { name: "Send" })).toBeEnabled();
});

for (const [problem, warning, fail] of [
  ["the API answers with an error", "Sorry, your message wasn't sent.", route => route.fulfill({
    status: 500,
    json: { message: "Internal Server Error" },
    headers: { "access-control-allow-origin": "*" },
  })],
  ["the API can't be reached", "Sorry, we couldn't confirm that your message was sent.", route => route.abort()],
] satisfies Array<[string, string, (route: Route) => Promise<void>]>) {
  test(`a visitor is told when ${problem}, and can try again`, async ({ page }) => {
    await page.route(API, fail);
    await page.goto(`${LIVE}/contact`);
    await fillInMessage(page);
    await page.getByRole("button", { name: "I'm not a robot" }).click();
    await page.getByRole("button", { name: "Send" }).click();

    await expect(page.getByRole("alert")).toContainText(warning);
    await expect(page.getByText("Thank you. Your message has been sent.")).toBeHidden();
    await expect(page.getByLabel("Message")).toHaveValue("Where can I find the Sigma series?");

    await page.route(API, route => route.fulfill({ json: {}, headers: { "access-control-allow-origin": "*" } }));
    await page.getByRole("button", { name: "I'm not a robot" }).click();
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("Thank you. Your message has been sent.")).toBeVisible();
  });
}
