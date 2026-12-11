// Serves the built site at its own base path, as GitHub Pages does.
//
//   node serve-site.mjs 4505
//
// astro preview would do, but it moves itself to the background when it isn't
// run by a person, and the tests need to know when it stops.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../site/", import.meta.url));
const dist = join(site, "dist");
const base = /const base = "([^"]*)"/.exec(readFileSync(join(site, "astro.config.mjs"), "utf8"))[1].replace(/\/$/, "");
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
};

createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  let file = join(dist, decodeURIComponent(pathname.startsWith(base) ? pathname.slice(base.length) : pathname));
  if (file.startsWith(dist) && existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!file.startsWith(dist) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
}).listen(Number(process.argv[2]));
