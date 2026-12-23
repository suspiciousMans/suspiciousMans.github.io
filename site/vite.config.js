import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// `vite build` makes the real site. `vite build --mode preview` makes a copy
// that works from any folder, for sharing before it goes live.
export default defineConfig(({ mode }) => ({
    plugins: [react()],
    base: mode === "preview" ? "./" : "/",
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    // The battle engine worker code-splits, which needs ES module workers.
    worker: { format: "es" },
    build: {
        outDir: mode === "preview" ? "dist-preview" : "dist",
        // "app", because /assets/ holds files shared with the standalone pages.
        assetsDir: "app",
        chunkSizeWarningLimit: 6000,
        // the preview has a limit on how many files it can hold
        rollupOptions: mode === "preview" ? { output: { manualChunks: (id) => (id.includes("/src/features/") ? "toys" : undefined) } } : {},
    },
}));
