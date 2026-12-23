import { asset } from "../base.js";

// A project's picture, or a plain box until there's a good one.
export default function Shot({ src, ratio = "16 / 10", label = "Placeholder" }) {
    return (
        <span className="shot" style={{ aspectRatio: ratio }}>
            {src ? <img src={asset(src)} alt="" loading="lazy" decoding="async" /> : label}
        </span>
    );
}
