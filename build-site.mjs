import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { extname, resolve } from "node:path";

const root = resolve(import.meta.dirname);
const output = resolve(root, "dist/server");
const sources = [
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/account", "account.html"],
  ["/account/", "account.html"],
  ["/account.html", "account.html"],
  ["/styles.css", "styles.css"],
  ["/script.js", "script.js"],
  ["/account.js", "account.js"],
  ["/images/logo-dark.png", "images/logo-dark.png"],
  ["/images/logo-light.png", "images/logo-light.png"],
  ["/images/blacknode-logo-dark.png", "images/blacknode-logo-dark.png"],
  ["/images/blacknode-logo-light.png", "images/blacknode-logo-light.png"],
  ["/images/blacknode-newton-workspace.png", "images/blacknode-newton-workspace.png"],
];

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
};

const assets = {};
for (const [route, file] of sources) {
  const bytes = await readFile(resolve(root, file));
  assets[route] = {
    body: bytes.toString("base64"),
    type: contentTypes[extname(file)] || "application/octet-stream",
  };
}

const worker = `const assets = ${JSON.stringify(assets)};

function decode(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const asset = assets[url.pathname];
    if (!asset) return new Response("Not found", { status: 404 });
    return new Response(decode(asset.body), {
      headers: {
        "content-type": asset.type,
        "cache-control": url.pathname === "/" || url.pathname.endsWith(".html") ? "no-cache" : "public, max-age=86400",
        "x-content-type-options": "nosniff",
        "referrer-policy": "strict-origin-when-cross-origin",
      },
    });
  },
};
`;

await rm(resolve(root, "dist"), { recursive: true, force: true });
await mkdir(output, { recursive: true });
await writeFile(resolve(output, "index.js"), worker, "utf8");
console.log(`Built Blacknode site (${Math.round(Buffer.byteLength(worker) / 1024)} KiB worker)`);
