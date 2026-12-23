// Title, description and address of every page. The app sets them as you
// move around, and scripts/assemble.mjs writes them into each page's own
// HTML file so links unfurl properly and every address answers with a 200.
import features from "./features.js";

export const SITE_URL = "https://bob.adoggi.net";

export const pages = [
    {
        path: "/",
        title: "suspiciousMans",
        description: "I am suspicious. I also build games, engines and odd little tools from scratch, mostly in Rust. Come look around the watch room.",
    },
    { path: "/projects.html", title: "Work | suspiciousMans", description: "Games, tools, a language and a Minecraft mod, mostly Rust and mostly from scratch." },
    { path: "/play.html", title: "Play | suspiciousMans", description: "Everything here that runs in your browser, with the controls and download size for each." },
    { path: "/lab.html", title: "The Lab | suspiciousMans", description: "27 small interactive experiments: automata, fluids, fractals, cloth, sand and a few you write yourself." },
    { path: "/about.html", title: "About | suspiciousMans", description: "Rust, game dev and web. Who is behind all of this, and where to find me." },
    { path: "/dreamscape.html", title: "Dreamscape | suspiciousMans", description: "A PS2-style dream-escape roguelike on my own Rust engine, playable in the browser." },
    { path: "/hex-colony.html", title: "Hex Colony | suspiciousMans", description: "A turn-based, pixel-art hex colony builder written in Rust. Play it in your browser." },
    { path: "/autocode.html", title: "AutoCode | suspiciousMans", description: "Write real JavaScript or Python to run a farm, a mining ship, a shop and a factory." },
    { path: "/gooba.html", title: "Gooba | suspiciousMans", description: "A retro dithering studio for photos, GIFs and video. Nothing you add leaves your browser." },
    { path: "/battle.html", title: "Battle sim | suspiciousMans", description: "Pokémon battles against the computer, Gen 1 to Gen 9, with a team builder and damage calculator." },
    { path: "/logistica.html", title: "Logistica | suspiciousMans", description: "A gate-level logic simulator. Password required.", noindex: true },
    {
        path: "/sofy-dragons/",
        title: "Sofy Dragons: 25 new dragons for Minecraft",
        description: "A Minecraft 1.21.1 mod for NeoForge and Ice and Fire CE. Look at all 25 kinds of dragon in 3D, in every color.",
        image: "/assets/work/sofy-dragons-card.png",
    },
    ...features.map((f) => ({ path: `/lab/${f.slug}`, title: `${f.name} | The Lab | suspiciousMans`, description: f.blurb })),
];

export const notFound = { path: "/404.html", title: "Nothing here | suspiciousMans", description: "This page doesn't exist.", noindex: true };
export const defaultImage = "/assets/img/og-default.png";
export const pageFor = (path) => pages.find((p) => p.path === path) || notFound;
