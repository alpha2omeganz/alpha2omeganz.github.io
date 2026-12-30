import { act, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pages } from "../pages";

vi.mock("react-google-recaptcha", () => ({ default: () => null }));

let unmount = () => {};

afterEach(() => {
  act(() => unmount());
  document.body.innerHTML = "";
});

// main.tsx starts the app as soon as it is imported, as it does on the real page.
async function openSite(path: string) {
  window.history.replaceState(null, "", path);
  document.body.innerHTML = '<div id="root"></div>';
  vi.resetModules();
  vi.doMock("react-dom/client", async importOriginal => {
    const original = await importOriginal<typeof import("react-dom/client")>();
    return {
      ...original,
      createRoot: (...args: Parameters<typeof original.createRoot>) => {
        const root = original.createRoot(...args);
        unmount = () => root.unmount();
        return root;
      },
    };
  });
  await act(async () => { await import("@/main"); });
}

const shows = (text: string) => document.body.textContent!.replace(/\s+/g, " ").includes(text);

describe("the site", () => {
  it.each(pages.flatMap(page => page.path === "/" ? [page] : [page, { ...page, path: `${page.path}/` }]))(
    "shows the $name page, and no other, at $path", async ({ name, path }) => {
      await openSite(path);

      expect(pages.filter(({ text }) => shows(text)).map(page => page.name)).toEqual([name]);
    });

  it("says so when there is no such page", async () => {
    await openSite("/no-such-page");

    expect(screen.getByText("404 - Page Not Found")).toBeInTheDocument();
  });

  it.each([
    ["/about/gospel", "The Gospel = Good News"],
    ["/about/ministry", "Why this ministry?"],
    ["/about/series", "About the publication series"],
    ["/about/author", "About the author"],
  ])("gives %s the title %s", async (path, title) => {
    await openSite(path);

    expect(screen.getByText(title)).toBeInTheDocument();
  });

  it("has a menu link to every page, and marks the one that is open", async () => {
    await openSite("/catalogue");

    const links = within(screen.getByText("HOME").closest("div.grid") as HTMLElement).getAllByRole("link");
    expect(links.map(link => link.getAttribute("href")).sort()).toEqual(pages.map(page => page.path).sort());
    expect(screen.getByText("CATALOGUE")).toHaveClass("font-semibold");
    expect(screen.getByText("HOME")).not.toHaveClass("font-semibold");
  });
});
