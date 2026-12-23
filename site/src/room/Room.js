// The watch room: one low-poly 3D scene behind every main page. The camera
// moves between stations (home, work, lab, about) as the route changes, and
// the whole picture goes through a dither pass in the theme's two colors.
// Screens skip the dither (they write alpha 0) so their text stays sharp.
import {
    AmbientLight, BoxGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry,
    DoubleSide, ExtrudeGeometry, Group, HalfFloatType, IcosahedronGeometry, InstancedMesh, LatheGeometry,
    LinearFilter, LinearSRGBColorSpace, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, OrthographicCamera, PCFShadowMap,
    PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, Scene, ShaderMaterial, Shape, SphereGeometry, SpotLight,
    TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { drawBrief, drawCork, drawEye, drawLab, drawProject, drawStatic, getImage, labHit, LAB_ROWS, makeCanvas } from "./screens.js";

const V = (x, y, z) => new Vector3(x, y, z);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

const POST = `
uniform sampler2D map; uniform vec2 res; uniform float cell; uniform vec3 bg; uniform vec3 ink; uniform float flip; uniform float fade;
varying vec2 vUv;
float bayer2(vec2 a){ a=floor(a); return fract(a.x/2.+a.y*a.y*.75); }
float bayer(vec2 a){ return bayer2(.25*a)*.0625+bayer2(.5*a)*.25+bayer2(a); }
void main(){
  vec4 here = texture2D(map, vUv);
  vec3 col;
  float v = smoothstep(1.25, .35, length((vUv-.5)*vec2(1.15,1.)));
  if (here.a < .5) {
    float s = clamp(here.r, 0., 1.);
    if (flip > .5) s = 1. - s;
    col = mix(bg, ink, s);
  } else {
    vec2 c = floor(vUv*res/cell);
    vec4 px = texture2D(map, (c+.5)*cell/res);
    float s = clamp(pow(clamp(px.r*v, 0., 1.), .72)*1.12 - .05, 0., 1.);
    if (flip > .5) s = 1. - s*.8;
    float d = bayer(c)*.94+.03;
    // two inks: the full one and a third-strength one for the shadows
    vec3 low = mix(bg, ink, .3);
    col = s < .34 ? (s/.34 > d ? low : bg) : ((s-.34)/.66 > d ? ink : low);
  }
  gl_FragColor = vec4(mix(bg, col, fade), 1.);
}`;

const SCREEN = `
uniform sampler2D map; uniform float t; uniform float on; uniform float lines;
varying vec2 vUv;
void main(){
  float s = texture2D(map, vUv).r;
  s *= .86 + .14*sin(vUv.y*lines*6.2832);
  s = s*.94 + .06;
  s *= .97 + .03*sin(t*50. + vUv.y*3.);
  vec2 e = smoothstep(vec2(0.), vec2(.03), vUv)*smoothstep(vec2(0.), vec2(.03), 1.-vUv);
  s *= .35 + .65*e.x*e.y;
  float roll = fract(vUv.y + t*.09);
  s += .05*smoothstep(.96, 1., roll);
  gl_FragColor = vec4(vec3(s*on), 0.);
}`;

const mat = (v, o = {}) => new MeshLambertMaterial({ color: new Color(v, v, v), flatShading: true, ...o });

export class Room {
    constructor(canvas, { projects, lab, onPick, onHover, reduced }) {
        this.projects = projects;
        this.lab = lab;
        this.onPick = onPick;
        this.onHover = onHover;
        this.reduced = reduced;
        this.canvas = canvas;
        this.pointer = new Vector2(0, 0);
        this.smooth = new Vector2(0, 0);
        this.hover = null;
        this.focus = null;
        this.labState = { index: 0, top: 0 };
        this.station = "home";
        this.visible = true;
        this.t = 0;
        this.dirty = true;
        this.hits = [];
        this.screens = [];

        const r = (this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }));
        r.outputColorSpace = LinearSRGBColorSpace;
        r.shadowMap.enabled = true;
        r.shadowMap.type = PCFShadowMap;
        r.shadowMap.autoUpdate = false;
        r.shadowMap.needsUpdate = true;
        this.scene = new Scene();
        this.scene.background = new Color(0, 0, 0);
        this.camera = new PerspectiveCamera(42, 1, 0.05, 30);
        this.target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: NearestFilter });
        this.post = new ShaderMaterial({
            uniforms: {
                map: { value: this.target.texture }, res: { value: new Vector2() }, cell: { value: 3 },
                bg: { value: new Color() }, ink: { value: new Color() }, flip: { value: 0 }, fade: { value: 1 },
            },
            vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }",
            fragmentShader: POST, depthTest: false,
        });
        this.postScene = new Scene();
        const quad = new Mesh(new PlaneGeometry(2, 2), this.post);
        quad.frustumCulled = false;
        this.postScene.add(quad);
        this.postCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
        this.ray = new Raycaster();

        this.build();
        this.setTheme();
        this.camPos = V(0, 0, 0);
        this.camLook = V(0, 0, 0);
        this.resize();
        this.snap();

        this.ro = new ResizeObserver(() => this.resize());
        this.ro.observe(canvas);
        document.fonts?.ready.then(() => this.redraw());
        Promise.all(['800 40px "Big Shoulders Display"', '400 20px "Silkscreen"', '500 20px "Inter"'].map((f) => document.fonts?.load(f))).then(
            () => this.redraw(), () => {});
        this.loop = this.loop.bind(this);
        this.raf = requestAnimationFrame(this.loop);
    }

    dispose() {
        cancelAnimationFrame(this.raf);
        this.ro.disconnect();
        this.scene.traverse((o) => {
            o.geometry?.dispose();
            o.material?.map?.dispose?.();
            o.material?.dispose?.();
        });
        this.target.dispose();
        this.renderer.dispose();
    }

    // ---------- the set ----------

    add(geo, material, pos, parent = this.scene, { cast = true, rot, pick } = {}) {
        const m = new Mesh(geo, material);
        m.position.copy(pos);
        if (rot) m.rotation.set(...rot);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        if (pick) {
            m.userData.pick = pick;
            this.hits.push(m);
        }
        return m;
    }

    screenMesh(w, h, tw, th, pick) {
        // slightly bulging glass
        const g = new PlaneGeometry(w, h, 12, 10);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const x = (p.getX(i) / w) * 2;
            const y = (p.getY(i) / h) * 2;
            p.setZ(i, 0.035 * w * (1 - x * x * 0.5 - y * y * 0.5));
        }
        const canvas = makeCanvas(tw, th);
        const tex = new CanvasTexture(canvas);
        tex.colorSpace = LinearSRGBColorSpace;
        tex.anisotropy = 4;
        const m = new Mesh(g, new ShaderMaterial({
            uniforms: { map: { value: tex }, t: { value: 0 }, on: { value: 1 }, lines: { value: th / 5 } },
            vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
            fragmentShader: SCREEN,
        }));
        m.userData.pick = pick;
        this.hits.push(m);
        const s = { mesh: m, ctx: canvas.getContext("2d"), tex, pick };
        this.screens.push(s);
        return s;
    }

    crt(w, h, tw, th, pick) {
        const g = new Group();
        const body = mat(0.5);
        const dark = mat(0.12);
        const b = 0.055 * Math.sqrt(w);
        const d = 0.14;
        for (const [bw, bh, x, y] of [
            [w + b * 2, b, 0, h / 2 + b / 2], [w + b * 2, b * 1.7, 0, -h / 2 - b * 0.85],
            [b, h, -w / 2 - b / 2, 0], [b, h, w / 2 + b / 2, 0],
        ]) this.add(new BoxGeometry(bw, bh, d), body, V(x, y, 0), g);
        this.add(new BoxGeometry(w, h, 0.02), dark, V(0, 0, -0.05), g);
        // tapered back
        const back = new CylinderGeometry(w * 0.42, w * 0.72, 0.3, 4, 1);
        back.rotateY(Math.PI / 4);
        back.rotateX(-Math.PI / 2);
        back.scale(1, h / w, 1);
        this.add(back, body, V(0, 0, -0.21), g);
        const s = this.screenMesh(w, h, tw, th, pick);
        s.mesh.position.z = 0.03;
        g.add(s.mesh);
        for (let i = 0; i < 3; i++)
            this.add(new CylinderGeometry(b * 0.28, b * 0.28, 0.02, 8), dark, V(w / 2 - i * b * 0.9 - b * 0.3, -h / 2 - b * 0.85, d / 2), g, { rot: [Math.PI / 2, 0, 0] });
        s.group = g;
        this.scene.add(g);
        return s;
    }

    wallTexture() {
        const c = makeCanvas(1024, 512);
        const x = c.getContext("2d");
        x.fillStyle = "#777";
        x.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 260; i++) {
            const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
            const v = Math.random() < 0.6 ? "0,0,0" : "255,255,255";
            g.addColorStop(0, `rgba(${v},.10)`);
            g.addColorStop(1, `rgba(${v},0)`);
            x.save();
            x.translate(Math.random() * 1024, Math.random() * 512);
            x.scale(30 + Math.random() * 120, 20 + Math.random() * 120);
            x.fillStyle = g;
            x.fillRect(-1, -1, 2, 2);
            x.restore();
        }
        x.fillStyle = "rgba(0,0,0,.45)";
        for (let r = 0; r <= 8; r++) {
            x.fillRect(0, r * 64, 1024, 3);
            for (let k = 0; k < 9; k++) x.fillRect(k * 128 + (r % 2 ? 64 : 0), r * 64, 3, 64);
        }
        const t = new CanvasTexture(c);
        t.colorSpace = LinearSRGBColorSpace;
        return t;
    }

    build() {
        const s = this.scene;
        const wall = mat(0.62, { map: this.wallTexture() });
        const metal = mat(0.3);
        const wood = mat(0.42);
        const dark = mat(0.14);
        const pale = mat(0.85);

        // shell
        this.add(new BoxGeometry(5.6, 3.4, 0.1), wall, V(0, 1.7, -1.75));
        this.add(new BoxGeometry(0.1, 3.4, 6), wall, V(-2.55, 1.7, 1.1));
        this.add(new BoxGeometry(5.6, 0.1, 6), mat(0.3), V(0, -0.05, 1.1));
        this.add(new BoxGeometry(5.6, 0.1, 6), dark, V(0, 3.4, 1.1));
        // right wall with a window and blinds
        const rw = 2.55;
        this.add(new BoxGeometry(0.1, 1.15, 6), wall, V(rw, 0.575, 1.1));
        this.add(new BoxGeometry(0.1, 0.7, 6), wall, V(rw, 3.05, 1.1));
        this.add(new BoxGeometry(0.1, 1.6, 1.0), wall, V(rw, 1.92, -1.3));
        this.add(new BoxGeometry(0.1, 1.6, 3.4), wall, V(rw, 1.92, 2.4));
        for (let i = 0; i < 13; i++) this.add(new BoxGeometry(0.1, 0.012, 1.5), pale, V(rw - 0.07, 1.2 + i * 0.118, -0.05), s, { rot: [0, 0, 0.5] });

        // desk
        this.add(new BoxGeometry(3.7, 0.07, 1.25), wood, V(0, 0.72, -0.35));
        this.add(new BoxGeometry(3.5, 0.62, 0.05), dark, V(0, 0.38, -0.8));
        for (const x of [-1.6, 1.6]) this.add(new BoxGeometry(0.45, 0.68, 1.1), metal, V(x, 0.35, -0.35));
        for (const x of [-1.6, 1.6]) for (const y of [0.16, 0.38, 0.6]) this.add(new BoxGeometry(0.36, 0.17, 0.03), wood, V(x, y, 0.2));

        // the monitor wall
        this.add(new BoxGeometry(4.5, 0.05, 0.42), metal, V(0, 1.06, -1.48));
        this.big = this.crt(1.3, 0.98, 1024, 772, { id: "eye", label: "I see you" });
        this.big.group.position.set(0, 1.72, -1.38);
        const slots = [[-1.06, 2.02], [1.06, 2.02], [-1.06, 1.4], [1.06, 1.4], [-1.86, 2.02], [1.86, 2.02], [-1.86, 1.4], [1.86, 1.4]];
        this.monitors = this.projects.slice(0, 8).map((p, i) => {
            const m = this.crt(0.62, 0.46, 512, 380, { id: "project", project: p, label: p.name });
            const [x, y] = slots[i];
            m.group.position.set(x, y, -1.38 + (Math.abs(x) > 1.5 ? 0.13 : 0.02));
            m.group.rotation.y = -x * 0.13;
            m.project = p;
            if (p.icon) getImage("/sofy-dragons/items.png", () => this.redraw());
            return m;
        });
        // any monitor left over is a dead channel
        this.dead = slots.slice(this.monitors.length).map(([x, y]) => {
            const m = this.crt(0.62, 0.46, 128, 95);
            m.group.position.set(x, y, -1.38 + (Math.abs(x) > 1.5 ? 0.13 : 0.02));
            m.group.rotation.y = -x * 0.13;
            return m;
        });
        for (const x of [-1.46, -0.72, 0.72, 1.46]) this.add(new BoxGeometry(0.04, 1.5, 0.05), metal, V(x, 1.78, -1.56));

        // cables
        const cable = (pts, r = 0.013) => this.add(new TubeGeometry(new CatmullRomCurve3(pts), 24, r, 5), dark, V(0, 0, 0));
        cable([V(-1.5, 2.35, -1.6), V(-0.9, 2.75, -1.62), V(-0.2, 2.5, -1.62), V(0.7, 2.85, -1.62), V(1.6, 2.4, -1.6)]);
        cable([V(-0.6, 1.1, -1.3), V(-0.7, 0.95, -0.95), V(-0.3, 0.78, -0.8), V(0.4, 0.78, -0.75), V(0.9, 0.79, -0.6)], 0.016);
        cable([V(1.86, 1.1, -1.4), V(2.2, 0.8, -1.3), V(2.2, 0.2, -1.2), V(2.1, 0.02, -0.6)], 0.018);

        this.buildTerminal(metal, dark, pale);
        this.buildProps(metal, dark, pale, wood);
        this.buildCork(wood);
        this.buildWatcher(metal, dark, pale);

        // light: the moon through the blinds, a desk lamp, and the screens
        s.add(new AmbientLight(0xffffff, 0.07));
        const moon = new SpotLight(0xffffff, 210, 14, 0.5, 0.35, 1.7);
        moon.position.set(6.2, 3.5, 1.7);
        moon.target.position.set(-0.6, 1.15, -1.1);
        moon.castShadow = true;
        moon.shadow.mapSize.set(2048, 2048);
        moon.shadow.camera.near = 2;
        moon.shadow.camera.far = 13;
        moon.shadow.bias = -0.002;
        s.add(moon, moon.target);
        const glow = new PointLight(0xffffff, 1.5, 4, 1.6);
        glow.position.set(-0.1, 1.5, -0.45);
        s.add(glow);
        this.glow = glow;
        const fill = new PointLight(0xffffff, 1.5, 5, 1.4);
        fill.position.set(-0.75, 1.55, 1.15);
        s.add(fill);
        const pin = new SpotLight(0xffffff, 16, 4, 0.75, 0.5, 1.5);
        pin.position.set(-0.7, 2.9, 0.35);
        pin.target.position.set(-2.5, 1.6, 0.35);
        s.add(pin, pin.target);
    }

    buildTerminal(metal, dark, pale) {
        const g = (this.terminal = new Group());
        g.position.set(1.02, 0.755, 0.02);
        g.rotation.y = -0.42;
        this.scene.add(g);
        const s = (this.labScreen = this.crt(0.6, 0.45, 1024, 768, { id: "lab", label: "The Lab" }));
        s.group.position.set(0, 0.33, -0.06);
        s.group.rotation.x = -0.1;
        g.add(s.group);
        const body = mat(0.42);
        this.add(new BoxGeometry(0.72, 0.06, 0.42), body, V(0, 0.03, -0.12), g);
        // control deck
        const deck = new Group();
        deck.position.set(0, 0.03, 0.24);
        deck.rotation.x = 0.2;
        g.add(deck);
        this.add(new BoxGeometry(0.74, 0.05, 0.25), body, V(0, 0, 0), deck);
        const keys = new InstancedMesh(new BoxGeometry(0.026, 0.022, 0.026), pale, 40);
        const m = new Matrix4();
        for (let i = 0; i < 40; i++) keys.setMatrixAt(i, m.makeTranslation(-0.32 + (i % 10) * 0.031 + (Math.floor(i / 10) % 2) * 0.008, 0.033, -0.055 + Math.floor(i / 10) * 0.033));
        keys.castShadow = true;
        deck.add(keys);
        const dial = (this.dial = new Group());
        dial.position.set(0.1, 0.045, 0);
        deck.add(dial);
        this.add(new CylinderGeometry(0.055, 0.062, 0.045, 14), pale, V(0, 0, 0), dial, { pick: { id: "dial", label: "Next" } });
        this.add(new BoxGeometry(0.01, 0.012, 0.05), dark, V(0, 0.026, -0.024), dial);
        const btn = (geo, x, z, id, label) => {
            const b = this.add(geo, pale, V(x, 0.04, z), deck, { pick: { id, label } });
            b.userData.y = 0.04;
            return b;
        };
        const tri = (r) => {
            const c = new CylinderGeometry(0.032, 0.036, 0.03, 3);
            c.rotateY(r);
            return c;
        };
        this.buttons = {
            up: btn(tri(Math.PI), 0.21, -0.045, "up", "Previous"),
            down: btn(tri(0), 0.21, 0.045, "down", "Next"),
            open: btn(new CylinderGeometry(0.05, 0.056, 0.035, 6), 0.3, 0, "open", "Open"),
        };
    }

    buildProps(metal, dark, pale, wood) {
        const top = 0.755;
        // mug
        const mug = new Group();
        mug.position.set(0.42, top, 0.12);
        this.scene.add(mug);
        const mugMat = mat(0.8, { side: DoubleSide });
        this.add(new LatheGeometry([[0, 0], [0.05, 0], [0.055, 0.12], [0.047, 0.12], [0.044, 0.1], [0, 0.1]].map((p) => new Vector2(...p)), 12), mugMat, V(0, 0, 0), mug);
        this.add(new TorusGeometry(0.032, 0.009, 5, 10), mugMat, V(0.07, 0.06, 0), mug);
        // hex tiles: Hex Colony
        const hex = { id: "link", href: "/hex-colony.html", label: "Hex Colony" };
        [[0, 0, 3], [0.125, 0, 1], [0.0625, 0.108, 2], [-0.0625, 0.108, 1]].forEach(([x, z, n]) =>
            this.add(new CylinderGeometry(0.068, 0.068, 0.028 * n, 6), n > 1 ? pale : mat(0.5), V(-0.12 + x, top + 0.014 * n, 0.06 + z), this.scene, { pick: hex }));
        // the egg: Sofy Dragons
        const egg = { id: "link", href: "/sofy-dragons/", label: "Sofy Dragons" };
        const eg = new IcosahedronGeometry(0.14, 3);
        const p = eg.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const y = p.getY(i);
            const k = 1 - y * 1.6;
            const bump = 1 + 0.05 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 9 + y * 60);
            p.setXYZ(i, p.getX(i) * k * 0.92 * bump, y * 1.3, p.getZ(i) * k * 0.92 * bump);
        }
        eg.computeVertexNormals();
        this.egg = this.add(eg, pale, V(-0.62, top + 0.24, 0.04), this.scene, { pick: egg });
        this.add(new TorusGeometry(0.1, 0.016, 6, 12), metal, V(-0.62, top + 0.1, 0.04), this.scene, { rot: [Math.PI / 2, 0, 0], pick: egg });
        for (let i = 0; i < 3; i++) {
            const a = (i / 3) * Math.PI * 2 + 0.5;
            this.add(new CylinderGeometry(0.01, 0.014, 0.12, 5), metal, V(-0.62 + Math.cos(a) * 0.1, top + 0.05, 0.04 + Math.sin(a) * 0.1));
        }
        // the gear: Oxidized
        const sh = new Shape();
        for (let i = 0; i < 40; i++) {
            const a = (i / 40) * Math.PI * 2;
            const r = i % 4 < 2 ? 0.15 : 0.115;
            sh[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
        }
        sh.closePath();
        const hole = new Shape();
        hole.absarc(0, 0, 0.05, 0, Math.PI * 2, true);
        sh.holes.push(hole);
        const gg = new ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: false });
        gg.translate(0, 0, -0.022);
        this.gear = this.add(gg, mat(0.7), V(-0.3, top + 0.15, -0.38), this.scene, { rot: [0, 0.35, 0], pick: { id: "link", href: "/oxidized/index.html", label: "Oxidized" } });
        // lamp
        const lamp = new Group();
        lamp.position.set(-1.5, top, -0.3);
        this.scene.add(lamp);
        this.add(new CylinderGeometry(0.1, 0.12, 0.03, 10), dark, V(0, 0.015, 0), lamp);
        this.add(new CylinderGeometry(0.012, 0.012, 0.42, 6), metal, V(0.03, 0.22, 0), lamp, { rot: [0, 0, -0.15] });
        this.add(new CylinderGeometry(0.012, 0.012, 0.34, 6), metal, V(0.19, 0.49, 0.03), lamp, { rot: [0, 0, -1.15] });
        this.add(new ConeGeometry(0.12, 0.17, 12, 1, true), mat(0.6, { side: DoubleSide }), V(0.36, 0.52, 0.04), lamp, { rot: [0, 0, 0.35] });
        const bulb = new PointLight(0xffffff, 1.9, 2.6, 1.6);
        bulb.position.set(0.38, 0.4, 0.05);
        lamp.add(bulb);
        // papers
        for (const [x, z, r] of [[-0.55, 0.12, 0.2], [-0.5, 0.1, -0.1], [0.3, -0.25, 0.4], [-1.25, 0.12, -0.3]])
            this.add(new BoxGeometry(0.21, 0.003, 0.28), pale, V(x, top + 0.002 + Math.abs(r) * 0.01, z), this.scene, { rot: [0, r, 0] });
        // binders on the shelf under the wall
        let x = -2.1;
        for (let i = 0; i < 9; i++) {
            const w = 0.06 + (i % 3) * 0.018;
            this.add(new BoxGeometry(w, 0.2 + (i % 4) * 0.02, 0.2), i % 2 ? wood : pale, V(x, 0.86, -1.5));
            x += w + 0.008;
        }
        // chair back, cropped by the bottom edge
        this.add(new BoxGeometry(0.62, 0.5, 0.07), dark, V(-0.1, 0.52, 0.92), this.scene, { rot: [-0.12, 0.2, 0] });
    }

    buildCork(wood) {
        const g = new Group();
        g.position.set(-2.48, 1.72, 0.35);
        g.rotation.y = Math.PI / 2;
        this.scene.add(g);
        const w = 1.75;
        const h = 1.17;
        const c = makeCanvas(1240, 830);
        const tex = new CanvasTexture(c);
        tex.colorSpace = LinearSRGBColorSpace;
        tex.anisotropy = 4;
        const redraw = () => {
            drawCork(c.getContext("2d"));
            tex.needsUpdate = true;
            this.dirty = true;
        };
        this.redrawCork = redraw;
        const pins = drawCork(c.getContext("2d"));
        this.add(new PlaneGeometry(w, h), new MeshLambertMaterial({ map: tex }), V(0, 0, 0.021), g, { cast: false, pick: { id: "about", label: "About me" } });
        for (const [bw, bh, x, y] of [[w + 0.1, 0.05, 0, h / 2 + 0.02], [w + 0.1, 0.05, 0, -h / 2 - 0.02], [0.05, h, w / 2 + 0.02, 0], [0.05, h, -w / 2 - 0.02, 0]])
            this.add(new BoxGeometry(bw, bh, 0.05), wood, V(x, y, 0.015), g);
        const at = pins.map(([x, y]) => V((x / 1240 - 0.5) * w, (0.5 - y / 830) * h, 0.04));
        const white = new MeshBasicMaterial({ color: 0xffffff });
        at.forEach((p) => this.add(new SphereGeometry(0.014, 6, 5), white, p, g));
        const hub = at[at.length - 1];
        at.slice(0, -1).forEach((p) => {
            const mid = p.clone().lerp(hub, 0.5);
            mid.y -= 0.04;
            mid.z += 0.02;
            this.add(new TubeGeometry(new CatmullRomCurve3([p, mid, hub]), 10, 0.0045, 4), white, V(0, 0, 0), g);
        });
    }

    // The security camera above the wall. It follows the cursor.
    buildWatcher(metal, dark, pale) {
        this.add(new CylinderGeometry(0.02, 0.02, 0.3, 6), metal, V(-0.35, 2.85, -1.2), this.scene);
        this.add(new BoxGeometry(0.18, 0.04, 0.18), metal, V(-0.35, 3.0, -1.2));
        const g = (this.watcher = new Group());
        g.position.set(-0.35, 2.7, -1.2);
        this.scene.add(g);
        const pick = { id: "eye", label: "I see you" };
        this.add(new BoxGeometry(0.16, 0.14, 0.36), pale, V(0, 0, 0.04), g, { pick });
        this.add(new BoxGeometry(0.2, 0.02, 0.44), metal, V(0, 0.085, 0.07), g);
        this.add(new CylinderGeometry(0.055, 0.06, 0.08, 12), dark, V(0, -0.005, 0.25), g, { rot: [Math.PI / 2, 0, 0], pick });
        this.led = this.add(new SphereGeometry(0.013, 6, 5), new MeshBasicMaterial({ color: 0xffffff }), V(0.055, 0.045, 0.225), g, { cast: false });
    }

    // ---------- stations ----------

    shot() {
        const tall = this.aspect < 0.85;
        const wide = Math.max(1, 1.5 / this.aspect);
        if (this.zoom) return this.zoom;
        switch (this.station) {
            case "work":
                return tall
                    ? { pos: V(0, 1.75, 2.1), look: V(0, 1.18, -1.4), fov: 62 }
                    : { pos: V(0, 1.72, 1.32 + (wide - 1) * 1.6), look: V(0, 1.58, -1.4), fov: 54 };
            case "lab": {
                this.terminal.updateWorldMatrix(true, false);
                const d = tall ? 1.12 : 0.86 + (wide - 1) * 0.3;
                const y = tall ? 0.34 : 0.4;
                return {
                    pos: this.terminal.localToWorld(V(0, y + 0.1, d)),
                    look: this.terminal.localToWorld(V(0, tall ? 0.2 : 0.28, 0)),
                    fov: 48,
                };
            }
            case "about":
                return tall
                    ? { pos: V(0.3, 1.7, 0.35), look: V(-2.5, 1.45, 0.35), fov: 50 }
                    : { pos: V(-0.05, 1.7, 0.6), look: V(-2.5, 1.6, -0.3), fov: 45 };
            default:
                return tall
                    ? { pos: V(0.1, 1.62, 3.5), look: V(0, 1.12, -1.2), fov: 58 }
                    : { pos: V(-0.15, 1.62, 2.6), look: V(-0.42, 1.36, -1.3), fov: 46 };
        }
    }

    setStation(name) {
        this.zoom = null;
        this.visible = true;
        this.station = name;
        this.fadeTo = 1;
        this.hover = null;
        if (this.reduced) this.snap();
        this.redraw();
    }

    snap() {
        const s = this.shot();
        this.camPos.copy(s.pos);
        this.camLook.copy(s.look);
        this.fov = s.fov;
        this.dirty = true;
    }

    // Push into a screen, then call back (used just before a page change).
    dive(pick, done) {
        const s = this.screens.find((x) => x.pick === pick || (pick.project && x.pick.project === pick.project)) || (pick.id === "lab" && this.labScreen);
        if (!s || this.reduced) return done();
        const pos = s.mesh.localToWorld(V(0, 0, 0.34));
        this.zoom = { pos, look: s.mesh.getWorldPosition(V(0, 0, 0)), fov: 40 };
        this.fast = 1;
        this.fadeTo = 0;
        clearTimeout(this.diveTimer);
        this.diveTimer = setTimeout(done, 520);
    }

    setFocus(project) {
        if (this.focus === project) return;
        this.focus = project;
        this.redraw();
    }

    setLab(index) {
        const n = this.lab.length;
        const i = (index + n) % n;
        let { top } = this.labState;
        if (i < top) top = i;
        if (i >= top + LAB_ROWS) top = i - LAB_ROWS + 1;
        this.labState = { index: i, top };
        this.dialTo = i * 0.6;
        this.redraw();
    }

    press(name) {
        const b = this.buttons[name];
        if (b) b.userData.press = 1;
    }

    setTheme() {
        const cs = getComputedStyle(document.documentElement);
        const get = (n, d) => {
            const v = cs.getPropertyValue(n).trim();
            return /^#[0-9a-f]{6}$/i.test(v) ? v : d;
        };
        const put = (c, hex) => {
            const n = parseInt(hex.slice(1), 16);
            c.setRGB(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, LinearSRGBColorSpace);
            return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
        };
        const b = put(this.post.uniforms.bg.value, get("--bg", "#0a0833"));
        const i = put(this.post.uniforms.ink.value, get("--fg", "#ffc53d"));
        this.post.uniforms.flip.value = b > i ? 1 : 0;
        this.dirty = true;
    }

    // ---------- input ----------

    setPointer(x, y) {
        this.pointer.set(x, y);
        this.dirty = true;
    }

    cast(x, y) {
        this.ray.setFromCamera(new Vector2(x, y), this.camera);
        const hit = this.ray.intersectObjects(this.scene.children, true)[0];
        if (!hit?.object.userData.pick) return null;
        const pick = hit.object.userData.pick;
        if (pick === this.labScreen.pick && this.station === "lab") {
            const c = this.labScreen.ctx.canvas;
            const row = labHit(hit.uv.x * c.width, (1 - hit.uv.y) * c.height, this.labState.top, this.lab.length);
            return row === null ? null : row === "open" ? { id: "open", label: "Open" } : { id: "row", index: row };
        }
        return pick;
    }

    updateHover(x, y) {
        const p = this.cast(x, y);
        const key = (q) => (q ? q.id + (q.label || "") + (q.index ?? "") : "");
        if (key(p) !== key(this.hover)) {
            this.hover = p;
            this.onHover(p);
            this.redraw();
        }
        return p;
    }

    clearHover() {
        if (!this.hover) return;
        this.hover = null;
        this.onHover(null);
        this.redraw();
    }

    click(x, y, touch) {
        const p = this.cast(x, y);
        if (p) {
            this.press(p.id);
            this.onPick(p, touch);
        }
    }

    // Projects outside this list show as switched off (used by Play).
    setChannels(list) {
        this.channels = list;
        this.redraw();
    }

    // ---------- frame ----------

    resize() {
        const w = this.canvas.clientWidth;
        const h = this.canvas.clientHeight;
        if (!w || !h) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.renderer.setPixelRatio(1);
        this.renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
        this.target.setSize(Math.round(w * dpr), Math.round(h * dpr));
        this.post.uniforms.res.value.set(w * dpr, h * dpr);
        this.post.uniforms.cell.value = Math.max(2, Math.round((w < 700 ? 1.5 : 2) * dpr));
        const was = this.aspect;
        this.aspect = w / h;
        this.camera.aspect = this.aspect;
        if (was && Math.abs(was - this.aspect) > 0.2) this.snap();
        this.dirty = true;
    }

    redraw() {
        this.drawAt = 0;
        this.dirty = true;
    }

    drawScreens() {
        const t = this.t;
        const hotProject = this.hover?.project || this.focus;
        for (const m of this.monitors) {
            drawProject(m.ctx, m.project, { hot: m.project === hotProject, t, off: this.channels && !this.channels.includes(m.project) });
            m.tex.needsUpdate = true;
        }
        for (const m of this.dead) {
            drawStatic(m.ctx);
            m.tex.needsUpdate = true;
        }
        if (this.hover?.project || (this.station === "work" && this.focus)) drawBrief(this.big.ctx, hotProject);
        else drawEye(this.big.ctx, { look: { x: this.smooth.x, y: -this.smooth.y }, t, blink: this.blink });
        this.big.tex.needsUpdate = true;
        drawLab(this.labScreen.ctx, this.lab, { ...this.labState, t });
        this.labScreen.tex.needsUpdate = true;
    }

    loop(now) {
        this.raf = requestAnimationFrame(this.loop);
        if (!this.visible || document.hidden) {
            this.last = now;
            return;
        }
        const dt = Math.min((now - (this.last || now)) / 1000, 0.05);
        this.last = now;
        if (this.reduced && !this.dirty) return;
        this.dirty = false;
        if (!this.reduced) this.t += dt;
        this.step(dt);
    }

    step(dt) {
        const t = this.t;
        const s = this.shot();
        const k = this.reduced ? 1e3 : this.zoom ? 5.5 : 3.1;
        this.camPos.set(damp(this.camPos.x, s.pos.x, k, dt), damp(this.camPos.y, s.pos.y, k, dt), damp(this.camPos.z, s.pos.z, k, dt));
        this.camLook.set(damp(this.camLook.x, s.look.x, k, dt), damp(this.camLook.y, s.look.y, k, dt), damp(this.camLook.z, s.look.z, k, dt));
        this.fov = damp(this.fov, s.fov, k, dt);
        const f = this.reduced ? 1e3 : 4;
        this.smooth.set(damp(this.smooth.x, this.pointer.x, f, dt), damp(this.smooth.y, this.pointer.y, f, dt));

        const c = this.camera;
        const amt = this.reduced ? 0 : this.station === "lab" ? 0.035 : this.station === "home" ? 0.16 : 0.08;
        c.position.copy(this.camPos);
        c.lookAt(this.camLook);
        c.translateX(this.smooth.x * amt + Math.sin(t * 0.5) * 0.006);
        c.translateY(this.smooth.y * amt * 0.5 + Math.sin(t * 0.37) * 0.006);
        c.lookAt(this.camLook);
        c.fov = this.fov;
        c.updateProjectionMatrix();

        // blink now and then
        const b = t % 5.3;
        this.blink = this.reduced ? 1 : b < 0.16 ? Math.abs(b - 0.08) / 0.08 : 1;
        this.watcher.rotation.set(0.42 - this.smooth.y * 0.3, this.smooth.x * 0.75 + 0.1, 0, "YXZ");
        this.led.visible = this.reduced || t % 1.4 < 0.7;
        this.egg.rotation.set(0, t * 0.25, this.hover?.href === "/sofy-dragons/" ? Math.sin(t * 38) * 0.07 : 0);
        this.gear.rotation.z = t * 0.2;
        this.dial.rotation.y = damp(this.dial.rotation.y, -(this.dialTo || 0), 10, dt);
        for (const key in this.buttons) {
            const u = this.buttons[key].userData;
            u.press = damp(u.press || 0, 0, 9, dt);
            this.buttons[key].position.y = u.y - u.press * 0.018;
        }
        this.glow.intensity = 1.5 + Math.sin(t * 23) * 0.03;
        const fade = this.post.uniforms.fade;
        fade.value = damp(fade.value, this.fadeTo ?? 1, this.reduced ? 1e3 : 5, dt);

        if (t >= (this.drawAt || 0)) {
            this.drawScreens();
            this.drawAt = t + 1 / 15;
        }
        for (const x of this.screens) x.mesh.material.uniforms.t.value = t;

        this.renderer.setRenderTarget(this.target);
        this.renderer.render(this.scene, c);
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.postScene, this.postCam);
    }
}
