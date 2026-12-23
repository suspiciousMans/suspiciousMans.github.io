// Everything drawn on the CRTs in the room. Each screen is a 2D canvas in
// black and white; the room's shader maps white to the theme's ink.
import { asset } from "../base.js";
import items from "../data/sofy-items.json";
import { drawEye } from "./eye.js";

export { drawEye };

const W = "#fff";
const TOUCH = matchMedia("(hover: none)").matches;
const DISPLAY = '"Big Shoulders Display", Impact, sans-serif';
const PIXEL = '"Silkscreen", "JetBrains Mono", monospace';

export function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
}

const images = new Map();
export function getImage(src, onload) {
    let im = images.get(src);
    if (!im) {
        im = new Image();
        im.waiting = [];
        im.onload = () => {
            im.ready = true;
            im.waiting.forEach((f) => f());
            im.waiting = [];
        };
        im.src = asset(src);
        images.set(src, im);
    }
    if (!im.ready && onload) im.waiting.push(onload);
    return im;
}

function cover(ctx, im, x, y, w, h, sx = 0, sw = im.naturalWidth || im.width) {
    const sh = im.naturalHeight || im.height;
    const k = Math.max(w / sw, h / sh);
    const cw = w / k;
    const ch = h / k;
    ctx.drawImage(im, sx + (sw - cw) / 2, (sh - ch) / 2, cw, ch, x, y, w, h);
}

function fit(ctx, text, max, size, family, weight = "800") {
    do {
        ctx.font = `${weight} ${size}px ${family}`;
        size -= 4;
    } while (ctx.measureText(text).width > max && size > 14);
}

// ---------- a project's monitor: its name, and a picture once there's a good one ----------
export function drawProject(ctx, p, { hot, t, off }) {
    const { width: w, height: h } = ctx.canvas;
    ctx.fillStyle = hot ? W : "#000";
    ctx.fillRect(0, 0, w, h);
    if (off && !hot) return;
    ctx.fillStyle = hot ? "#000" : W;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    const icons = p.icon && getImage("/sofy-dragons/items.png");
    if (icons?.ready) {
        // one of the mod's own 16 by 16 icons, blown up
        const i = items.ids.indexOf(p.icon);
        const s = Math.floor((h - 110) / 16) * 16;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(icons, (i % items.cols) * 16, Math.floor(i / items.cols) * 16, 16, 16, (w - s) / 2, 14, s, s);
        ctx.imageSmoothingEnabled = true;
    } else if (!p.icon) {
        const inset = 26;
        ctx.strokeStyle = hot ? "#000" : "#8a8a8a";
        ctx.lineWidth = 4;
        ctx.strokeRect(inset, inset, w - inset * 2, h - 110 - inset);
        ctx.textAlign = "center";
        fit(ctx, "placeholder", w - inset * 2 - 40, 44, PIXEL, "400");
        ctx.fillText("placeholder", w / 2, (h - 110 + inset) / 2);
        ctx.textAlign = "left";
    }
    fit(ctx, p.name.toUpperCase(), w - 52, 74, DISPLAY);
    ctx.fillText(p.name.toUpperCase(), 26, h - 48);
    if (!hot && Math.floor(t * 1.2 + p.name.length) % 2) {
        ctx.beginPath();
        ctx.arc(w - 30, h - 50, 8, 0, 7);
        ctx.fill();
    }
}

export function drawStatic(ctx) {
    const { width: w, height: h } = ctx.canvas;
    for (let y = 0; y < h; y += 2)
        for (let x = 0; x < w; x += 2) {
            const v = Math.random() ** 2 * 170;
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(x, y, 2, 2);
        }
}

// ---------- the big monitor ----------
function wrap(ctx, text, max) {
    const out = [];
    let line = "";
    for (const word of text.split(" ")) {
        const next = line ? line + " " + word : word;
        if (ctx.measureText(next).width > max && line) {
            out.push(line);
            line = word;
        } else line = next;
    }
    out.push(line);
    return out;
}

export function drawBrief(ctx, p) {
    const { width: w, height: h } = ctx.canvas;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = W;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    fit(ctx, p.name.toUpperCase(), w - 110, 170, DISPLAY);
    ctx.fillText(p.name.toUpperCase(), 54, 200);
    ctx.fillRect(54, 232, w - 108, 5);
    ctx.font = `500 38px Inter, sans-serif`;
    wrap(ctx, p.line, w - 110).slice(0, 6).forEach((l, i) => ctx.fillText(l, 54, 300 + i * 52));
    ctx.font = `400 30px ${PIXEL}`;
    ctx.fillText(p.tags.join(" / "), 54, h - 130);
    ctx.fillRect(54, h - 100, ctx.measureText(p.verb).width + 48, 58);
    ctx.fillStyle = "#000";
    ctx.fillText(p.verb, 78, h - 61);
}

// ---------- the Lab terminal ----------
export const LAB_ROWS = 10;
const LIST = { x: 44, y: 150, w: 520, row: 54 };

export function drawLab(ctx, items, { index, top, t }) {
    const { width: w, height: h } = ctx.canvas;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = W;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `800 96px ${DISPLAY}`;
    ctx.fillText("THE LAB", LIST.x, 84);
    ctx.font = `400 26px ${PIXEL}`;
    ctx.textAlign = "right";
    ctx.fillText(`${index + 1} of ${items.length}`, w - 48, 84);
    ctx.textAlign = "left";
    for (let i = 0; i < LAB_ROWS; i++) {
        const it = items[top + i];
        if (!it) break;
        const y = LIST.y + i * LIST.row;
        const on = top + i === index;
        ctx.fillStyle = on ? W : "#000";
        ctx.fillRect(LIST.x, y, LIST.w, LIST.row - 4);
        ctx.fillStyle = on ? "#000" : "#ddd";
        ctx.font = `400 28px ${PIXEL}`;
        ctx.fillText(it.name, LIST.x + 16, y + LIST.row / 2 - 1);
        if (!on) {
            ctx.fillStyle = "#555";
            ctx.fillRect(LIST.x, y + LIST.row - 3, LIST.w, 2);
        }
    }
    // scroll position
    ctx.fillStyle = "#444";
    ctx.fillRect(LIST.x + LIST.w + 12, LIST.y, 6, LIST.row * LAB_ROWS);
    ctx.fillStyle = W;
    ctx.fillRect(LIST.x + LIST.w + 12, LIST.y + (LIST.row * LAB_ROWS * top) / items.length, 6, (LIST.row * LAB_ROWS * LAB_ROWS) / items.length);

    // preview: a filmstrip of eight frames captured from the toy itself
    const px = 616;
    const pw = w - px - 48;
    const ph = Math.round(pw * 0.75);
    const it = items[index];
    const im = getImage(`/assets/lab/${it.slug}.webp`);
    ctx.strokeStyle = W;
    ctx.lineWidth = 3;
    if (im.ready) {
        const fw = im.naturalWidth / 8;
        ctx.imageSmoothingEnabled = false;
        cover(ctx, im, px, LIST.y, pw, ph, Math.floor(t * 6) % 8 * fw, fw);
        ctx.imageSmoothingEnabled = true;
    }
    ctx.strokeRect(px, LIST.y, pw, ph);
    ctx.fillStyle = W;
    ctx.font = `500 24px Inter, sans-serif`;
    wrap(ctx, it.blurb, pw).slice(0, 6).forEach((l, i) => ctx.fillText(l, px, LIST.y + ph + 36 + i * 32));
    ctx.font = `400 22px ${PIXEL}`;
    ctx.fillStyle = "#bbb";
    ctx.fillText(TOUCH ? "TAP to pick     TAP again to open" : "UP / DOWN to pick     ENTER to open", LIST.x, h - 40);
}

export function labHit(x, y, top, count) {
    if (x < LIST.x || x > LIST.x + LIST.w) return x > 616 && y > LIST.y && y < 560 ? "open" : null;
    const i = Math.floor((y - LIST.y) / LIST.row);
    return i >= 0 && i < LAB_ROWS && top + i < count ? top + i : null;
}

// ---------- the corkboard ----------
export function drawCork(ctx) {
    const { width: w, height: h } = ctx.canvas;
    ctx.fillStyle = "#4a4a4a";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
        const v = 40 + Math.random() * 70;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 4, 3);
    }
    const pins = [];
    const paper = (x, y, pw, ph, a, draw) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = "#111";
        ctx.fillRect(-pw / 2 + 9, -ph / 2 + 11, pw, ph);
        ctx.fillStyle = "#fff";
        ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
        ctx.fillStyle = "#000";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        draw(-pw / 2, -ph / 2);
        ctx.restore();
        pins.push([x, y - ph / 2 + 12]);
    };
    // an index card: a name, and what's known about it
    const card = (name, facts, x, y, a) =>
        paper(x, y, 330, 224, a, (l, t) => {
            fit(ctx, name, 290, 76, DISPLAY);
            ctx.fillText(name, l + 20, t + 56);
            ctx.fillRect(l + 20, t + 94, 290, 5);
            facts.forEach((f, i) => {
                fit(ctx, f, 290, 44, DISPLAY);
                ctx.fillText(f, l + 20, t + 132 + i * 48);
            });
        });
    card("HEX COLONY", ["Rust. Hexagons.", "No witnesses."], 205, 180, -0.05);
    card("SOFY DRAGONS", ["74 kinds.", "All of them watching."], 1020, 180, 0.05);
    card("AUTOCODE", ["Makes strangers", "write code."], 1000, 590, -0.04);
    card("OXIDIZED", ["Invented own", "language. Why?"], 210, 610, 0.06);
    paper(612, 640, 270, 164, -0.03, (l, t) => {
        ctx.font = `800 44px ${DISPLAY}`;
        ["Who keeps", "writing Rust", "at 3 AM?"].forEach((f, i) => ctx.fillText(f, l + 20, t + 38 + i * 46));
    });
    // the suspect: the same eye as the one on the wall
    paper(612, 300, 372, 400, 0.02, (l, t) => {
        const eye = makeCanvas(1024, 772);
        drawEye(eye.getContext("2d"), { look: { x: 0.5, y: 0.1 }, t: 0, blink: 1 });
        ctx.drawImage(eye, l + 18, t + 18, 336, 253);
        ctx.textAlign = "center";
        fit(ctx, "SUSPICIOUS", 330, 92, DISPLAY);
        ctx.fillText("SUSPICIOUS", 0, t + 336);
    });
    return pins;
}
