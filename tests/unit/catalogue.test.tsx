// Checks the real catalogue for common slips when a book is added. It can't tell whether the book's file exists.
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import CataloguePage from "@/app/catalogue/page";

const allSeries = ["ALPHA", "BETA", "DELTA", "GAMMA", "MU", "OMEGA", "PSI", "SIGMA"];
const duplicates = (values: Array<string>) => values.filter((value, index) => values.indexOf(value) !== index);

describe("the catalogue", () => {
  beforeEach(() => { render(<CataloguePage />); });

  it("lists all eight series", () => {
    expect(screen.getAllByText(/^[A-Z]+$/, { selector: "b" }).map(name => name.textContent).sort())
      .toEqual(allSeries);
  });

  it("gives every book a title, and a download address that no other book has", () => {
    const books = screen.getAllByRole("link");
    expect(books.length).toBeGreaterThan(50);
    for (const book of books) {
      expect(book.textContent!.trim()).not.toBe("");
      // Spaces in an address have to be written as %20.
      expect(book.getAttribute("href")).not.toMatch(/\s/);
      // The address ends with the name of the book's file, without ".pdf".
      expect(decodeURIComponent(book.getAttribute("href")!))
        .toMatch(/^https:\/\/api\.alpha2omega\.nz\/resources\/[A-Za-z0-9-]+( [A-Za-z0-9-]+)*$/);
    }
    expect(duplicates(books.map(book => book.getAttribute("href")!))).toEqual([]);
  });

  it("files each book under its own series", () => {
    for (const heading of screen.getAllByText(/^[A-Z]+$/, { selector: "b" })) {
      const list = heading.closest("h2")!.parentElement!.querySelectorAll("ul");
      const books = Array.from(list).find(ul => heading.closest("h2")!.compareDocumentPosition(ul) & Node.DOCUMENT_POSITION_FOLLOWING)!;
      const files = Array.from(books.querySelectorAll("a"), book => decodeURIComponent(book.getAttribute("href")!).split("/").pop()!);
      expect(files.length).toBeGreaterThan(0);
      for (const file of files) {
        // A few books have no series in their file name, but a series that is named has to be this one.
        const [, series] = file.match(/^([A-Z]{2,}) - /) ?? [];
        expect([undefined, heading.textContent], file).toContain(series);
      }
    }
  });
});
