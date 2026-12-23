// Takes the pictures the watch room shows, from the built site itself:
// an eight-frame strip of every Lab toy, the Sofy Dragons pictures, and the stills used when WebGL is missing.
//
//   npm run build && node scripts/captures.mjs [toys|work|room]
// Needs Playwright with Chromium.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(site, "public/assets");
const only = process.argv[2];
const PORT = { toys: 4197, work: 4198 }[only] || 4199;
const URL_ = `http://localhost:${PORT}`;
const server = spawn("node", [join(site, "scripts/serve.mjs"), join(site, "dist"), String(PORT)]);
await new Promise((r) => server.stdout.once("data", r));
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

// Black and white, so the site can ink the result in any theme.
const mono = () => {
    localStorage.setItem("theme", "custom");
    localStorage.setItem("theme-custom", JSON.stringify({ bg: "#000000", ink: "#ffffff", text: "#ffffff", head: "#ffffff" }));
    localStorage.setItem("theme-vars", JSON.stringify({ "--bg": "#000000", "--fg": "#ffffff", "--fg-rgb": "255, 255, 255", "--fg-dim": "#ffffff" }));
    window.__roomTest = true;
};

const tool = await browser.newPage();
async function save(name, frames, w, h, quality = 0.6) {
    const data = await tool.evaluate(async ([frames, w, h, quality]) => {
        const c = document.createElement("canvas");
        c.width = w * frames.length;
        c.height = h;
        const x = c.getContext("2d");
        for (const [i, f] of frames.entries()) {
            const im = new Image();
            im.src = "data:image/png;base64," + f;
            await im.decode();
            const k = Math.max(w / im.width, h / im.height);
            x.drawImage(im, (im.width - w / k) / 2, (im.height - h / k) / 2, w / k, h / k, i * w, 0, w, h);
        }
        return c.toDataURL("image/webp", quality).split(",")[1];
    }, [frames.map((f) => f.toString("base64")), w, h, quality]);
    await mkdir(dirname(join(out, name)), { recursive: true });
    await writeFile(join(out, name), Buffer.from(data, "base64"));
    console.log(name, Math.round((data.length * 0.75) / 1024) + "K");
}

if (!only || only === "toys") {
    const index = await (await fetch(URL_ + "/sitemap.xml")).text();
    const slugs = [...index.matchAll(/\/lab\/([\w-]+)</g)].map((m) => m[1]);
    const queue = process.argv[3] ? process.argv[3].split(",") : [...slugs];
    // Some toys need time, more stirring, or a closer look before they're worth a picture:
    // [seconds to run first, how much of the stage to keep, strokes with the pointer down, and anything odd]
    const HELP = {
        "falling-sand": [1, 0.62, 420, "low"], "gravity": [6, 0.55, 14], "turmites": [16, 0.45, 0], "double-pendulum": [5, 0.6, 0], "pendulum-wave": [9, 0.7, 0],
        "spirograph": [9, 0.6, 0], "cloth": [1, 0.75, 14], "hex-toy": [0, 0.8, 4, "tap"], "swarm": [2, 0.6, 14], "boids": [9, 0.9, 0], "dither-paint": [0, 0.7, 70], "crystal": [14, 0.6, 0], "ox-1d": [9, 1, 0],
    };
    await Promise.all([1, 2, 3].map(async () => {
        const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
        await page.addInitScript(mono);
        for (let slug; (slug = queue.shift()); ) {
            await page.goto(`${URL_}/lab/${slug}`, { waitUntil: "load" });
            const stage = page.locator(".feature-stage canvas").first();
            await stage.waitFor();
            await page.addStyleTag({ content: ".toy-panel, .toy-tools, .top, [class*=hint] { visibility: hidden !important; }" });
            await stage.scrollIntoViewIfNeeded();
            const b = await stage.boundingBox();
            await page.waitForTimeout(700);
            const at = (a) => [b.x + b.width * (0.5 + 0.3 * Math.cos(a)), b.y + b.height * (0.5 + 0.28 * Math.sin(a * 1.3))];
            await page.mouse.move(...at(0));
            const [first, keep, strokes, odd] = HELP[slug] || [0, 1, 14];
            if (strokes) {
                await page.mouse.down();
                for (let i = 0; i < strokes; i++) await page.mouse.move(...at(i * 0.3), { steps: 2 });
                await page.mouse.up();
            }
            await page.waitForTimeout(first * 1000);
            const clip = { x: b.x + (b.width * (1 - keep)) / 2, y: b.y + (b.height * (1 - keep)) / (odd === "low" ? 1 : 2), width: b.width * keep, height: b.height * keep };
            const frames = [];
            for (let i = 0; i < 8; i++) {
                if (odd === "tap") i % 3 || await page.mouse.click(b.x + b.width * (0.4 + i * 0.05), b.y + b.height * 0.5);
                else await page.mouse.move(...at(4.2 + i * 0.45), { steps: 2 });
                await page.waitForTimeout(60);
                frames.push(await page.screenshot({ clip }));
            }
            await save(`lab/${slug}.webp`, frames, 240, 180, 0.38);
        }
        await page.close();
    }));
}

if (!only || only === "work") {
    // The Sofy Dragons title screen: the bare world for the home page, and the whole thing for link previews.
    for (const [name, w, h, hide] of [["sofy-dragons.webp", 1200, 900, true], ["sofy-dragons-card.png", 1200, 630, false]]) {
        const page = await browser.newPage({ viewport: { width: w, height: h } });
        await page.addInitScript(() => (window.__roomTest = true));
        await page.goto(URL_ + "/sofy-dragons/", { waitUntil: "load" });
        await page.waitForFunction(() => window.__viewers?.find((v) => v.title)?.swap >= 1, null, { timeout: 60000 });
        await page.addStyleTag({ content: `.mc-hotbar, .mc-foot, .mc-menu, .mc-splash { display: none !important } .mc-title { min-height: 0 !important } .mc-title-in { padding-top: 40px !important } ${hide ? ".mc-title-in { display: none !important }" : ""}` });
        await page.waitForTimeout(500);
        await page.evaluate((hide) => {
            const v = window.__viewers.find((v) => v.title);
            window.__viewers.forEach((o) => { cancelAnimationFrame(o.raf); o.loop = () => {}; });
            v.reduced = true;
            v.title = false;
            v.touched = true;
            v.blend = v.swap = 1;
            v.yaw = v.yawTo = 0.62;
            v.pitch = v.pitchTo = 0.06;
            v.t = 1.2 / 4.6;
            v.camera.clearViewOffset();
            v.camera.fov = hide ? 34 : 38;
            const { clientWidth, clientHeight } = v.canvas;
            v.camera.setViewOffset(clientWidth, clientHeight, 0, hide ? 0 : -clientHeight * 0.16, clientWidth, clientHeight);
            v.step(0.016);
        }, hide);
        const png = await page.screenshot();
        if (hide) await save("work/" + name, [png], w, h, 0.86);
        else await writeFile(join(out, "work", name), png);
        await page.close();
    }
}

if (!only || only === "room") {
    const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
    await page.addInitScript(mono);
    for (const [name, path] of [["home", "/"], ["work", "/projects.html"], ["lab", "/lab.html"], ["about", "/about.html"]]) {
        await page.goto(URL_ + path, { waitUntil: "load" });
        await page.waitForFunction(() => window.__room, null, { timeout: 60000 });
        await page.waitForTimeout(4000);
        // Ink on transparent, in the room's three tones (quality 1 is lossless).
        const b64 = await page.evaluate(() => {
            const r = window.__room;
            r.post.uniforms.cell.value = 3;
            r.step(0.016);
            const src = r.canvas;
            const c = document.createElement("canvas");
            c.width = src.width;
            c.height = src.height;
            const x = c.getContext("2d");
            r.step(0);
            x.drawImage(src, 0, 0);
            const d = x.getImageData(0, 0, c.width, c.height);
            for (let i = 0; i < d.data.length; i += 4) {
                const v = d.data[i];
                d.data[i + 3] = v < 40 ? 0 : v < 160 ? 80 : 255;
                d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
            }
            x.putImageData(d, 0, 0);
            return c.toDataURL("image/webp", 1).split(",")[1];
        });
        await writeFile(join(out, "room", name + ".webp"), Buffer.from(b64, "base64"));
        console.log("room/" + name, Math.round((b64.length * 0.75) / 1024) + "K");
    }
}

await browser.close();
server.kill();
