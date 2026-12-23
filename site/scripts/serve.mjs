// Serves a finished build the way GitHub Pages does (/about finds about.html,
// unknown addresses get 404.html with a 404).   node scripts/serve.mjs dist 4173
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const [dir = "dist", port = 4173] = process.argv.slice(2);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".xml": "application/xml", ".txt": "text/plain" };
const isFile = (p) => stat(p).then((s) => s.isFile(), () => false);

createServer(async (req, res) => {
    const path = join(dir, normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)));
    let file = null;
    for (const p of [path, path + ".html", join(path, "index.html")]) if (!file && (await isFile(p))) file = p;
    const code = file ? 200 : 404;
    file ||= join(dir, "404.html");
    res.writeHead(code, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(await readFile(file));
}).listen(+port, () => console.log(`http://localhost:${port}`));
