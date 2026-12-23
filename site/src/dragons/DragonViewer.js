// Shows a Sofy Dragons model. The JSON holds one tree of boxes in Minecraft's
// model format (y down, 1/16 block units) plus every part's position and
// rotation for each pose; flying blends through the six flight poses.
import {
    AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, DirectionalLight, DoubleSide, Euler, Group,
    LinearSRGBColorSpace, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, PerspectiveCamera, Quaternion, Scene, TextureLoader,
    Vector3, WebGLRenderer,
} from "three";
import { asset } from "../base.js";
import { makeCanvas } from "../room/screens.js";

const D = Math.PI / 180;
const FLAP = ["flight1", "flight2", "flight3", "flight4", "flight5", "flight6"];
const STILL = { stand: "ground", sit: "sitting", roar: "roar2" };

function boxGeometry([, u, v, mirror, w, h, d, ox, oy, oz], [tw, th]) {
    let x0 = ox;
    let x1 = ox + w;
    if (mirror) [x0, x1] = [x1, x0];
    const y1 = oy + h;
    const z1 = oz + d;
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
    constructor(canvas, { reduced }) {
        this.canvas = canvas;
        this.reduced = reduced;
        this.models = new Map();
        this.textures = new Map();
        this.pose = "fly";
        this.yaw = this.yawTo = 0.75;
        this.pitch = this.pitchTo = 0.16;
        this.t = 0;
        this.swap = 1;
        const r = (this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true }));
        r.outputColorSpace = LinearSRGBColorSpace;
        this.scene = new Scene();
        this.camera = new PerspectiveCamera(30, 1, 1, 2000);
        this.scene.add(new AmbientLight(0xffffff, 1.7));
        const sun = new DirectionalLight(0xffffff, 2.3);
        sun.position.set(120, 260, 160);
        this.scene.add(sun);
        const rim = new DirectionalLight(0xffffff, 1.6);
        rim.position.set(-160, 90, -140);
        this.scene.add(rim);
        const c = makeCanvas(64, 64);
        const x = c.getContext("2d");
        for (let i = 0; i < 64; i++)
            for (let j = 0; j < 64; j++) {
                const k = 1 - Math.hypot(i - 31.5, j - 31.5) / 31;
                if (k * 1.3 > ((((i & 1) * 2) ^ ((j & 1) * 3)) + 0.5) / 4) x.fillRect(i, j, 1, 1);
            }
        const shade = new CanvasTexture(c);
        shade.magFilter = NearestFilter;
        this.shadow = new Mesh(new CircleGeometry(60, 40), new MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.6, depthWrite: false }));
        this.shadow.rotation.x = -Math.PI / 2;
        this.scene.add(this.shadow);
        this.holder = new Group();
        this.scene.add(this.holder);

        this.on = [
            ["pointerdown", (e) => { this.drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); }],
            ["pointermove", (e) => {
                if (!this.drag) return;
                this.yawTo += (e.clientX - this.drag[0]) * 0.009;
                this.pitchTo = Math.max(-0.5, Math.min(1.1, this.pitchTo + (e.clientY - this.drag[1]) * 0.006));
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
        this.camera.updateProjectionMatrix();
    }

    async model(kind) {
        if (!this.models.has(kind))
            this.models.set(kind, fetch(asset(`/sofy-dragons/${kind}.json`)).then((r) => r.json()).then((j) => {
                const root = new Group();
                const material = new MeshLambertMaterial({ alphaTest: 0.1, side: DoubleSide });
                const parts = [];
                j.boxes.forEach((b) => {
                    const g = new Group();
                    g.add(new Mesh(boxGeometry(b, j.tex), material));
                    (b[0] < 0 ? root : parts[b[0]]).add(g);
                    parts.push(g);
                });
                const poses = Object.fromEntries(Object.entries(j.poses).map(([k, v]) => [k, parsePose(v)]));
                return { root, material, parts, poses };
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
    async show(kind, color) {
        const want = (this.want = kind + color);
        const [m, t] = await Promise.all([this.model(kind), this.texture(kind)]);
        if (this.want !== want || this.gone) return;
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
        if (!this.touched && !this.reduced) this.yawTo = 0.75 + Math.sin(t * 0.25) * 0.35;
        const d = 1 - Math.exp(-6 * dt);
        this.yaw += (this.yawTo - this.yaw) * d;
        this.pitch += (this.pitchTo - this.pitch) * d;
        this.swap = Math.min(1, this.swap + dt * 1.8);
        const e = 1 - (1 - this.swap) ** 3;
        // Minecraft models are y-down and face -z
        root.scale.set(-1, -1, 1);
        root.position.set(0, 24 + (fly ? 16 + Math.sin(t * 2.4) * 2 : 0) + (1 - e) * 60, (1 - e) * -90);
        this.holder.rotation.y = this.yaw + Math.PI;
        const s = this.shadow;
        s.material.opacity = (fly ? 0.3 : 0.65) * e;
        const far = 158 * Math.max(1, 1.25 / this.camera.aspect);
        const cy = fly ? 22 : 13;
        this.camera.position.set(0, cy + Math.sin(this.pitch) * far, Math.cos(this.pitch) * far);
        this.camera.lookAt(0, cy, 0);
        this.renderer.render(this.scene, this.camera);
    }
}
