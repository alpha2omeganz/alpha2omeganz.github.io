// Serves out/ by GitHub Pages' rules, for the browser tests. `vite preview` answers 200 for any address,
// which hides pages that the real site would report as "not found".
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const port = Number(process.argv[2] ?? 4173);
const root = resolve("out");
const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8",
};
const isFile = path => existsSync(path) && statSync(path).isFile();

createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const path = join(root, normalize(decodeURIComponent(pathname)));

  if (!pathname.endsWith("/") && !isFile(path) && !isFile(`${path}.html`) && isFile(join(path, "index.html"))) {
    response.writeHead(301, { location: `${pathname}/` }).end();
    return;
  }

  const found = (pathname.endsWith("/") ? [join(path, "index.html")] : [path, `${path}.html`]).find(isFile);
  const file = found ?? join(root, "404.html");
  response.writeHead(found ? 200 : 404, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
}).listen(port, () => console.log(`Serving out/ on http://localhost:${port}`));
