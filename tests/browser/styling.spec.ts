// Compares each page with an approved picture of it in tests/browser/screenshots.
// To approve an intended change, run `npm run test:browser:update` and commit the new pictures.
import { Page } from "@playwright/test";
import { pages } from "../pages";
import { API, expect, fillInMessage, LIVE, test } from "./site";

// The book cover behind the pages on a desktop has a fine leather texture, which makes every picture about 1 MB.
// The home page is compared with the real cover, and the others with a plain one of the same shape.
const plainCover = '<svg xmlns="http://www.w3.org/2000/svg" width="575" height="788"><rect width="575" height="788" fill="#e8e0d0"/></svg>';

async function open(page: Page, path: string, text: string) {
  if (path !== "/") {
    await page.route("**/bible-cover.webp", route => route.fulfill({ contentType: "image/svg+xml", body: plainCover }));
  }
  await page.goto(path);
  await expect(page.getByText(text).first()).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, image => image.decode()));
  });
  // Without this, a missing font would only show up as a confusing difference in every picture.
  expect(await page.evaluate(() => document.fonts.check("16px Inter"))).toBe(true);
}

for (const { name, path, text } of pages.filter(({ name }) => name !== "contact")) {
  test(`${name} page`, async ({ page }) => {
    await open(page, path, text);
    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
  });
}

test("filled in contact form", async ({ page }) => {
  await open(page, `${LIVE}/contact`, "Email Address");
  await expect(page.getByRole("button", { name: "I'm not a robot" })).toBeVisible();
  await fillInMessage(page);
  await page.locator("textarea").blur();
  await expect(page).toHaveScreenshot("contact.png", { fullPage: true });
});

test("contact form when the message wasn't sent", async ({ page }) => {
  await page.route(API, route => route.fulfill({ status: 500 }));
  await open(page, `${LIVE}/contact`, "Email Address");
  await fillInMessage(page);
  await page.getByRole("button", { name: "I'm not a robot" }).click();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("alert")).toContainText("your message wasn't sent");
  await page.mouse.move(0, 0);
  await expect(page.locator("form")).toHaveScreenshot("contact-not-sent.png");
});

test("page that doesn't exist", async ({ page }) => {
  await open(page, "/no-such-page", "404 - Page Not Found");
  await expect(page).toHaveScreenshot("not-found.png");
});

test("open menu", async ({ page, isMobile }) => {
  await open(page, "/", "May God Himself");
  if (isMobile) {
    await page.locator(".hamburger-react").click();
    await expect(page.getByRole("link", { name: "Contact" })).toBeVisible();
    // The links spring into place one after another. This waits until the last one has stopped moving.
    await expect.poll(() => page.locator("li").last().evaluate(item => getComputedStyle(item).transform)).toBe("none");
  } else {
    await page.getByText("ABOUT", { exact: true }).click();
    await expect(page.getByRole("link", { name: "Author" })).toBeVisible();
    await page.mouse.move(0, 0);
  }
  await expect(page).toHaveScreenshot("menu.png");
});
