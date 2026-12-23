// The block textures on the Sofy Dragons page. All of them are painted here,
// pixel by pixel, from a handful of colors and a seeded random.
import { makeCanvas } from "../room/screens.js";

export function random(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const dot = (x, c, i, j, w = 1, h = 1) => { x.fillStyle = c; x.fillRect(i, j, w, h); };

// Speckle: loose clumps of close shades, the way a hand-painted block looks.
function speckle(x, colors, r, ox = 0, rows = 16) {
    const cell = Array.from({ length: 64 }, () => r());
    for (let j = 0; j < rows; j++)
        for (let i = 0; i < 16; i++) {
            const v = cell[((j >> 1) * 8 + (i >> 1)) % 64] * 0.45 + r() * 0.55;
            dot(x, colors[Math.min(colors.length - 1, Math.floor(v * colors.length))], ox + i, j);
        }
}

const PAINT = {
    speckle(x, c, r, ox) { speckle(x, c, r, ox); },
    // a lip of the first palette hanging over the second
    lip(x, c, r, ox, [top]) {
        speckle(x, c, r, ox);
        for (let i = 0; i < 16; i++) {
            const d = 3 + Math.floor(r() * 3);
            for (let j = 0; j < d; j++) dot(x, top[Math.floor(r() * top.length)], ox + i, j);
        }
    },
    bricks(x, c, r, ox) {
        speckle(x, c.slice(1), r, ox);
        for (let j = 0; j < 16; j += 4) {
            dot(x, c[0], ox, j + 3, 16, 1);
            for (let i = j % 8 ? 3 : 7; i < 16; i += 8) dot(x, c[0], ox + i, j, 1, 3);
        }
    },
    planks(x, c, r, ox) {
        for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i += 2) dot(x, c[1 + Math.floor(r() * (c.length - 1))], ox + i, j, 2 + Math.floor(r() * 3), 1);
        for (let j = 3; j < 16; j += 4) dot(x, c[0], ox, j, 16, 1);
        [[4, 0], [12, 4], [7, 8], [15, 12]].forEach(([i, j]) => dot(x, c[0], ox + i, j, 1, 3));
    },
    log(x, c, r, ox) {
        for (let i = 0; i < 16; i++) {
            const s = c[Math.floor(r() * c.length)];
            for (let j = 0; j < 16; j++) dot(x, r() < 0.18 ? c[Math.floor(r() * c.length)] : s, ox + i, j);
        }
    },
    leaves(x, c, r, ox) {
        speckle(x, c, r, ox);
        for (let n = 0; n < 34; n++) dot(x, c[0], ox + Math.floor(r() * 16), Math.floor(r() * 16));
    },
    checker(x, c, r, ox) {
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) dot(x, c[(i + j) % 2], ox + i * 8, j * 8, 8, 8);
    },
    carpet(x, c, r, ox) {
        for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) dot(x, c[(i + (j >> 1)) % 4 === 0 ? 0 : 1 + Math.floor(r() * (c.length - 1))], ox + i, j);
    },
    fluid(x, c, r, ox) {
        for (let j = 0; j < 16; j++) {
            let i = 0;
            while (i < 16) {
                const w = 2 + Math.floor(r() * 5);
                dot(x, c[Math.floor(r() * c.length)], ox + i, j, Math.min(w, 16 - i), 1);
                i += w;
            }
        }
    },
};

/** One strip of 16 by 16 tiles: `tiles` is a list of [how, colors, ...more]. */
export function paintTiles(tiles, seed = 7) {
    const c = makeCanvas(16 * tiles.length, 16);
    const x = c.getContext("2d");
    tiles.forEach(([how, colors, ...more], n) => PAINT[how](x, colors, random(seed + n * 101), n * 16, more));
    return c;
}

export const DIRT = ["#4f3a29", "#5f4632", "#6d5139", "#7d5f45", "#5a412d"];
export const STONE = ["#5e6063", "#6c6e71", "#77797c", "#828487", "#6f7174"];
const WALLS = {
    dirt: ["speckle", DIRT],
    stone: ["speckle", STONE],
    deep: ["bricks", ["#1c1d22", "#2b2c33", "#33353d", "#3a3c45", "#2f3038"]],
    planks: ["planks", ["#4a3420", "#7a5a38", "#86643f", "#8f6c46", "#80603c"]],
    grass: ["speckle", ["#4d8038", "#5a9141", "#67a04b", "#548a3d"]],
    sand: ["speckle", ["#c9b27a", "#d6c08a", "#dfcb97", "#d1ba82"]],
    nether: ["speckle", ["#4a1c1e", "#5c2526", "#6b2e2d", "#542122", "#7a3a36"]],
    end: ["speckle", ["#c6c58f", "#d5d5a2", "#dfdfb0", "#cccb97"]],
    obsidian: ["speckle", ["#0f0b18", "#171124", "#211833", "#130e1e"]],
    gold: ["bricks", ["#8a5f14", "#d9a52e", "#e8b93f", "#f2cb57", "#cf9a26"]],
    snow: ["speckle", ["#d3e0e8", "#e2ecf2", "#eef5f9", "#dbe7ee"]],
};

let walls;
/** CSS variables holding each wall texture, ready for `background-image: var(--t-stone)`. */
export function wallVars() {
    return (walls ||= Object.fromEntries(Object.entries(WALLS).map(([k, t]) => [`--t-${k}`, `url(${paintTiles([t], 11).toDataURL()})`])));
}
