import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HamburgerNav from "@/components/hamburger-nav";
import { pages } from "../pages";

const button = () => document.querySelector(".hamburger-react")!;

describe("the mobile menu", () => {
  it("is closed until it is tapped, then links to every page", () => {
    render(<HamburgerNav />);
    expect(screen.queryAllByRole("link")).toEqual([]);

    fireEvent.click(button());

    expect(screen.getAllByRole("link").map(link => link.getAttribute("href")).sort())
      .toEqual(pages.map(page => page.path).sort());
  });

  it("closes when the visitor taps somewhere else", async () => {
    render(<HamburgerNav />);
    fireEvent.click(button());
    fireEvent.mouseDown(document.body);

    await waitFor(() => expect(screen.queryAllByRole("link")).toEqual([]));
  });
});
