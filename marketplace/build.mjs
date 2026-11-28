import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, relative, resolve } from "node:path";

const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".jpg": "image/jpeg",
  ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8",
};
const assets = Object.create(null);
function add(file, route) {
  const mime = types[extname(file)];
  if (!mime) return;
  assets[route] = {
    body: readFileSync(file).toString("base64"),
    mime,
    cache: route.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
  };
}
const marketing = resolve("dist-marketing");
for (const file of readdirSync(marketing, { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const path = resolve(file.parentPath, file.name);
  add(path, "/" + relative(marketing, path).replaceAll("\\", "/"));
}
add("marketplace/index.html", "/marketplace");
add("marketplace/app.js", "/marketplace/app.js");
add("marketplace/site.css", "/marketplace/site.css");
add("src/assets/logo.svg", "/marketplace/logo.svg");

const worker = readFileSync("marketplace/worker.mjs", "utf8")
  .replace("/* __MARKETPLACE_ASSETS__ */", () => "const ASSETS = " + JSON.stringify(assets) + ";");
const out = resolve("dist-marketplace/server/index.js");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, worker);
console.log("Built CloudCXO Worker with " + Object.keys(assets).length + " assets.");
