// Where the site's files live. "/" in production; the shareable preview is
// served from a subfolder and routes on the hash instead.
export const PREVIEW = import.meta.env.MODE === "preview";
const LIVE = "https://bob.adoggi.net";

export function asset(path) {
    return PREVIEW ? "." + path : path;
}

// The big game builds aren't copied into the preview, so it borrows the live ones.
export function build(path) {
    return PREVIEW ? LIVE + path : path;
}
