// Every project on the site.
//
// `projects` have a page or a playable build, and a monitor in the watch room
// (first eight, inner monitors first). `more` are source-only and show as a
// plain list under them.
//
//   line     one sentence, used on the big monitor and in lists
//   verb     what the main link does
//   play     how to use it: input it needs, download size
//   source   GitHub link; leave out while the repo is private

const GH = "https://github.com/suspiciousMans/";

export const projects = [
    {
        id: "dreamscape",
        name: "Dreamscape",
        kind: "Game",
        image: "/assets/img/dreamscape/mycelium-grove.jpg",
        tags: ["Rust", "WebAssembly", "OpenGL"],
        line: "A PS2-style dream-escape roguelike on my own Rust engine. Sink through generated dreams, collect lucidity shards, wake up.",
        verb: "Play it",
        href: "/dreamscape.html",
        source: GH + "dreamscape",
        play: { input: "Keyboard or controller", size: "6 MB" },
    },
    {
        id: "hex-colony",
        name: "Hex Colony",
        kind: "Game",
        image: "/assets/work/hex-colony.webp",
        tags: ["Rust", "WebAssembly", "SDL2"],
        line: "A turn-based, pixel-art hex colony builder. Place buildings, manage resources, and race to a score target.",
        verb: "Play it",
        href: "/hex-colony.html",
        source: GH + "Hex-Colony",
        play: { input: "Mouse and keyboard", size: "0.3 MB" },
    },
    {
        id: "sofy-dragons",
        name: "Sofy Dragons",
        kind: "Minecraft mod",
        image: "/assets/work/sofy-dragons.webp",
        tags: ["Java", "NeoForge", "Minecraft"],
        line: "A Minecraft mod with 25 new kinds of dragon, each in four colors, with their own eggs, armor, breath and homes.",
        verb: "Meet them",
        href: "/sofy-dragons/",
    },
    {
        id: "autocode",
        name: "AutoCode",
        kind: "Game",
        image: "/assets/img/autocode-preview.png",
        tags: ["TypeScript", "JavaScript", "Python"],
        line: "A game you play by writing code. Script a farm, a mining ship, a shop and a factory, then watch your scripts run.",
        verb: "Play it",
        href: "/autocode.html",
        play: { input: "Keyboard", size: "23 MB, loaded as you go" },
    },
    {
        id: "gooba",
        name: "Gooba",
        kind: "Tool",
        image: "/assets/work/gooba.webp",
        tags: ["JavaScript", "Canvas"],
        line: "A retro dithering studio. Turn a photo, GIF or video into crunchy pixel art without it ever leaving your browser.",
        verb: "Use it",
        href: "/gooba.html",
        play: { input: "Touch or mouse", size: "0.2 MB" },
    },
    {
        id: "oxidized",
        name: "Oxidized",
        kind: "Language",
        image: "/assets/work/oxidized.webp",
        tags: ["JavaScript", "Interpreter"],
        line: "A small programming language of my own, with an editor in the browser. It also powers three of the toys in the Lab.",
        verb: "Write some",
        href: "/oxidized/index.html",
        play: { input: "Keyboard", size: "0.2 MB" },
    },
    {
        id: "battle",
        name: "Battle sim",
        kind: "Fan project",
        image: "/assets/work/battle.webp",
        tags: ["JavaScript", "Web Worker"],
        line: "Pokémon battles against the computer on Pokémon Showdown's simulator, with a team builder and a damage calculator.",
        verb: "Battle",
        href: "/battle.html",
        play: { input: "Touch or mouse", size: "a few MB" },
    },
    {
        id: "logistica",
        name: "Logistica",
        kind: "Tool",
        locked: true,
        tags: ["Rust", "WebAssembly", "egui"],
        line: "A logic simulator for building microprocessors out of gates. You need the password to get in.",
        verb: "Unlock",
        href: "/logistica.html",
        play: { input: "Mouse and a password", size: "3 MB" },
    },
];

export const more = [
    {
        name: "Dust Engine",
        tags: ["Rust", "Engine"],
        line: "A lightweight, PS2-style game engine written in Rust. The foundation under Hex Colony's rendering and platform layer.",
        source: GH + "dust-engine",
    },
    {
        name: "Music Player",
        tags: ["TypeScript", "Electron"],
        line: "One playback engine, two front ends: a desktop app for your own library, and a widget you can embed on any website.",
        source: GH + "Music-Player",
    },
    {
        name: "Task Manager",
        tags: ["JavaScript", "Electron"],
        line: "A framework-free task manager with a list and a month calendar. Runs in the browser or as a desktop app.",
        source: GH + "Task-Manager",
    },
    {
        name: "This site",
        tags: ["React", "three.js"],
        line: "The room you just walked through: a 3D scene, dithered to two colors as it renders.",
        source: GH + "suspiciousMans.github.io",
    },
];

export const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
