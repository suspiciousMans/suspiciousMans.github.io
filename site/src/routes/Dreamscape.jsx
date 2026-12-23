// Off the site for now. Nothing links here; see scripts/assemble.mjs to bring it back.
import PageHead from "../components/PageHead.jsx";
import GameFrame from "../components/GameFrame.jsx";
import Shot from "../components/Shot.jsx";
import { byId } from "../data/projects.js";
import { build } from "../base.js";
import { Keys } from "./HexColony.jsx";

const REPO = "https://github.com/suspiciousMans/dreamscape";

// /dreamscape/ is the game's Emscripten (WebAssembly + WebGL2) build, copied
// from the dreamscape repo's games/dreamscape/web output. Bump this whenever
// those files change, or browsers keep the cached frame.
const DREAMSCAPE_VERSION = "5";

// Combat arrived with six new enemies, one more each depth from 3 to 8.
const ENEMIES = [
    { name: "Tooth", note: "Depth 3. A fast, short lunge from the dark. Dash through it, or strike while it recovers." },
    { name: "Weeper", note: "Depth 4. Keeps its distance and spits slow tears. Close in with Blink or Dash." },
    { name: "Lullaby", note: "Depth 5. A slow brute with an armoured front and a ground slam. Hit it from behind." },
    { name: "Moths", note: "Depth 6. Groups of four that circle, then dive one at a time. One strike each." },
    { name: "Mask", note: "Depth 7. A shield on its front and slow turns. Blink behind it or Gust the shield away." },
    { name: "Leech", note: "Depth 8. Latches on and drains nerve until you jump three times or strike it." },
];

// The gallery shots come from the repo's own
// games/dreamscape/tools/screenshots.sh.
const NEW_DREAMS = [
    { slug: "melting-clockworks", name: "Melting Clockworks", note: "First person. Every few seconds the dream rewinds and the enemies go back to their posts." },
    { slug: "watching-wallpaper", name: "The Watching Wallpaper", note: "First person. Eyes in the walls turn to look at the shard." },
    { slug: "jellyfish-sky", name: "Jellyfish Sky", note: "Half gravity. Every jump floats." },
    { slug: "synesthesia-hall", name: "Synesthesia Hall", note: "Floor tiles burn on the downbeat. Cross on the off-beat." },
    { slug: "afterimage-fields", name: "Afterimage Fields", note: "Ghosts of you trail behind as you move." },
    { slug: "white-dissolve", name: "White Dissolve", note: "The way behind you dissolves while you move and comes back when you stand still." },
];

// Every fifth dream is a nightmare; each tier's hunter adds an attack.
const BOSSES = [
    { slug: "nightmare-quake", name: "The Quake", note: "Slams out a shockwave ring. Jump it." },
    { slug: "nightmare-swarm", name: "The Swarm Mother", note: "Adds wisps that drift after you. Outwalk them." },
    { slug: "nightmare-eclipse", name: "The Eclipse", note: "Adds a blackout, and a fourth sigil to find. Wait out the dark." },
];

const DREAMS = [
    { slug: "mycelium-grove", name: "Mycelium Grove", note: "Root bridges over the void; glowing veins lead to the shard." },
    { slug: "the-tunnel", name: "The Tunnel", note: "First person. One corridor toward a white light, gates opening in a wave." },
    { slug: "fractal-cathedral", name: "Fractal Cathedral", note: "Square rooms nested inside each other." },
    { slug: "elfworks", name: "Elfworks", note: "A jewelled toy workshop full of jesters." },
    { slug: "liminal-office", name: "Liminal Office", note: "Endless yellow halls. Stalkers only move when you can't see them." },
    { slug: "mirror-hall", name: "Mirror Hall", note: "Mimics walk your own path three seconds behind you." },
    { slug: "sky-stairs", name: "Sky Stairs", note: "Staircases hung in open sky." },
    { slug: "void-platforms", name: "Void Platforms", note: "Drifters swing across the gaps you jump." },
    { slug: "nightmare-factory", name: "Nightmare Factory", note: "Sentries sweep a beam and call the pacers." },
    { slug: "cursed-forest", name: "Cursed Forest", note: "Dark woods, swirling ground." },
    { slug: "garden", name: "Garden", note: "Bright hedges. Jesters throw you somewhere else." },
    { slug: "lobby", name: "Dream Lobby", note: "Where every run falls asleep." },
];

const CONTROLS = [
    ["WASD", "move"],
    ["Mouse / arrows", "look (first-person dreams)"],
    ["Space", "jump"],
    ["Shift / E", "ability slot 1 / 2"],
    ["F", "strike"],
    ["1 / 2 / 3", "pick an upgrade (R rerolls, X skips for dust)"],
    ["Esc", "pause"],
    ["L / B", "Lucid Store / dream booklet"],
    ["Controller", "A jumps, B strikes, button prompts on every screen"],
];

const COMBAT = [
    "Press F (or B on a controller) to strike: a glowing fan swept across the space in front of you.",
    "Enemies have hit points, stagger when struck, and come undone into dust and calm motes.",
    "Nerve is your health: three hearts to start, five at most, one back per portal. A touch costs one; you are caught only at zero.",
    "Nightmares have a strength bar and can only be hurt while they rest. Killing is optional; the sigils still open the way.",
    "The dream after every nightmare is a sanctuary: no enemies, gates, hazards or clock, and your nerve refills.",
    "Every ability does something in a fight, from Dash cutting through enemies to Ward reflecting shots.",
    "Your equipped cards fan along the bottom of the screen and rise when used.",
];

const INSIDE = [
    "No hand-built levels: twenty dream types, each with its own layout rules, props, palette and music. Open dreams now have pyramids and craters to climb.",
    "A guided prologue: three dreams that teach the basics and end in your first wake.",
    "Three random upgrades after every dream, with curses and combos, plus events between dreams that offer a trade.",
    "Dream cards with powers. Your loadout decides your abilities, and cards merge into Fused and Resonant ones. Five cards of one attribute grant its passive every run.",
    "Sixteen abilities, now including Leap, Slam, Anchor, Ward, Step, Hush and Gust.",
    "Pick a pack when you wake: tear one open for one to three of your dreams as cards.",
    "Six forms to play as: Crystal, Moth, Ember, Pearl, Lantern and Hare, each trading something for something.",
    "Secret rooms: break a cracked wall with Blink or Dash to find the moth's shelf of upgrades.",
    "A story: procedural dreamers, notes hidden in dreams, companions with a boon and a burden, and an ending.",
    "Special enemies from depth 3: stalkers, mimics, sentries, drifters and jesters.",
    "First-person dreams you see through your own eyes, with mouse look.",
    "Nightmare bosses every fifth dream, with a new attack each tier.",
    "Twists like Flickering, Shrunk, Mirrored and Echoing on top of the old ones.",
    "Hard mode: the dream stirs and collapses if you linger, guarded and heavy shards, per-dream hazards, and pacts that trade a harder run for more dust.",
    "Today's dream (one shared seed a day), sixteen ascension levels and a codex.",
    "Dream codes: share a run as a short code so a friend can dream the same one.",
    "29 achievements, and dust for breaking your own records.",
    "Every sound effect and every dream's music is generated in code, with music that tenses as enemies get close.",
    "Colour-blind markers, reduced flashing and a gentle nerve setting.",
    "Co-op for up to five dreamers (native builds only).",
];

function Gallery({ title, items }) {
    return (
        <section className="wrap">
            <h2 className="display display-md">{title}</h2>
            <ul className="shots">
                {items.map((d) => (
                    <li key={d.slug} tabIndex={0}>
                        <Shot src={`/assets/img/dreamscape/${d.slug}.jpg`} ratio="16 / 9" />
                        <h3>{d.name}</h3>
                        <p>{d.note}</p>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default function Dreamscape() {
    return (
        <>
            <PageHead title="Dreamscape">
                You fall asleep and sink through an endless run of generated dreams, picking up an upgrade after each one. Collect lucidity shards to
                wake up, or refuse the wake door and go deeper. A PS2-style roguelike, built on my own Rust engine.
            </PageHead>
            <section className="wrap">
                <GameFrame src={build(`/dreamscape/index.html?v=${DREAMSCAPE_VERSION}`)} title="Dreamscape" start="Fall asleep" note="Needs a keyboard or a controller.">
                    <a className="btn btn-outline btn-sm" href={REPO} target="_blank" rel="noopener noreferrer">Source</a>
                </GameFrame>
            </section>
            <section className="wrap split">
                <h2 className="display display-md">Controls</h2>
                <Keys rows={CONTROLS} />
            </section>
            <Gallery title="Six trip dreams" items={NEW_DREAMS} />
            <Gallery title="Nightmare bosses" items={BOSSES} />
            <Gallery title="More dreams" items={DREAMS} />
            <section className="wrap split">
                <h2 className="display display-md">Fighting back</h2>
                <div>
                    <ul className="notes">{COMBAT.map((t) => <li key={t}>{t}</li>)}</ul>
                    <Keys rows={ENEMIES.map((e) => [e.name, e.note])} />
                </div>
            </section>
            <section className="wrap split">
                <h2 className="display display-md">What's in it</h2>
                <ul className="notes">{INSIDE.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
            <section className="wrap split">
                <h2 className="display display-md">Run it natively</h2>
                <pre className="code">{`git clone ${REPO}\ncd dreamscape\ncargo run -p dreamscape --release`}</pre>
            </section>
        </>
    );
}
