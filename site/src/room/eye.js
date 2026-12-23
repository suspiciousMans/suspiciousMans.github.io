// The eye on the big monitor: a tight, heavy-lidded close-up, shaded by hand
// in gray so the room's dithering turns it into something like an engraving.
// It's worked out per pixel on a small grid, which is as fine as the dither.
import { makeCanvas } from "./screens.js";

const GW = 272;
const GH = 204;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (v, at, w) => Math.exp(-(((v - at) / w) ** 2));

let grid; // everything that depends only on where a pixel is
function prepare() {
    let s = 9;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const n = Array.from({ length: 4096 }, rnd);
    const noise = (x, y) => {
        const i = Math.floor(x);
        const j = Math.floor(y);
        const u = x - i;
        const v = y - j;
        const at = (a, b) => n[((a & 63) + (b & 63) * 64)];
        return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    };
    const skin = new Float32Array(GW * GH);
    const brow = new Float32Array(GW * GH);
    for (let j = 0; j < GH; j++)
        for (let i = 0; i < GW; i++) {
            const x = ((i + 0.5) / GW) * 2.66 - 1.33;
            const y = ((j + 0.5) / GH) * 2 - 1;
            // light from the upper left, falling off toward the temple and the nose
            let v = 0.6 - 0.13 * x - 0.16 * smooth(0.35, 1, y) - 0.36 * smooth(0.95, 1.33, x) - 0.42 * smooth(-0.92, -1.33, x) * smooth(-0.7, 0.3, y);
            v += (noise(x * 26 + 30, y * 26 + 30) - 0.5) * 0.09 + (noise(x * 9 + 9, y * 9 + 9) - 0.5) * 0.07;
            skin[j * GW + i] = v;
            // the brow comes down hard toward the nose, which is most of the attitude
            const mid = -0.6 - 0.2 * smooth(-1.1, 0.45, x) + 0.34 * smooth(0.45, 1.3, x);
            const thick = 0.17 * smooth(-1.28, -0.9, x) * (1 - 0.6 * smooth(0.1, 1.3, x));
            const d = (y - mid) / Math.max(0.02, thick);
            const lean = 0.5 - 2.1 * smooth(-1.15, 0.5, x);
            const along = x + (y - mid) * lean;
            const hair = noise(along * 38 + 60, (y - mid) * 5 + 3) * 0.6 + noise(along * 71 + 20, (y - mid) * 8 + 9) * 0.4;
            brow[j * GW + i] = clamp((1.15 - Math.abs(d) + (hair - 0.5) * 2.1) * 1.5) * (0.6 + 0.4 * hair);
        }
    const fiber = Float32Array.from({ length: 720 }, (_, a) => {
        const t = (a / 720) * 64;
        return noise(t, 1.5) * 0.4 + noise(t * 2 + 7, 20.5) * 0.35 + noise(t * 4 + 3, 40.5) * 0.25;
    });
    const lashes = Array.from({ length: 34 }, (_, i) => {
        const u = (i + rnd() * 0.8) / 34;
        return { u, len: (0.1 + 0.13 * Math.sin(Math.PI * Math.min(1, u * 0.75 + 0.2)) ** 2) * (0.75 + rnd() * 0.5) * (0.6 + u * 0.75), lean: (u - 0.3) * 1.25 + (rnd() - 0.5) * 0.3 };
    });
    const canvas = makeCanvas(GW, GH);
    const ctx = canvas.getContext("2d");
    return { skin, brow, fiber, lashes, canvas, ctx, shot: ctx.createImageData(GW, GH) };
}

const L = -1.02; // inner and outer corner
const R = 1.04;
const base = (s) => 0.2 - 0.23 * s;
const upper = (s, open) => base(s) - (0.4 * Math.sin(Math.PI * s ** 0.8) ** 0.72) * open + 0.12 * (1 - open) * Math.sin(Math.PI * s);
const lower = (s, open) => base(s) + 0.23 * Math.sin(Math.PI * s ** 1.22) ** 0.85 * (0.5 + 0.5 * open) + 0.02 * (1 - open);

export function drawEye(ctx, { look, t, blink }) {
    grid ||= prepare();
    const { skin, brow, fiber, lashes, canvas, shot } = grid;
    // Never wide open. It narrows when you're right in front of it.
    const near = 1 - clamp(Math.hypot(look.x, look.y) * 1.3);
    const open = blink * (0.88 - 0.2 * near);
    const ix = 0.06 + look.x * 0.42;
    const iy = 0.0 + look.y * 0.16;
    const r = 0.375;
    const pupil = 0.145 + 0.012 * Math.sin(t * 0.9) - 0.02 * near;
    const px = shot.data;
    // lid lines, one per column
    for (let i = 0; i < GW; i++) {
        const x = ((i + 0.5) / GW) * 2.66 - 1.33;
        const s = clamp((x - L) / (R - L));
        const inside = x > L && x < R;
        const up = inside ? upper(s, open) : base(s);
        const low = inside ? lower(s, open) : base(s);
        const ends = Math.sin(Math.PI * s);
        const fold = upper(clamp(s, 0.03, 1), 0.86 + 0.14 * open) - 0.1 - 0.05 * ends + (x > R ? (x - R) * 0.7 : 0);
        const bag = lower(s, 1) + 0.15 + 0.05 * ends;
        for (let j = 0; j < GH; j++) {
            const k = j * GW + i;
            const y = ((j + 0.5) / GH) * 2 - 1;
            let v;
            if (inside && y > up && y < low) {
                // the ball, rounded off, with the lid's shadow across the top
                const d = Math.hypot(x - ix, y - iy);
                v = 0.97 - 0.42 * smooth(0.45, 1.05, Math.abs(x)) - 0.1 * smooth(0, 0.3, y);
                if (x < -0.84) v = 0.5 + 0.2 * bump(x, -0.93, 0.05); // tear duct
                if (d < r) {
                    const a = Math.atan2(y - iy, x - ix);
                    const f = fiber[Math.floor(((a / Math.PI + 1) / 2) * 719.9)];
                    const q = (d - pupil) / (r - pupil);
                    // brightest low down, where light comes out through the far side
                    v = 0.16 + f * 0.5 + 0.34 * smooth(-0.3, 1, (y - iy) / r) * bump(q, 0.55, 0.38);
                    v *= 0.55 + 0.45 * smooth(0, 0.3, q);
                    v *= 1 - 0.92 * smooth(0.74, 0.97, q);
                    if (d < pupil) v = 0;
                }
                v *= 0.3 + 0.7 * smooth(0, 0.2, y - up);
                // a monitor's reflection: tilted, and split by its own frame
                const gx = x - ix + 0.13 + (y - iy) * 0.12;
                const gy = y - iy + 0.1 - (x - ix) * 0.1;
                if (Math.abs(gx) < 0.075 && Math.abs(gy) < 0.055 && y > up + 0.03) v = Math.abs(gx + 0.02) < 0.009 ? 0.35 : 1;
                if (d < r && bump(d, r * 0.72, 0.03) > 0.5 && x > ix + 0.12 && y > iy + 0.12) v = Math.max(v, 0.85);
                if (low - y < 0.022) v = 0.92; // wet edge
            } else {
                v = skin[k];
                const lid = inside || x >= R;
                if (y <= up && lid) {
                    // lid: rounded, then the crease, then the hollow under the brow
                    const g = clamp((y - fold) / Math.max(0.03, up - fold));
                    const ease = smooth(0, 0.2, s);
                    if (y > fold) v += (0.24 * Math.sin(Math.PI * Math.min(1, g * 1.12)) - 0.12) * ease;
                    v -= 0.62 * bump(y, fold, 0.022 + 0.012 * s) * smooth(0, 0.12, s);
                    v -= 0.3 * smooth(0.42, 0, fold - y) * (y < fold ? 1 : 0) * (0.65 + 0.5 * (1 - s)) * ease;
                }
                if (y < -0.3) v += 0.22 * bump(y, -0.42 - 0.12 * s, 0.09) * smooth(0.2, 0.8, s);
                if (y >= low) {
                    v += 0.16 * bump(y, low + 0.05, 0.035) * ends;
                    v -= 0.34 * bump(y, bag, 0.035) * smooth(0, 0.2, s) * (1 - 0.55 * s);
                    v -= 0.2 * bump(y, bag + 0.17 - 0.1 * s, 0.03) * smooth(0.02, 0.2, s) * (1 - smooth(0.35, 0.75, s));
                    v += 0.12 * bump(y, bag + 0.08, 0.05) * ends;
                }
                if (x > R) v -= 0.3 * (bump(y, base(1) + (x - R) * 0.6, 0.014) + bump(y, base(1) - 0.05 - (x - R) * 0.25, 0.012)) * smooth(1.33, R, x);
                // lash line
                if (inside) v *= 1 - 0.95 * bump(y, up - 0.008, 0.02 + 0.012 * s) - 0.35 * bump(y, low + 0.008, 0.012) * smooth(0.25, 0.6, s);
                v *= 1 - 0.96 * brow[k];
            }
            const g = clamp(v) * 255;
            const o = k * 4;
            px[o] = px[o + 1] = px[o + 2] = g;
            px[o + 3] = 255;
        }
    }
    grid.ctx.putImageData(shot, 0, 0);
    const { width: w, height: h } = ctx.canvas;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(canvas, 0, 0, w, h);

    // lashes, each a tapered hook
    const X = (x) => ((x + 1.33) / 2.66) * w;
    const Y = (y) => ((y + 1) / 2) * h;
    ctx.fillStyle = "#000";
    for (const { u, len, lean } of lashes) {
        const s = 0.1 + u * 0.88;
        const x = L + s * (R - L);
        const y = upper(s, open);
        const down = 1 - open; // they swing down as it shuts
        const tx = x + len * lean;
        const ty = y - len * (1 - 1.9 * down) + 0.03;
        const mx = x + len * lean * 0.25;
        const my = y + len * 0.18 - len * 0.5 * (1 - 1.9 * down) + 0.05;
        const b = 0.013;
        ctx.beginPath();
        ctx.moveTo(X(x - b), Y(y));
        ctx.quadraticCurveTo(X(mx - b * 0.6), Y(my), X(tx), Y(ty));
        ctx.quadraticCurveTo(X(mx + b * 0.8), Y(my), X(x + b), Y(y));
        ctx.fill();
    }
    for (let i = 0; i < 13; i++) {
        const s = 0.38 + i * 0.046;
        const x = L + s * (R - L);
        const y = lower(s, open);
        const l = 0.05 + 0.03 * lashes[i * 2].u + 0.02 * (i % 3);
        ctx.beginPath();
        ctx.moveTo(X(x - 0.007), Y(y));
        ctx.quadraticCurveTo(X(x), Y(y + l * 0.6), X(x + l * 0.7), Y(y + l));
        ctx.quadraticCurveTo(X(x + 0.012), Y(y + l * 0.4), X(x + 0.007), Y(y));
        ctx.fill();
    }
}
