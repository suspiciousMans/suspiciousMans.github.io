// Finishes a build: copies in the standalone pages and files that live at the
// repo root, and gives every page its own HTML file with its own title and
// preview card, so each address answers with a 200.
//
//   node scripts/assemble.mjs            the real site, in dist/
//   node scripts/assemble.mjs preview    the shareable copy, in dist-preview/
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(site, "..");
const preview = process.argv[2] === "preview";
const out = join(site, preview ? "dist-preview" : "dist");
const copy = (from, to = from) => cp(join(root, from), join(out, to), { recursive: true });

for (const f of ["og-default.png"]) await copy("assets/img/" + f);
await copy("gooba");
await copy("oxidized");
// Dreamscape is off the site for now: put back copy("dreamscape"), its route and its page to return it.
await copy("logistica");
for (const f of ["hex-colony.js", "hex-colony_bg.wasm"]) if (existsSync(join(root, "assets/game", f))) await copy("assets/game/" + f);

if (preview) {
    // Private and temporary, so no analytics.
    const file = join(out, "index.html");
    const html = (await readFile(file, "utf8")).replace(/ crossorigin(?= (src|href)="\.)/g, "").replace(/\s*<!-- Cloudflare Web[^]*?End Cloudflare[^]*?-->/, "");
    await writeFile(file, html.replace("<!--meta-->", '<meta name="description" content="Preview of the rebuilt suspiciousMans site. Not live." />\n    <meta name="robots" content="noindex" />\n    <meta name="claude:search" content="Preview of a rebuilt personal portfolio website. The home page is a dithered 3D watch room with monitors for each game and tool, a lab terminal with 27 small interactive toys, and a Minecraft-style page with 74 dragons to turn around in 3D." />'));
} else {
    for (const dir of ["assets/game", "autocode", "tasks-97b57abb"]) await copy(dir);
    await copy("CNAME");

    const vite = await createServer({ root: site, server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" });
    const { pages, notFound, defaultImage, SITE_URL } = await vite.ssrLoadModule("/src/data/pages.js");
    await vite.close();

    const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const shell = await readFile(join(out, "index.html"), "utf8");
    for (const p of [...pages, notFound]) {
        const image = SITE_URL + (p.image || defaultImage);
        const url = SITE_URL + p.path;
        const meta = [
            `<meta name="description" content="${esc(p.description)}" />`,
            `<link rel="canonical" href="${url}" />`,
            `<meta property="og:type" content="website" />`,
            `<meta property="og:title" content="${esc(p.title)}" />`,
            `<meta property="og:description" content="${esc(p.description)}" />`,
            `<meta property="og:url" content="${url}" />`,
            `<meta property="og:image" content="${image}" />`,
            `<meta name="twitter:card" content="summary_large_image" />`,
            ...(p.noindex ? [`<meta name="robots" content="noindex" />`] : []),
        ].join("\n    ");
        const file = join(out, p.path.endsWith("/") ? p.path + "index.html" : p.path.endsWith(".html") ? p.path : p.path + ".html");
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, shell.replace(/<title>.*?<\/title>/, `<title>${esc(p.title)}</title>`).replace("<!--meta-->", meta));
    }

    const open = [...pages.filter((p) => !p.noindex).map((p) => p.path), "/oxidized/"];
    await writeFile(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${open.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join("\n")}\n</urlset>\n`);
    await writeFile(join(out, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
    if (!existsSync(join(out, ".nojekyll"))) await writeFile(join(out, ".nojekyll"), "");
    console.log(`${pages.length} pages written`);
}
