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

## Staging and production

A push to `main` runs every test. If they all pass, the site that was tested goes to staging.alpha2omega.nz. It goes to alpha2omega.nz once that is approved on GitHub. If a test fails, nothing is published. Pull requests run the same tests and publish nothing.

| | Staging | Production |
| --- | --- | --- |
| Published to | the repository named in the `staging` environment's `DEPLOY_REPO` | this repository's `gh-pages` branch |
| Contact form | can't send messages, because staging has no API yet | `api.alpha2omega.nz` |
| Book downloads | the live books | the live books |
| Search engines | asked by `robots.txt` to stay away | let in |

Both get the same build. The site looks at its own address to choose what the contact form uses, in `src/utilities/get-settings.ts`. On your own computer it behaves as staging does.

On GitHub, the `staging` environment needs the variables `DEPLOY_REPO` and `DEPLOY_URL` and the secret `DEPLOY_PAT`, a token that can write to that repository. When the token expires, releases stop at staging until `DEPLOY_PAT` is replaced. The `production` environment needs a required reviewer. Without one, production doesn't wait for approval.

`npm run deploy` builds and publishes to production from your own computer, without the tests, staging or approval.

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
