# Alpha2Omega

This is the website alpha2omega.nz, built with React and [Vite](https://vite.dev/).

## Development

- `npm install` installs the packages.
- `npm run dev` starts the development server.
- `npm run build` type-checks the application and creates the static site in `out/`.
- `npm run preview` serves the built site locally.
- `npm run lint` checks the code style.
- `npm test` runs the unit tests. `npm run test:watch` re-runs them as you edit.
- `npm run test:browser` builds the site, then runs the browser and visual tests. It needs [Docker](https://docs.docker.com/get-docker/).
- `npm run test:browser:update` does the same, and approves how the site looks now.

## Pages and search engines

`src/routes/pages.tsx` lists every page, with the title and description that Google shows for it. For each one, the build (`scripts/prerender.mjs`) writes an HTML file that already holds the page's words, so that search engines can read it, and adds the page to `sitemap.xml`. GitHub Pages shows `catalogue.html` at `/catalogue`.

To add a page, add it to that list, to the two menus (`src/components/header.tsx` and `src/routes/mobile-routes.ts`) and to `tests/pages.ts`. Then run `npm run test:browser:update` to make its approved pictures.

## Publishing

A push to `main` runs every test. If they all pass, the site that was tested is published to the `gh-pages` branch, which is the live site. If one fails, nothing is published. Pull requests run the same tests and publish nothing.

`npm run deploy` builds and publishes from your own computer, without the tests.

## Tests

- **Unit tests** (`tests/unit`) cover the contact form, the page at each address, the menus and the catalogue, for example that no two books share a download address.
- **Browser tests** (`tests/browser/journeys.spec.ts`) use the built site as a visitor would, on a desktop and a mobile screen size.
- **Visual tests** (`tests/browser/styling.spec.ts`) compare each page with an approved picture in `tests/browser/screenshots`.

No test contacts the live API or reCAPTCHA, so they don't check that a book's file exists. They do check what search engines see: that each page is found at its own address, with its own title, before any script runs. `scripts/pages-server.mjs` serves the built site to the browser tests by GitHub Pages' rules.

### When a visual test fails

1. Open the failed run on GitHub and download **browser-test-report**. Open its `index.html` to see the approved picture, the new one and the difference.
2. If you didn't mean to change how the site looks, fix the change.
3. If you did, run `npm run test:browser:update`, check the new pictures in `tests/browser/screenshots`, and commit them with your change. Adding a book to the catalogue is one such change.

Always update the pictures with that command, because text is drawn slightly differently outside its Docker image. A new version of `@playwright/test` brings a new browser, so it can need new pictures too.
