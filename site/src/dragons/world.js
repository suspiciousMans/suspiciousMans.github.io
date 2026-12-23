// A small block world for a dragon to stand in: hills made of cubes, trees,
// square clouds and a square sun, in the colors of wherever that dragon lives.
import {
    BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Fog, Group, InstancedMesh, LinearSRGBColorSpace, Matrix4, Mesh, MeshBasicMaterial,
    NearestFilter, BoxGeometry, PlaneGeometry, Points, PointsMaterial,
} from "three";
import { DIRT, STONE, paintTiles, random } from "./textures.js";

const B = 6; // one block, in model units: small, because these dragons are huge
const N = 116;
const H = N / 2;

const OAK = [["log", ["#4b3621", "#5c4329", "#6a4e31"]], ["leaves", ["#22451a", "#31612a", "#3c7432", "#47833b"]]];
const G = { top: ["speckle", ["#4d8038", "#5a9141", "#67a04b", "#548a3d"]], dirt: DIRT };
const lip = (t, d) => ["lip", d, t[1]];
const WATER = ["fluid", ["#2b5fb8", "#3069c4", "#3a76d0", "#2857ab"]];
const LAVA = ["fluid", ["#d4520e", "#ee7a1a", "#ffa52e", "#e0620f"]];
const same = (t) => [t, t, t];
const land = (top, dirt) => [top, lip(top, dirt), ["speckle", dirt]];
const speck = (...c) => ["speckle", c];

// sky, fog distance, ground tiles (top, side, below), wood and leaves, what grows, pools
const PLACES = {
    plains: { sky: "#8fbdf5", ground: land(G.top, DIRT), wood: OAK, grow: "oak", pool: WATER, clouds: 1, sun: "#fff6c8" },
    dusk: { sky: "#c77f8c", ground: land(speck("#4b6a3c", "#557544", "#5f804b", "#4a663a"), DIRT), wood: OAK, grow: "oak", pool: WATER, clouds: 1, sun: "#ffc46a", dim: 0.84 },
    night: { sky: "#0d1430", ground: land(speck("#2c4a34", "#33543b", "#3b5e42", "#294530"), ["#33291f", "#3b3025", "#44382b"]), wood: OAK, grow: "oak", stars: 1, sun: "#e8eefc", dim: 0.62 },
    dark: { sky: "#1c2620", ground: land(speck("#2f4a24", "#38562b", "#416232", "#2a4320"), DIRT), wood: [["log", ["#2e2115", "#3a2a1b", "#443322"]], ["leaves", ["#142a10", "#1d3a17", "#264a1e"]]], grow: "oak", many: 1, dim: 0.72 },
    cherry: { sky: "#a9c8f4", ground: land(G.top, DIRT), wood: [["log", ["#3a2226", "#4a2d31", "#57373b"]], ["leaves", ["#d583a6", "#e79dbb", "#f3b6cc", "#f9cbdb"]]], grow: "oak", many: 1, clouds: 1, sun: "#fff6c8" },
    swamp: { sky: "#7f9a86", ground: land(speck("#46582c", "#516435", "#5c703d", "#414f28"), DIRT), wood: [["log", ["#3b3222", "#4a3f2c"]], ["leaves", ["#2c3d17", "#3a4e20", "#475c29"]]], grow: "oak", pool: ["fluid", ["#3b4a2c", "#445534", "#4d603b"]], wet: 1, dim: 0.85 },
    beach: { sky: "#8ec4ea", ground: same(speck("#cdb780", "#d8c48f", "#e1cf9d", "#d3bd88")), wood: OAK, pool: WATER, wet: 2, clouds: 1, sun: "#fff6c8" },
    abyss: { sky: "#0c2236", ground: same(speck("#3b4a55", "#445560", "#4d5f6b", "#364550")), wood: [["log", ["#1f5a4c", "#28705e", "#308470"]], ["leaves", ["#c2554a", "#d56d5e", "#e58473"]]], grow: "pillar", dim: 0.7 },
    desert: { sky: "#b9d3ea", ground: same(speck("#cfb878", "#dbc588", "#e5d197", "#d5be7f")), wood: [["log", ["#2f6a2c", "#3b7d36", "#478d40"]], ["log", ["#2f6a2c", "#3b7d36"]]], grow: "cactus", clouds: 0, sun: "#fff3b0" },
    waste: { sky: "#a98a68", ground: same(speck("#7d5c3e", "#8b6847", "#997552", "#735338")), wood: [["log", ["#54402d", "#614b36"]], ["leaves", ["#54402d", "#614b36"]]], grow: "dead", sun: "#ffdf9a", dim: 0.9 },
    snow: { sky: "#b8d2ea", ground: land(speck("#d8e6ef", "#e6f0f6", "#f2f8fb", "#dfebf2"), DIRT), wood: [["log", ["#36261a", "#432f20"]], ["leaves", ["#1f3f33", "#2a5141", "#cfdfe8", "#345f4d"]]], grow: "spruce", pool: ["fluid", ["#8fb8ea", "#9dc3f0", "#abcef4"]], clouds: 1, sun: "#ffffff" },
    peaks: { sky: "#9dbbdc", ground: [speck(...STONE), speck(...STONE), speck(...STONE)], wood: OAK, grow: "", high: 1, clouds: 1, sun: "#fff6c8" },
    cave: { sky: "#17181c", ground: same(speck("#4b4d52", "#55575c", "#5f6166", "#484a4e")), wood: [["log", ["#6b5444", "#7b6250", "#8a6f5b"]], ["log", ["#6b5444", "#8a6f5b"]]], grow: "spike", dim: 0.8 },
    aether: { sky: "#b7dcf5", ground: land(speck("#8fd0b4", "#9fdcc1", "#aee5cd", "#94d4b8"), ["#a9b0bc", "#b8bfca", "#c6ccd6"]), wood: [["log", ["#8a7a5c", "#9a8968"]], ["leaves", ["#5a9fd0", "#74b4e0", "#e3c868", "#8cc6ec"]]], grow: "oak", island: 1, clouds: 2, sun: "#fff6c8" },
    end: { sky: "#0b0713", ground: same(speck("#c3c28c", "#d2d29f", "#dcdcad", "#c9c894")), wood: [["log", ["#120d1d", "#1b1429", "#261c3a"]], ["log", ["#1b1429", "#261c3a"]]], grow: "tower", island: 1, stars: 1, dim: 0.86 },
    deep: { sky: "#050b10", ground: same(speck("#0b1d24", "#102830", "#16343d", "#0d222a", "#1f8f94")), wood: [["log", ["#24272e", "#2e323a"]], ["leaves", ["#11444a", "#1a6a70", "#2ab0b2"]]], grow: "pillar", dim: 1 },
    nether: { sky: "#3a0f0c", ground: same(speck("#5a2222", "#6b2b2a", "#7a3432", "#4e1d1e")), wood: [["log", ["#24201f", "#302b2a", "#3b3534"]], ["log", ["#e08a2a", "#ffb84a", "#f0a03a"]]], grow: "pillar", pool: LAVA, wet: 1, dim: 0.9 },
    crimson: { sky: "#3d0a10", ground: land(speck("#7d1420", "#92202a", "#a52b35", "#6e101b"), ["#5a2222", "#6b2b2a", "#7a3432"]), wood: [["log", ["#5a1f30", "#6d283b"]], ["leaves", ["#7a0f14", "#94181c", "#ffb84a", "#a82226"]]], grow: "oak", many: 1, pool: LAVA, dim: 0.88 },
    soul: { sky: "#0f2a33", ground: same(speck("#40342a", "#4b3d31", "#564739", "#382d24")), wood: [["log", ["#cfc7ad", "#ddd6bd", "#e8e2cc"]], ["log", ["#4ae0ff", "#9af0ff"]]], grow: "pillar", dim: 0.8 },
    office: { sky: "#b7a964", ground: [["carpet", ["#8f8148", "#a29453", "#ab9d5b", "#998b4e"]], ["bricks", ["#a89a58", "#c9bb74", "#d1c47e"]], ["speckle", ["#8f8148", "#a29453"]]], wood: [["bricks", ["#b3a661", "#cfc27c", "#d8cc88"]], ["carpet", ["#f4f0d4", "#fffdf0"]]], grow: "wall", dim: 0.95 },
    null: { sky: "#000000", ground: same(["checker", ["#1d1420", "#120c15"]]), wood: [["checker", ["#080008", "#f000f0"]], ["checker", ["#f000f0", "#080008"]]], grow: "tower", island: 1, dim: 0.9 },
};

const LIVES = {
    void: "end", venom: "swamp", tide: "beach", crystal: "cave", sand: "desert", magma: "nether", verdant: "plains", shadow: "dark", bone: "soul", plague: "swamp",
    echo: "deep", storm: "plains", solar: "aether", aurora: "snow", gale: "aether", chorus: "end", seraph: "aether", leviathan: "abyss", gloom: "deep", liminal: "office",
    hoard: "office", abyssal: "deep", infernal: "nether", soul: "soul", fungal: "crimson", petal: "cherry", tundra: "snow", creaking: "dark", lunar: "night", dripstone: "cave",
    arcane: "cave", angler: "abyss", wither: "nether", shulker: "end", mist: "swamp", primal: "plains", nightmare: "dark", hex: "swamp", mirage: "desert", twilight: "dusk",
    eclipse: "waste", frostfire: "snow", quake: "peaks", steam: "peaks", silence: "deep", chrono: "cave", brine: "abyss", sunken: "abyss", blood: "crimson", ash: "nether",
    wrath: "nether", plasma: "nether", astral: "end", nova: "end", gravity: "end", entropy: "end", dream: "aether", horizon: "aether", dread: "deep", rift: "office",
    paradox: "office", rust: "waste", ruin: "waste", drought: "waste", genesis: "aether", oblivion: "end", worldroot: "plains", collapse: "end", rebirth: "nether",
    sovereign: "peaks", spectrum: "plains", fate: "crimson", celestial: "night", null: "null",
};
export const placeOf = (kind) => LIVES[kind] || "plains";

// Smooth value noise
function noise(seed) {
    const r = random(seed);
    const v = Float32Array.from({ length: 4096 }, r);
    const at = (x, y) => v[((x & 63) + (y & 63) * 64)];
    const s = (t) => t * t * (3 - 2 * t);
    return (x, y) => {
        const i = Math.floor(x);
        const j = Math.floor(y);
        const u = s(x - i);
        const w = s(y - j);
        return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w;
    };
}

function heights(p, seed) {
    const n = noise(seed);
    const h = new Int16Array(N * N);
    for (let z = 0; z < N; z++)
        for (let x = 0; x < N; x++) {
            const d = Math.hypot(x - H + 0.5, z - H + 0.5);
            const rise = Math.min(1, Math.max(0, (d - 17) / 26));
            const v = n(x / 13, z / 13) * 0.7 + n(x / 5 + 20, z / 5) * 0.3;
            let y = Math.round((v - 0.36) * (p.high ? 34 : 17) * rise * (0.5 + rise * 0.5));
            if (p.wet === 2) y = Math.round((v - 0.62) * 9 * rise);
            else if (p.pool && p.wet) y = Math.round((v - 0.47) * 13 * rise);
            else if (y < 0 && !p.pool) y = 0;
            if (p.island) {
                const edge = 27 + n(x / 9 + 7, z / 9 + 3) * 14;
                if (d > edge) y = n(x / 11 + 40, z / 11 + 9) > 0.68 ? Math.round(-6 + n(x / 7, z / 7) * 12) : -999;
                else y = Math.min(y, Math.round((edge - d) / 2));
            }
            h[z * N + x] = y;
        }
    return h;
}

const SHADE = { top: 1, z: 0.8, x: 0.62, bottom: 0.5 };

/** Everything around the dragon, as one Group with `sky`, `fog` and `tick(t)`. */
export function buildWorld(name) {
    const p = PLACES[name];
    const seed = [...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
    const r = random(seed);
    const h = heights(p, seed);
    const at = (x, z) => (x < 0 || z < 0 || x >= N || z >= N ? -999 : h[z * N + x]);
    const tiles = [...p.ground, ...(p.wood || []), p.pool || WATER];
    const T = tiles.length;
    const dim = p.dim || 1;
    const pos = [];
    const uv = [];
    const col = [];
    const idx = [];
    // q: four corners going round, starting where the texture's top left is
    const quad = (q, tile, shade, ao, v1 = 1) => {
        const n = pos.length / 3;
        q.forEach(([x, y, z], i) => {
            pos.push((x - H) * B, y * B, (z - H) * B);
            const s = shade * dim * (ao ? ao[i] : 1);
            col.push(s, s, s);
        });
        const e = 0.02;
        const a = (tile + e / 16) / T;
        const b = (tile + 1 - e / 16) / T;
        uv.push(a, 1, b, 1, b, 1 - v1, a, 1 - v1);
        idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
    };
    const SIDES = [[0, -1, "z"], [0, 1, "z"], [-1, 0, "x"], [1, 0, "x"]];
    const side = (x, y, z, [dx, dz, k], tile) => {
        const X = dx > 0 ? x + 1 : x;
        const Z = dz > 0 ? z + 1 : z;
        const [a, b] = dz ? [[x, Z], [x + 1, Z]] : [[X, z], [X, z + 1]];
        quad([[a[0], y + 1, a[1]], [b[0], y + 1, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]], tile, SHADE[k]);
    };

    // y is a block's bottom edge; the clearing's surface is at 0, so its top blocks start at -1
    for (let z = 0; z < N; z++)
        for (let x = 0; x < N; x++) {
            const y = at(x, z);
            if (y === -999) continue;
            const up = (a, b) => (at(x + a, z + b) > y ? 1 : 0);
            const ao = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => 1 - 0.16 * (up(a, 0) + up(0, b) + up(a, b)));
            quad([[x, y, z], [x + 1, y, z], [x + 1, y, z + 1], [x, y, z + 1]], 0, 1, ao);
            for (const s of SIDES) {
                const o = Math.max(at(x + s[0], z + s[1]), p.island ? y - 7 - ((x * 7 + z * 13) % 5) : y - 14);
                for (let k = y; k > o; k--) side(x, k - 1, z, s, k === y ? 1 : 2);
            }
            if (p.pool && y < 0) quad([[x, -0.12, z], [x + 1, -0.12, z], [x + 1, -0.12, z + 1], [x, -0.12, z + 1]], T - 1, 1);
        }

    // Trees and the like: a sparse set of blocks, with hidden faces left out
    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const put = (x, y, z, t) => { if (!blocks.has(key(x, y, z)) || t === 3) blocks.set(key(x, y, z), [x, y, z, t]); };
    const GROW = {
        oak(x, y, z) {
            const t = 5 + Math.floor(r() * 3);
            for (let j = t - 3; j <= t + 1; j++) {
                const w = j > t - 1 ? 1 : 2;
                for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (Math.abs(a) + Math.abs(b) < w * 2 || r() < 0.4) put(x + a, y + j, z + b, 4);
            }
            for (let j = 0; j < t; j++) put(x, y + j, z, 3);
        },
        spruce(x, y, z) {
            const t = 8 + Math.floor(r() * 4);
            for (let j = 2; j <= t; j++) {
                const w = j === t ? 0 : 1 + ((t - j) % 3 === 0 ? 0 : Math.min(2, Math.floor((t - j) / 3) + ((t - j) % 3 === 2 ? 1 : 0)));
                for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (Math.abs(a) + Math.abs(b) <= w * 1.5) put(x + a, y + j, z + b, 4);
            }
            for (let j = 0; j < t; j++) put(x, y + j, z, 3);
        },
        cactus(x, y, z) {
            const t = 3 + Math.floor(r() * 3);
            for (let j = 0; j < t; j++) put(x, y + j, z, 3);
            if (r() < 0.5) { put(x + 1, y + t - 2, z, 3); put(x + 1, y + t - 1, z, 3); }
        },
        dead(x, y, z) {
            const t = 3 + Math.floor(r() * 4);
            for (let j = 0; j < t; j++) put(x, y + j, z, 3);
            put(x + 1, y + t - 1, z, 3); put(x - 1, y + t - 2, z, 3); put(x - 2, y + t - 1, z, 3);
        },
        spike(x, y, z) {
            const t = 4 + Math.floor(r() * 9);
            for (let j = 0; j < t; j++) {
                const w = j < t * 0.35 ? 1 : 0;
                for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (Math.abs(a) + Math.abs(b) <= 1) put(x + a, y + j, z + b, 3);
            }
        },
        pillar(x, y, z) {
            const t = 4 + Math.floor(r() * 10);
            for (let j = 0; j < t; j++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (j < t - 2 || r() < 0.5) put(x + a, y + j, z + b, j > t - 3 && r() < 0.6 ? 4 : 3);
        },
        tower(x, y, z) {
            const t = 12 + Math.floor(r() * 16);
            for (let j = 0; j < t; j++) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.abs(a) + Math.abs(b) < 4 && (Math.abs(a) === 2 || Math.abs(b) === 2 || Math.abs(a) + Math.abs(b) === 2 || j === t - 1)) put(x + a, y + j, z + b, 3);
        },
        wall(x, y, z) {
            const along = r() < 0.5;
            const len = 5 + Math.floor(r() * 9);
            for (let i = 0; i < len; i++) for (let j = 0; j < 9; j++) put(x + (along ? i : 0), y + j, z + (along ? 0 : i), j === 8 ? 4 : 3);
        },
    };
    const grow = GROW[p.grow];
    const rare = { tower: 0.0016, wall: 0.006, pillar: 0.006, spike: 0.012, cactus: 0.009, dead: 0.004 }[p.grow] ?? (p.many ? 0.02 : 0.009);
    if (grow)
        for (let z = 4; z < N - 4; z++)
            for (let x = 4; x < N - 4; x++) {
                const y = at(x, z);
                const d = Math.hypot(x - H, z - H);
                if (y >= 0 && d > 32 && r() < rare) grow(x, y, z);
            }
    const FACES = [[0, 1, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0], [0, -1, 0]];
    for (const [x, y, z, t] of blocks.values())
        for (const [dx, dy, dz] of FACES) {
            if (blocks.has(key(x + dx, y + dy, z + dz)) || (dy < 0 && y <= at(x, z))) continue;
            if (dy) {
                const Y = dy > 0 ? y + 1 : y;
                quad([[x, Y, z], [x + 1, Y, z], [x + 1, Y, z + 1], [x, Y, z + 1]], t, dy > 0 ? SHADE.top : SHADE.bottom);
            } else side(x, y, z, [dx, dz, dz ? "z" : "x"], t);
        }

    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    const map = new CanvasTexture(paintTiles(tiles, seed));
    map.magFilter = map.minFilter = NearestFilter;
    map.generateMipmaps = false;
    map.colorSpace = LinearSRGBColorSpace;
    const group = new Group();
    const own = [g, map];
    const add = (geometry, material, count) => {
        own.push(geometry, material);
        const m = count ? new InstancedMesh(geometry, material, count) : new Mesh(geometry, material);
        group.add(m);
        return m;
    };
    add(g, new MeshBasicMaterial({ map, vertexColors: true, side: DoubleSide }));

    const hex = (c) => new Color().setStyle(c, LinearSRGBColorSpace);
    let clouds;
    if (p.clouds) {
        const spots = [];
        const n = noise(seed + 5);
        for (let i = -22; i < 22; i++) for (let j = -22; j < 22; j++) if (n(i / 3 + 30, j / 4 + 30) > 0.63) spots.push([i * 26, j * 26]);
        clouds = add(new BoxGeometry(26, 7, 26), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, fog: false, depthWrite: false }), spots.length);
        spots.forEach(([x, z], i) => clouds.setMatrixAt(i, new Matrix4().setPosition(x, p.clouds === 2 ? -120 : 132, z)));
    }
    if (p.sun) {
        const sun = add(new PlaneGeometry(56, 56), new MeshBasicMaterial({ color: hex(p.sun), fog: false }));
        sun.position.set(-230, 200, -470);
        sun.lookAt(0, 0, 0);
    }
    if (p.stars) {
        const s = new Float32Array(420 * 3);
        for (let i = 0; i < 420; i++) {
            const a = r() * Math.PI * 2;
            const y = r();
            const w = Math.sqrt(1 - y * y);
            s.set([Math.cos(a) * w * 700, y * 700 - 60, Math.sin(a) * w * 700], i * 3);
        }
        const sg = new BufferGeometry();
        sg.setAttribute("position", new BufferAttribute(s, 3));
        const sm = new PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, fog: false });
        own.push(sg, sm);
        group.add(new Points(sg, sm));
    }
    return {
        group,
        dim,
        sky: hex(p.sky),
        fog: new Fog(hex(p.sky), 190, 400),
        tick(t) { if (clouds) clouds.position.x = ((t * 3) % 208) - 104; },
        dispose() { own.forEach((o) => o.dispose()); },
    };
}
