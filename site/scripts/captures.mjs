// Takes the pictures the watch room shows, from the built site itself:
// an eight-frame strip of every Lab toy, the project thumbnails that aren't
// game screenshots, and the stills used when WebGL is missing.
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
    const queue = [...slugs];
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
            await page.mouse.down();
            for (let i = 0; i < 14; i++) await page.mouse.move(...at(i * 0.3), { steps: 2 });
            await page.mouse.up();
            const frames = [];
            for (let i = 0; i < 8; i++) {
                await page.mouse.move(...at(4.2 + i * 0.45), { steps: 2 });
                await page.waitForTimeout(60);
                frames.push(await stage.screenshot());
            }
            await save(`lab/${slug}.webp`, frames, 240, 180, 0.38);
        }
        await page.close();
    }));
}

if (!only || only === "work") {
    const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
    const pick = process.argv[3];
    const shot = async (name, path, before) => {
        if (pick && pick !== name) return;
        await page.goto(URL_ + path, { waitUntil: "load" });
        await page.waitForTimeout(1500);
        await before?.();
        await save(`work/${name}.webp`, [await page.screenshot()], 960, 600, 0.75);
    };
    await shot("oxidized", "/oxidized/");
    await shot("gooba", "/gooba/", async () => {
        const input = page.locator('input[type="file"]').first();
        await input.setInputFiles(join(out, "../../../assets/img/dreamscape/sky-stairs.jpg"));
        await page.waitForTimeout(2500);
    });
    await shot("hex-colony", "/assets/game/play.html", async () => {
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1200);
    });
    await shot("battle", "/battle.html", async () => {
        await page.addStyleTag({ content: ".top, .page-head { display: none !important; }" });
        await page.getByRole("button", { name: /start|battle/i }).last().click();
        await page.waitForTimeout(9000);
        await page.locator(".pk-shell").scrollIntoViewIfNeeded();
    });
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.addInitScript(() => (window.__roomTest = true));
    const dragon = async (name, w, h, type) => {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(URL_ + "/sofy-dragons/", { waitUntil: "load" });
        await page.waitForFunction(() => window.__viewer?.current && window.__viewer.swap >= 1, null, { timeout: 60000 });
        await page.addStyleTag({ content: ".top, .sofy-info, .sofy-controls, .sofy-step, .sofy-kinds, .sofy-brand, .sofy-name { display: none !important } .sofy-hero { height: 100vh !important; background: #100806 !important } .sofy-hero canvas { inset: 0 !important; height: 100% !important }" });
        await page.waitForTimeout(600);
        // hold the frame with the wings spread, a little closer than the page has it
        await page.evaluate(() => {
            const v = window.__viewer;
            cancelAnimationFrame(v.raf);
            v.loop = () => {};
            v.reduced = true;
            v.blend = v.swap = 1;
            v.yaw = v.yawTo = 0.8;
            v.pitch = v.pitchTo = 0.2;
            v.t = 1.5 / 4.6;
            v.camera.zoom = 1.25;
            v.camera.updateProjectionMatrix();
            v.step(0.016);
        });
        const png = await page.screenshot();
        if (type === "png") await writeFile(join(out, "work", name), png);
        else await save(`work/${name}`, [png], w, h, 0.8);
    };
    await dragon("sofy-dragons.webp", 960, 640);
    await dragon("sofy-dragons-card.png", 1200, 630, "png");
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
