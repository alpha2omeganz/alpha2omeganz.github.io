// Checks that no page is wider than the window, which makes the whole page slide sideways.
import { pages } from "../pages";
import { expect, test } from "./site";

// The test browser normally hides scroll bars. The one down the side takes up room, as it does on most computers.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

for (const width of [340, 900, 1024, 1280, 1920]) {
  test(`no page is wider than a window of ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    for (const { path } of pages) {
      await page.goto(path);
      const { content, room } = await page.evaluate(() => ({
        content: document.documentElement.scrollWidth,
        room: document.documentElement.clientWidth,
      }));
      expect(content, path).toBeLessThanOrEqual(room);
    }
  });
}
