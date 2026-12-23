// Where the site's files live. "/" in production; the shareable preview is
// served from a subfolder and routes on the hash instead.
export const PREVIEW = import.meta.env.MODE === "preview";
const LIVE = "https://bob.adoggi.net";

export function asset(path) {
    return PREVIEW ? "." + path : path;
}

// AutoCode is too big to copy into the preview, so it borrows the live one.
export function build(path) {
    return PREVIEW ? (path.startsWith("/autocode/") ? LIVE + path : asset(path)) : path;
}
