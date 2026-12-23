// Everything drawn on the CRTs in the room. Each screen is a 2D canvas in
// black and white; the room's shader maps white to the theme's ink.
import { asset } from "../base.js";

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
// Grayscale copy stretched to the full range, so dark screenshots still read.
export function levels(im, w = 640) {
    if (im.gray) return im.gray;
    const c = makeCanvas(w, Math.round((w * im.naturalHeight) / im.naturalWidth));
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(im, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height);
    const p = d.data;
    const hist = new Uint32Array(256);
    for (let i = 0; i < p.length; i += 4) hist[(p[i] = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) | 0)]++;
    const cut = (p.length / 4) * 0.015;
    let lo = 0;
    let hi = 255;
    for (let s = 0; lo < 200 && (s += hist[lo]) < cut; ) lo++;
    for (let s = 0; hi > lo + 20 && (s += hist[hi]) < cut; ) hi--;
    for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 * Math.min(1, Math.max(0, (p[i] - lo) / (hi - lo))) ** 0.8;
    x.putImageData(d, 0, 0);
    im.gray = c;
    return c;
}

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

// ---------- a project's monitor: its picture and its name ----------
export function drawProject(ctx, p, { hot, t, off }) {
    const { width: w, height: h } = ctx.canvas;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    if (off && !hot) return;
    const im = p.image && getImage(p.image);
    if (im?.ready) {
        cover(ctx, levels(im), 0, 0, w, h - 60);
    } else if (!p.image) {
        // No picture on purpose: a locked channel shows static.
        for (let y = 0; y < h; y += 8)
            for (let x = 0; x < w; x += 8) {
                const v = Math.random() * 110;
                ctx.fillStyle = `rgb(${v},${v},${v})`;
                ctx.fillRect(x, y, 8, 8);
            }
    }
    const bar = 74;
    ctx.fillStyle = hot ? W : "#000";
    ctx.fillRect(0, h - bar, w, bar);
    ctx.fillStyle = hot ? "#000" : W;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    fit(ctx, p.name.toUpperCase(), w - 40, 58, DISPLAY);
    ctx.fillText(p.name.toUpperCase(), 20, h - bar / 2 + 3);
    if (!hot && Math.floor(t * 1.2 + p.name.length) % 2) {
        ctx.beginPath();
        ctx.arc(w - 26, 28, 9, 0, 7);
        ctx.fill();
    }
}

// ---------- the big monitor ----------
export function drawEye(ctx, { look, t, blink }) {
    const { width: w, height: h } = ctx.canvas;
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    const open = blink;
    const rx = w * 0.4;
    const ry = h * 0.33 * open + 2;
    const lids = () => {
        ctx.beginPath();
        ctx.moveTo(cx - rx, cy);
        ctx.quadraticCurveTo(cx, cy - ry * 2, cx + rx, cy);
        ctx.quadraticCurveTo(cx, cy + ry * 2, cx - rx, cy);
        ctx.closePath();
    };
    ctx.save();
    lids();
    ctx.fillStyle = W;
    ctx.fill();
    ctx.clip();
    const ix = cx + look.x * w * 0.17;
    const iy = cy + look.y * h * 0.13;
    const r = h * 0.27;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(ix, iy, r, 0, 7);
    ctx.fill();
    ctx.strokeStyle = W;
    ctx.lineWidth = 5;
    for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + t * 0.06;
        const a0 = r * (0.56 + 0.05 * Math.sin(i * 7.3));
        ctx.beginPath();
        ctx.moveTo(ix + Math.cos(a) * a0, iy + Math.sin(a) * a0);
        ctx.lineTo(ix + Math.cos(a) * r * 0.9, iy + Math.sin(a) * r * 0.9);
        ctx.stroke();
    }
    ctx.fillStyle = W;
    ctx.fillRect(ix - r * 0.32, iy - r * 0.42, r * 0.26, r * 0.26);
    ctx.restore();
    ctx.lineWidth = 12;
    ctx.strokeStyle = W;
    lids();
    ctx.stroke();
    // lashes
    ctx.lineWidth = 9;
    for (let i = -4; i <= 4; i++) {
        const u = i / 5;
        const x = cx + u * rx;
        const y = cy - ry * (1 - u * u);
        ctx.beginPath();
        ctx.moveTo(x, y - 16);
        ctx.lineTo(x + u * 46, y - 16 - 40 * open);
        ctx.stroke();
    }
}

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
export function drawCork(ctx, onload) {
    const { width: w, height: h } = ctx.canvas;
    ctx.fillStyle = "#4a4a4a";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
        const v = 40 + Math.random() * 70;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 4, 3);
    }
    const pins = [];
    const photo = (src, label, x, y, s, a) => {
        const im = getImage(src, onload);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = "#111";
        ctx.fillRect(-s / 2 + 10, -s / 2 + 12, s, s * 1.08);
        ctx.fillStyle = "#e8e8e8";
        ctx.fillRect(-s / 2, -s / 2, s, s * 1.08);
        if (im.ready) {
            cover(ctx, levels(im), -s / 2 + 12, -s / 2 + 12, s - 24, s * 0.78);
        }
        ctx.fillStyle = "#000";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `800 ${s * 0.17}px ${DISPLAY}`;
        ctx.fillText(label, 0, s * 0.46);
        ctx.restore();
        pins.push([x, y - s * 0.44]);
    };
    const note = (lines, x, y, nw, a) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        const nh = lines.length * 40 + 44;
        ctx.fillStyle = "#111";
        ctx.fillRect(-nw / 2 + 8, -nh / 2 + 10, nw, nh);
        ctx.fillStyle = "#fff";
        ctx.fillRect(-nw / 2, -nh / 2, nw, nh);
        ctx.fillStyle = "#000";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.font = `400 27px ${PIXEL}`;
        lines.forEach((l, i) => ctx.fillText(l, -nw / 2 + 20, -nh / 2 + 42 + i * 40));
        ctx.restore();
        pins.push([x, y - nh / 2 + 10]);
    };
    photo("/assets/img/dreamscape/mycelium-grove.jpg", "DREAMSCAPE", 210, 230, 300, -0.07);
    photo("/assets/work/hex-colony.webp", "HEX COLONY", 1010, 210, 290, 0.06);
    photo("/assets/img/autocode-preview.png", "AUTOCODE", 1000, 600, 270, -0.05);
    photo("/assets/work/oxidized.webp", "OXIDIZED", 230, 620, 270, 0.08);
    note(["who keeps", "writing Rust", "at 3 AM?"], 600, 640, 270, -0.03);
    // the suspect
    ctx.save();
    ctx.translate(610, 330);
    ctx.rotate(0.02);
    ctx.fillStyle = "#fff";
    ctx.fillRect(-150, -190, 300, 380);
    ctx.fillStyle = "#000";
    ctx.fillRect(-132, -172, 264, 270);
    ctx.fillStyle = "#ddd";
    ctx.beginPath();
    ctx.arc(0, -55, 62, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 98, 116, 84, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.fillRect(-70, -76, 140, 26);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 62px ${DISPLAY}`;
    ctx.fillText("SUSPICIOUS", 0, 146);
    ctx.restore();
    pins.push([610, 156]);
    return pins;
}
