// Shows a Sofy Dragons model. The JSON holds one tree of boxes in Minecraft's
// model format (y down, 1/16 block units) plus every part's position and
// rotation for each pose; flying blends through the six flight poses. Each
// dragon stands in a small block world that matches where it lives.
import {
    AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, Euler, Group,
    LinearSRGBColorSpace, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, PerspectiveCamera, Points, PointsMaterial, Quaternion, Scene,
    TextureLoader, Vector3, WebGLRenderer,
} from "three";
import { asset } from "../base.js";
import { makeCanvas } from "../room/screens.js";
import { buildWorld, placeOf } from "./world.js";

const D = Math.PI / 180;
const FLAP = ["flight1", "flight2", "flight3", "flight4", "flight5", "flight6"];
const STILL = { stand: "ground", sit: "sitting", roar: "roar2", breathe: "attack_stream_breath" };
const PUFFS = 150;

function boxGeometry([, u, v, mirror, w, h, d, ox, oy, oz], [tw, th], n) {
    // Fins and frills are flat, so both faces would sit in the same place and
    // flicker. Puff them out by a hair, a little differently each.
    const puff = Math.min(w, h, d) < 0.01 ? 0.06 + 0.015 * (n % 4) : 0;
    let x0 = ox - puff;
    let x1 = ox + w + puff;
    if (mirror) [x0, x1] = [x1, x0];
    const y1 = oy + h + puff;
    const z1 = oz + d + puff;
    oy -= puff;
    oz -= puff;
    const P = [[x0, oy, oz], [x1, oy, oz], [x1, y1, oz], [x0, y1, oz], [x0, oy, z1], [x1, oy, z1], [x1, y1, z1], [x0, y1, z1]];
    const u1 = u + d;
    const u2 = u1 + w;
    const v1 = v + d;
    const v2 = v1 + h;
    const faces = [
        [[5, 4, 0, 1], u1, v, u2, v1], [[2, 3, 7, 6], u2, v1, u2 + w, v], [[0, 4, 7, 3], u, v1, u1, v2],
        [[1, 0, 3, 2], u1, v1, u2, v2], [[5, 1, 2, 6], u2, v1, u2 + d, v2], [[4, 5, 6, 7], u2 + d, v1, u2 + d + w, v2],
    ];
    const pos = [];
    const uv = [];
    const idx = [];
    for (const [q, a, b, c, e] of faces) {
        const n = pos.length / 3;
        q.forEach((i) => pos.push(...P[i]));
        for (const [s, t] of [[c, b], [a, b], [a, e], [c, e]]) uv.push(s / tw, 1 - t / th);
        idx.push(...(mirror ? [n, n + 2, n + 1, n, n + 3, n + 2] : [n, n + 1, n + 2, n, n + 2, n + 3]));
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
}

function parsePose(rows) {
    return rows.map(([x, y, z, rx, ry, rz]) => ({
        p: new Vector3(x, y, z),
        q: new Quaternion().setFromEuler(new Euler(rx * D, ry * D, rz * D, "ZYX")),
    }));
}

export class DragonViewer {
    constructor(canvas, { reduced, title = false }) {
        this.canvas = canvas;
        this.reduced = reduced;
        this.title = title; // the title screen: a slow turn around a flying dragon
        this.models = new Map();
        this.textures = new Map();
        this.pose = "fly";
        this.yaw = this.yawTo = 0.75;
        this.pitch = this.pitchTo = title ? 0.1 : 0.14;
        this.t = 0;
        this.swap = 1;
        const r = (this.renderer = new WebGLRenderer({ canvas, antialias: true }));
        r.outputColorSpace = LinearSRGBColorSpace;
        this.scene = new Scene();
        this.camera = new PerspectiveCamera(title ? 44 : 34, 1, 1, 2000);
        this.ambient = new AmbientLight(0xffffff, 1.9);
        this.scene.add(this.ambient);
        const sun = (this.sun = new DirectionalLight(0xffffff, 1.9));
        sun.position.set(120, 260, 160);
        this.scene.add(sun);
        const rim = new DirectionalLight(0xffffff, 0.7);
        rim.position.set(-160, 90, -140);
        this.scene.add(rim);
        const c = makeCanvas(64, 64);
        const x = c.getContext("2d");
        const soft = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        soft.addColorStop(0, "rgba(0,0,0,1)");
        soft.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = soft;
        x.fillRect(0, 0, 64, 64);
        const shade = new CanvasTexture(c);
        this.shadow = new Mesh(new CircleGeometry(60, 40), new MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.6, depthWrite: false }));
        this.shadow.rotation.x = -Math.PI / 2;
        this.shadow.position.y = 0.25;
        this.scene.add(this.shadow);
        this.holder = new Group();
        this.scene.add(this.holder);

        // breath: square puffs in the dragon's own color
        const pg = new BufferGeometry();
        pg.setAttribute("position", new BufferAttribute(new Float32Array(PUFFS * 3).fill(-9999), 3));
        pg.setAttribute("color", new BufferAttribute(new Float32Array(PUFFS * 3), 3));
        this.puffs = Array.from({ length: PUFFS }, () => ({ life: 0, p: new Vector3(), v: new Vector3() }));
        this.breath = new Points(pg, new PointsMaterial({ size: 4.4, vertexColors: true, fog: false }));
        this.breath.frustumCulled = false;
        this.scene.add(this.breath);
        this.glow = new Color(0xffffff);

        this.on = title ? [] : [
            ["pointerdown", (e) => { this.drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); }],
            ["pointermove", (e) => {
                if (!this.drag) return;
                this.yawTo += (e.clientX - this.drag[0]) * 0.009;
                this.pitchTo = Math.max(-0.02, Math.min(1.1, this.pitchTo + (e.clientY - this.drag[1]) * 0.006));
                this.drag = [e.clientX, e.clientY];
                this.touched = true;
            }],
            ["pointerup", () => (this.drag = null)],
            ["pointercancel", () => (this.drag = null)],
        ];
        this.on.forEach(([k, f]) => canvas.addEventListener(k, f));
        this.ro = new ResizeObserver(() => this.resize());
        this.ro.observe(canvas);
        this.io = new IntersectionObserver(([e]) => (this.visible = e.isIntersecting));
        this.io.observe(canvas);
        this.resize();
        this.loop = this.loop.bind(this);
        this.raf = requestAnimationFrame(this.loop);
    }

    resize() {
        const w = this.canvas.clientWidth;
        const h = this.canvas.clientHeight;
        if (!w || !h) return;
        this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        // the title screen's menu is on the left, or at the bottom on a phone
        if (this.title) this.camera.setViewOffset(w, h, w > 800 ? -w * 0.17 : 0, w > 800 ? -h * 0.08 : h * 0.17, w, h);
        this.camera.updateProjectionMatrix();
    }

    async model(kind) {
        if (!this.models.has(kind))
            this.models.set(kind, fetch(asset(`/sofy-dragons/${kind}.json`)).then((r) => r.json()).then((j) => {
                const root = new Group();
                const material = new MeshLambertMaterial({ alphaTest: 0.1, side: DoubleSide });
                const parts = [];
                j.boxes.forEach((b, n) => {
                    const g = new Group();
                    g.add(new Mesh(boxGeometry(b, j.tex, n), material));
                    (b[0] < 0 ? root : parts[b[0]]).add(g);
                    parts.push(g);
                });
                const poses = Object.fromEntries(Object.entries(j.poses).map(([k, v]) => [k, parsePose(v)]));
                return { root, material, parts, poses, head: parts[j.head] };
            }));
        return this.models.get(kind);
    }

    texture(id) {
        if (!this.textures.has(id))
            this.textures.set(id, new TextureLoader().loadAsync(asset(`/sofy-dragons/${id}.png`)).then((t) => {
                t.magFilter = t.minFilter = NearestFilter;
                t.generateMipmaps = false;
                t.colorSpace = LinearSRGBColorSpace;
                t.repeat.y = 1 / 4;
                return t;
            }));
        return this.textures.get(id);
    }

    // `color` is 0 to 3: each kind's four skins are stacked in one image.
    // `glow` colors its breath.
    async show(kind, color, glow) {
        const want = (this.want = kind + color);
        const [m, t] = await Promise.all([this.model(kind), this.texture(kind)]);
        if (this.want !== want || this.gone) return;
        this.setPlace(placeOf(kind));
        if (glow) this.glow.setStyle(glow, LinearSRGBColorSpace);
        t.offset.y = 1 - (color + 1) / 4;
        m.material.map = t;
        m.material.needsUpdate = true;
        if (this.current !== m) {
            this.holder.clear();
            this.holder.add(m.root);
            this.current = m;
            this.swap = this.reduced ? 1 : 0;
            this.blend = 1;
        }
        this.dirty = true;
    }

    setPlace(name) {
        if (this.place === name) return;
        this.place = name;
        if (this.world) {
            this.scene.remove(this.world.group);
            this.world.dispose();
        }
        const w = (this.world = buildWorld(name));
        this.scene.add(w.group);
        this.scene.background = w.sky;
        this.scene.fog = w.fog;
        this.ambient.intensity = 1.9 * Math.max(0.95, w.dim);
        this.sun.intensity = 1.9 * Math.max(0.95, w.dim);
    }

    setPose(p) {
        if (p === this.pose) return;
        this.pose = p;
        this.blend = this.reduced ? 1 : 0;
        this.dirty = true;
    }

    dispose() {
        this.gone = true;
        cancelAnimationFrame(this.raf);
        this.ro.disconnect();
        this.io.disconnect();
        this.on.forEach(([k, f]) => this.canvas.removeEventListener(k, f));
        this.world?.dispose();
        this.renderer.dispose();
    }

    loop(now) {
        this.raf = requestAnimationFrame(this.loop);
        const dt = Math.min((now - (this.last || now)) / 1000, 0.05);
        this.last = now;
        if (this.visible === false || !this.current) return;
        this.t += this.reduced ? 0 : dt;
        this.step(dt);
    }

    step(dt) {
        const { parts, poses, root } = this.current;
        const t = this.t;
        const fly = this.pose === "fly";
        const f = (t * 4.6) % 6;
        const a = fly ? poses[FLAP[Math.floor(f)]] : poses[STILL[this.pose]];
        const b = fly ? poses[FLAP[(Math.floor(f) + 1) % 6]] : a;
        const k = f % 1;
        const ease = Math.min(1, (this.blend = Math.min(1, (this.blend ?? 1) + dt * 1.2)));
        const q = (this.q ||= new Quaternion());
        const p = (this.p ||= new Vector3());
        parts.forEach((g, i) => {
            q.copy(a[i].q);
            p.copy(a[i].p);
            if (fly) {
                q.slerp(b[i].q, k);
                p.lerp(b[i].p, k);
            }
            if (ease >= 1) {
                g.quaternion.copy(q);
                g.position.copy(p);
            } else {
                g.quaternion.slerp(q, 1 - Math.exp(-7 * dt));
                g.position.lerp(p, 1 - Math.exp(-7 * dt));
            }
        });
        if (this.title) this.yawTo = 0.9 + t * 0.06;
        else if (!this.touched && !this.reduced) this.yawTo = 0.75 + Math.sin(t * 0.25) * 0.35;
        const d = 1 - Math.exp(-6 * dt);
        this.yaw += (this.yawTo - this.yaw) * d;
        this.pitch += (this.pitchTo - this.pitch) * d;
        this.swap = Math.min(1, this.swap + dt * 1.8);
        const e = 1 - (1 - this.swap) ** 3;
        // Minecraft models are y-down and face -z
        root.scale.set(-1, -1, 1);
        root.position.set(0, 24 + (fly ? 16 + Math.sin(t * 2.4) * 2 : 0) + (1 - e) * 60, (1 - e) * -90);
        this.world?.tick(t);
        this.puff(dt);
        this.shadow.material.opacity = (fly ? 0.35 : 0.6) * e;
        // The camera goes round, so the hills behind turn with the dragon.
        const { camera } = this;
        const wide = camera.aspect;
        const far = this.title ? 150 * Math.min(1.5, Math.max(1, 1.1 / wide)) : 146 * Math.min(1.7, Math.max(1, 1.2 / wide));
        if (this.world) {
            this.world.fog.near = far + 50;
            this.world.fog.far = far + 250;
        }
        const cy = this.title ? 46 : fly ? 26 : 16;
        const a2 = Math.PI - this.yaw;
        camera.position.set(Math.sin(a2) * Math.cos(this.pitch) * far, cy + 4 + Math.sin(this.pitch) * far, Math.cos(a2) * Math.cos(this.pitch) * far);
        camera.lookAt(0, cy, 0);
        this.renderer.render(this.scene, camera);
    }

    puff(dt) {
        const on = this.pose === "breathe" && !this.reduced && this.swap >= 1;
        const pos = this.breath.geometry.attributes.position;
        const col = this.breath.geometry.attributes.color;
        this.due = on ? (this.due || 0) + dt * 110 : 0;
        const { head } = this.current;
        this.puffs.forEach((f, i) => {
            if (f.life <= 0 && this.due >= 1) {
                this.due--;
                head.updateWorldMatrix(true, false);
                f.p.set(0, 1, -7).applyMatrix4(head.matrixWorld);
                f.v.set((Math.random() - 0.5) * 0.34, (Math.random() - 0.5) * 0.3, -1).transformDirection(head.matrixWorld).multiplyScalar(70 + Math.random() * 30);
                f.life = f.full = 0.55 + Math.random() * 0.4;
                const w = Math.random();
                col.setXYZ(i, this.glow.r + (1 - this.glow.r) * w * 0.7, this.glow.g + (1 - this.glow.g) * w * 0.7, this.glow.b + (1 - this.glow.b) * w * 0.7);
                col.needsUpdate = true;
            }
            f.life -= dt;
            if (f.life > 0) {
                f.p.addScaledVector(f.v, dt);
                if (f.p.y < 1) f.p.y = 1;
                pos.setXYZ(i, f.p.x, f.p.y, f.p.z);
            } else pos.setXYZ(i, 0, -9999, 0);
        });
        pos.needsUpdate = true;
    }
}
