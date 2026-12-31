import { readFileSync } from "node:fs";
import { test as base, expect, Page } from "@playwright/test";

const interFont = readFileSync("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2");

const fontCss = `@font-face {
  font-family: Inter; font-style: normal; font-weight: 100 900; font-display: block;
  src: url(https://fonts.gstatic.com/inter.woff2) format("woff2");
}`;

// Stands in for Google's script: a box of the same size, which approves whoever clicks it.
// Its token names the site key, so that a test can tell which key a message was sent with.
const recaptchaScript = `
  window.grecaptcha = {
    render: (container, options) => {
      const box = document.createElement("button");
      box.type = "button";
      box.textContent = "I'm not a robot";
      box.style.cssText = "width: 304px; height: 78px; border: 1px solid #d3d3d3; background: #f9f9f9; color: #000";
      box.onclick = () => {
        box.textContent = "Checked";
        options.callback("token for " + options.sitekey);
      };
      container.append(box);
      return 0;
    },
    reset: () => {
      document.querySelector("form button").textContent = "I'm not a robot";
    },
  };
  // Like the real script, this says it is ready only after it has finished loading.
  const ready = new URL(document.currentScript.src).searchParams.get("onload");
  document.currentScript.addEventListener("load", () => window[ready]());
`;

// The contact form works only at the live address, so tests of it show the built site there.
export const LIVE = "https://alpha2omega.nz";
export const API = "https://api.alpha2omega.nz/contactus";

// Every test starts with the outside world replaced. Nothing here can reach the real contact API or
// reCAPTCHA, and a request to anywhere unexpected fails the test.
export const test = base.extend<{ page: Page }>({
  page: async ({ page, baseURL }, run) => {
    const problems: Array<string> = [];
    page.on("pageerror", error => problems.push(`Error on the page: ${error.message}`));
    // React reports a page that differs from the one that the build drew as an error in the console.
    page.on("console", message => {
      if (message.type() === "error" && message.text().includes("React")) {
        problems.push(message.text());
      }
    });

    await page.route(url => url.origin !== baseURL, async route => {
      const url = new URL(route.request().url());
      if (["alpha2omega.nz", "www.alpha2omega.nz", "staging.alpha2omega.nz"].includes(url.host)) {
        return route.fulfill({ response: await route.fetch({ url: `${baseURL}${url.pathname}` }) });
      }
      if (url.host === "fonts.googleapis.com") {
        return route.fulfill({ contentType: "text/css", body: fontCss });
      }
      if (url.host === "fonts.gstatic.com") {
        return route.fulfill({ contentType: "font/woff2", body: interFont, headers: { "access-control-allow-origin": "*" } });
      }
      if (url.host === "www.google.com" && url.pathname.startsWith("/recaptcha/")) {
        return route.fulfill({ contentType: "text/javascript", body: recaptchaScript });
      }
      problems.push(`Unexpected request to ${url.href}`);
      return route.abort();
    });

    await run(page);
    expect(problems).toEqual([]);
  },
});

export async function fillInMessage(page: Page) {
  await page.getByLabel("First Name").fill("Ada");
  await page.getByLabel("Last Name").fill("Reader");
  await page.getByLabel("Email Address").fill("ada@example.com");
  await page.getByLabel("Subject").fill("A question");
  await page.getByLabel("Message").fill("Where can I find the Sigma series?");
}

export { expect };
