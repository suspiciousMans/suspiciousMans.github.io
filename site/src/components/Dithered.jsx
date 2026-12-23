import { useEffect, useRef } from "react";
import { asset } from "../base.js";
import { useThemeVersion } from "../theme.js";

const B = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
const DOT = 2;

// A picture in the theme's two colors. Pointing at it, or focusing the link
// around it, shows the real one.
export default function Dithered({ src, alt = "", className = "", ratio = "16 / 10", eager }) {
    const ref = useRef(null);
    const img = useRef(null);
    const version = useThemeVersion();

    useEffect(() => {
        const c = ref.current;
        const im = img.current;
        function draw() {
            const w = Math.round(c.clientWidth / DOT);
            const h = Math.round(c.clientHeight / DOT);
            if (!w || !h || !im.naturalWidth) return;
            c.width = w;
            c.height = h;
            const ctx = c.getContext("2d", { willReadFrequently: true });
            const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
            const iw = im.naturalWidth * k;
            const ih = im.naturalHeight * k;
            ctx.drawImage(im, (w - iw) / 2, (h - ih) / 2, iw, ih);
            const cs = getComputedStyle(c);
            const ink = cs.getPropertyValue("--fg-rgb").split(",").map(Number);
            const bg = cs.getPropertyValue("--bg").trim();
            const n = parseInt(bg.slice(1), 16) || 0;
            const ground = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
            const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
            const flip = lum(ground) > lum(ink);
            const low = ground.map((v, i) => v + (ink[i] - v) * 0.3);
            const shot = ctx.getImageData(0, 0, w, h);
            const p = shot.data;
            // stretch each picture to the full range first, so dark ones still read
            const hist = new Uint32Array(256);
            for (let i = 0; i < p.length; i += 4) hist[(p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) | 0]++;
            const cut = w * h * 0.02;
            let lo = 0;
            let hi = 255;
            for (let s = 0; lo < 254 && (s += hist[lo]) < cut; ) lo++;
            for (let s = 0; hi > lo + 1 && (s += hist[hi]) < cut; ) hi--;
            for (let y = 0, i = 0; y < h; y++)
                for (let x = 0; x < w; x++, i += 4) {
                    const v = (lum([p[i], p[i + 1], p[i + 2]]) - lo) / (hi - lo);
                    const s = flip ? 1 - v : v;
                    const d = (B[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
                    // two steps, like the room: ground to low, low to ink
                    const q = s < 0.34 ? (s / 0.34 > d ? low : ground) : (s - 0.34) / 0.66 > d ? ink : low;
                    p[i] = q[0];
                    p[i + 1] = q[1];
                    p[i + 2] = q[2];
                }
            ctx.putImageData(shot, 0, 0);
        }
        im.addEventListener("load", draw);
        if (im.complete) draw();
        const ro = new ResizeObserver(draw);
        ro.observe(c);
        return () => {
            im.removeEventListener("load", draw);
            ro.disconnect();
        };
    }, [src, version]);

    return (
        <span className={"dith " + className} style={{ aspectRatio: ratio }}>
            <img ref={img} src={asset(src)} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" />
            <canvas ref={ref} aria-hidden="true" />
        </span>
    );
}
