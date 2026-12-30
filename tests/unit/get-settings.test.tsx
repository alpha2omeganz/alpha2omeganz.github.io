import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ContactForm from "@/components/contact-form";
import { getContactSettings } from "@/utilities/get-settings";

describe("getContactSettings", () => {
  it.each(["alpha2omega.nz", "www.alpha2omega.nz"])("uses the live API at %s", hostname => {
    expect(getContactSettings(hostname)?.apiUrl).toBe("https://api.alpha2omega.nz/contactus");
  });

  it.each(["staging.alpha2omega.nz", "localhost", "alpha2omega.nz.example.com", ""])("never uses the live API at %s", hostname => {
    expect(getContactSettings(hostname)).toBeNull();
  });
});

it("says that the form can't send messages from a test copy of the site", () => {
  // Unit tests run at localhost.
  render(<ContactForm />);

  expect(screen.getByText("This is a test copy of the website, so it can't send messages.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
});
