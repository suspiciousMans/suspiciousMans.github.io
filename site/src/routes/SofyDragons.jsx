import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import dragons from "../data/dragons.json";
import items from "../data/sofy-items.json";
import { CHAPTERS, KEYS, MODS, MYTHICS, SPLASHES, TIERS, VERSION } from "../data/sofy-mod.js";
import { asset } from "../base.js";
import { wallVars } from "../dragons/textures.js";
import "../styles/dragons.css";

const FIRST = dragons.find((k) => k.id === "solar");
const TITLE = dragons.find((k) => k.id === "verdant");
const POSES = [["fly", "Fly"], ["stand", "Stand"], ["sit", "Sit"], ["roar", "Roar"], ["breathe", "Breathe"]];
const TIER = Object.fromEntries(TIERS.map(([id, name, color]) => [id, { name, color }]));
const WHERE = Object.fromEntries(items.ids.map((id, i) => [id, [i % items.cols, Math.floor(i / items.cols)]]));
const HOTBAR = [
    ["title", "Title screen", "brick_verdant"], ["dragons", "Dragons", "egg_dawn"], ["features", "What it does", "dragon_journal"],
    ["nests", "Super rare", "mythic_chart"], ["controls", "Controls", "dragonrider_saddle"], ["install", "Install", "boss_spoils"],
];

// One 16 by 16 icon from the mod.
function Item({ id }) {
    const [x, y] = WHERE[id] || [0, 0];
    return <i className="mc-item" aria-hidden="true" style={{ "--x": x, "--y": y }} />;
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const goTo = (id) => document.getElementById(id).scrollIntoView({ behavior: calm() ? "auto" : "smooth" });

// Starts a 3D view on a canvas, and says so if it can't.
function useViewer(options) {
    const canvas = useRef(null);
    const [viewer, setViewer] = useState(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let gone = false;
        let v;
        import("../dragons/DragonViewer.js")
            .then(({ DragonViewer }) => {
                if (gone) return;
                v = new DragonViewer(canvas.current, { reduced: calm(), ...options });
                setViewer(v);
                if (window.__roomTest) (window.__viewers ||= []).push(v);
            })
            .catch(() => setFailed(true));
        return () => {
            gone = true;
            v?.dispose();
        };
        // The options never change.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return [canvas, viewer, failed];
}

function Title() {
    const [canvas, viewer, failed] = useViewer({ title: true });
    const [splash, setSplash] = useState(0);
    useEffect(() => {
        setSplash(Math.floor(Math.random() * SPLASHES.length));
    }, []);
    useEffect(() => {
        viewer?.show(TITLE.id, 1, TITLE.glow);
    }, [viewer]);
    return (
        <section id="title" className={failed ? "mc-title mc-flat" : "mc-title"} aria-label="Sofy Dragons">
            <canvas ref={canvas} aria-hidden="true" />
            <div className="mc-title-in">
                <div className="mc-logo">
                    <h1><span data-t="Sofy">Sofy</span> <span data-t="Dragons">Dragons</span></h1>
                    <p className="mc-splash" aria-hidden="true">{SPLASHES[splash]}</p>
                </div>
                <div className="mc-menu">
                    <button type="button" className="mc-btn" onClick={() => goTo("dragons")}>Meet the dragons</button>
                    <button type="button" className="mc-btn" onClick={() => goTo("features")}>What the mod does</button>
                    <button type="button" className="mc-btn" disabled>CurseForge: coming soon</button>
                    <div>
                        <button type="button" className="mc-btn" onClick={() => goTo("install")}>How to install</button>
                        <Link className="mc-btn" to="/">Back to my site</Link>
                    </div>
                </div>
            </div>
            <p className="mc-foot"><span>Sofy Dragons {VERSION} for Minecraft 1.21.1</span><span>Not an official Minecraft product</span></p>
        </section>
    );
}

// Tabs above and below the inventory, like the creative one.
function Tabs({ of, tier, setTier, under }) {
    return (
        <div className={under ? "mc-tabs mc-low" : "mc-tabs"} role="group" aria-label="Rarity">
            {of.map(([id, name]) => <button key={id} type="button" aria-pressed={id === tier} onClick={() => setTier(id)}>{name}</button>)}
        </div>
    );
}

function Dragons({ kind, setKind }) {
    const [canvas, viewer, failed] = useViewer();
    const [color, setColor] = useState(0);
    const [pose, setPose] = useState("fly");
    const [tier, setTier] = useState("all");
    const [tip, setTip] = useState(null);
    const list = tier === "all" ? dragons : dragons.filter((k) => k.tier === tier);
    const t = TIER[kind.tier];

    useEffect(() => setColor(0), [kind]);
    useEffect(() => {
        viewer?.show(kind.id, color, kind.glow);
    }, [viewer, kind, color]);
    useEffect(() => {
        viewer?.setPose(pose);
    }, [viewer, pose]);

    const step = (n) => setKind(dragons[(dragons.indexOf(kind) + n + dragons.length) % dragons.length]);
    // The tooltip follows the mouse, like it does in the game.
    const hover = (e) => {
        if (e.pointerType !== "mouse") return;
        const id = e.target.closest("[data-kind]")?.dataset.kind;
        setTip(id ? { k: dragons.find((k) => k.id === id), x: Math.min(e.clientX + 16, innerWidth - 300), y: e.clientY - 24 } : null);
    };

    return (
        <section id="dragons" className="mc-sec mc-dragons" style={{ "--wall": "var(--t-deep)" }}>
            <h2 className="mc-h">Dragons</h2>
            <p className="mc-lead">74 new kinds for Ice and Fire, in four colors each. These are the real models from the mod.</p>
            <div className="mc-split">
                <div className="mc-view">
                    <canvas ref={canvas} role="img" aria-label={`${kind.name} dragon in ${kind.colors[color].name}. Drag to turn it.`} />
                    {failed && <p className="mc-fail">The 3D view needs WebGL, which this browser has switched off.</p>}
                    <div className="mc-boss" style={{ "--glow": kind.glow, "--dark": kind.dark }} aria-live="polite">
                        <strong>{kind.name} Dragon</strong>
                        <i aria-hidden="true" />
                    </div>
                    <button type="button" className="mc-btn mc-step mc-prev" aria-label="Previous dragon" onClick={() => step(-1)}>{"<"}</button>
                    <button type="button" className="mc-btn mc-step mc-next" aria-label="Next dragon" onClick={() => step(1)}>{">"}</button>
                    <div className="mc-under">
                        <div className="mc-hot" role="group" aria-label="Color">
                            {kind.colors.map((c, i) => (
                                <button key={c.id} type="button" className="mc-slot" aria-pressed={i === color} aria-label={c.name} title={c.name} onClick={() => setColor(i)}>
                                    <Item id={`egg_${c.id}`} />
                                </button>
                            ))}
                        </div>
                        <div className="mc-poses" role="group" aria-label="Pose">
                            {POSES.map(([id, name]) => (
                                <button key={id} type="button" className="mc-btn" aria-pressed={id === pose} onClick={() => setPose(id)}>{name}</button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="mc-inv">
                    <Tabs of={[["all", "All"], ...TIERS.slice(0, 3)]} tier={tier} setTier={setTier} />
                    <div className="mc-panel">
                        <div className="mc-grid" role="group" aria-label="Dragon kinds" onPointerMove={hover} onPointerLeave={() => setTip(null)}>
                            {list.map((k) => (
                                <button key={k.id} type="button" className="mc-slot" data-kind={k.id} aria-pressed={k === kind} aria-label={k.name} onClick={() => setKind(k)}>
                                    <Item id={`egg_${k.colors[0].id}`} />
                                </button>
                            ))}
                        </div>
                    </div>
                    <Tabs of={TIERS.slice(3)} tier={tier} setTier={setTier} under />
                </div>
            </div>

            <div className="mc-panel mc-facts">
                <div>
                    <h3>{kind.name} Dragon</h3>
                    <p><b className="mc-tier" style={{ "--c": t.color }}>{t.name}</b></p>
                    <p>{kind.about}</p>
                </div>
                <dl>
                    <div><dt>Lives in</dt><dd>{kind.home}.</dd></div>
                    <div><dt>Breath</dt><dd>{kind.breath}</dd></div>
                    <div><dt>Hatching</dt><dd>{kind.hatch}</dd></div>
                    <div><dt>Rider powers</dt><dd>{kind.moves.join(" and ")}</dd></div>
                </dl>
                <div>
                    <h4>What it leaves you</h4>
                    <ul className="mc-loot">
                        {[["scales", "Scales"], ["heart", "Heart"], ["blood", "Blood"], ["sword", "Blooded sword"], ["ingot", "Dragonsteel"], ["plate", "Armor"], ["brick", "Forge bricks"]].map(([p, name]) => (
                            <li key={p}><span className="mc-slot"><Item id={`${p}_${kind.id}`} /></span>{name}</li>
                        ))}
                    </ul>
                </div>
            </div>

            {tip && (
                <div className="mc-tip" style={{ left: tip.x, top: tip.y }} aria-hidden="true">
                    <b style={{ color: TIER[tip.k.tier].color }}>{tip.k.name}</b>
                    <span>{tip.k.home}</span>
                    <em>{TIER[tip.k.tier].name}</em>
                </div>
            )}
        </section>
    );
}

function Features() {
    const [open, setOpen] = useState(CHAPTERS[0]);
    return (
        <section id="features" className="mc-sec" style={{ "--wall": "var(--t-dirt)" }}>
            <h2 className="mc-h">What the mod does</h2>
            <p className="mc-lead">It started as new dragons. Now it's a whole life with them. Pick a page.</p>
            <div className="mc-adv">
                <div className="mc-tabs mc-icons" role="tablist" aria-label="Features">
                    {CHAPTERS.map((c) => (
                        <button key={c.id} type="button" role="tab" id={`tab-${c.id}`} aria-controls="feature-page" aria-selected={c === open} onClick={() => setOpen(c)}>
                            <Item id={c.icon} />
                            {c.name}
                        </button>
                    ))}
                </div>
                <div className="mc-panel" role="tabpanel" id="feature-page" aria-labelledby={`tab-${open.id}`}>
                    <p className="mc-intro">{open.intro}</p>
                    <ul className="mc-list" style={{ "--wall": `var(--t-${open.wall})` }}>
                        {open.items.map(([icon, name, text]) => (
                            <li key={name}>
                                <span className="mc-node"><Item id={icon} /></span>
                                <div>
                                    <h3>{name}</h3>
                                    <p>{text}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </section>
    );
}

function Nests({ see }) {
    const [spoil, setSpoil] = useState(false);
    return (
        <section id="nests" className="mc-sec" style={{ "--wall": "var(--t-obsidian)" }}>
            <h2 className="mc-h">Ten super rare dragons</h2>
            <p className="mc-lead">They never turn up by chance. Each sleeps in a nest of its own, and each has to be woken its own way.</p>
            <button type="button" className="mc-btn mc-spoil" aria-pressed={spoil} onClick={() => setSpoil(!spoil)}>Show how to wake them: {spoil ? "ON" : "OFF"}</button>
            <ul className="mc-nests">
                {dragons.filter((k) => k.tier === "mythic").map((k) => {
                    const [wake, fight, power] = MYTHICS[k.id];
                    return (
                        <li key={k.id} className="mc-tipbox">
                            <Item id={`egg_${k.colors[0].id}`} />
                            <h3>{k.name}</h3>
                            <p>{k.about}</p>
                            <p className="mc-dim">{k.home}.</p>
                            {spoil && <p className="mc-gold">{wake}</p>}
                            <p>{fight}</p>
                            <p className="mc-blue">{power}</p>
                            <button type="button" className="mc-btn" onClick={() => see(k)}>See {k.name}</button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

function Hotbar() {
    const [at, setAt] = useState("title");
    const bar = useRef(null);
    useEffect(() => {
        const secs = HOTBAR.map(([id]) => document.getElementById(id));
        let due = 0;
        const read = () => {
            due = 0;
            const y = innerHeight * 0.45;
            setAt([...secs].reverse().find((s) => s.getBoundingClientRect().top <= y)?.id || "title");
            const max = document.documentElement.scrollHeight - innerHeight;
            bar.current?.style.setProperty("--xp", max > 0 ? Math.min(1, scrollY / max) : 0);
        };
        const on = () => { due ||= requestAnimationFrame(read); };
        const key = (e) => {
            const n = HOTBAR[Number(e.key) - 1];
            if (n && !e.ctrlKey && !e.metaKey && !e.altKey) goTo(n[0]);
        };
        read();
        addEventListener("scroll", on, { passive: true });
        addEventListener("resize", on);
        addEventListener("keydown", key);
        return () => {
            cancelAnimationFrame(due);
            removeEventListener("scroll", on);
            removeEventListener("resize", on);
            removeEventListener("keydown", key);
        };
    }, []);
    return (
        <nav className="mc-hotbar" aria-label="On this page" ref={bar}>
            <p key={at} aria-hidden="true">{HOTBAR.find(([id]) => id === at)[1]}</p>
            <i className="mc-xp" aria-hidden="true" />
            <div className="mc-hot">
                {HOTBAR.map(([id, name, icon], i) => (
                    <button key={id} type="button" className="mc-slot" aria-current={id === at ? "true" : undefined} aria-label={name} title={`${name} (${i + 1})`} onClick={() => goTo(id)}>
                        <Item id={icon} />
                    </button>
                ))}
            </div>
        </nav>
    );
}

export default function SofyDragons() {
    const [kind, setKind] = useState(FIRST);
    const vars = useMemo(() => ({ ...wallVars(), "--items": `url(${new URL(asset("/sofy-dragons/items.png"), document.baseURI).href})`, "--cols": items.cols, "--rows": items.rows }), []);
    const see = useCallback((k) => {
        setKind(k);
        goTo("dragons");
    }, []);
    return (
        <div className="mc" style={vars}>
            <Title />
            <Dragons kind={kind} setKind={setKind} />
            <Features />
            <Nests see={see} />

            <section id="controls" className="mc-sec" style={{ "--wall": "var(--t-stone)" }}>
                <h2 className="mc-h">Controls</h2>
                <p className="mc-lead">You can change all of these in the game's own menu.</p>
                <dl className="mc-keys">
                    {KEYS.map(([what, key]) => <div key={what}><dt>{what}</dt><dd>{key}</dd></div>)}
                </dl>
            </section>

            <section id="install" className="mc-sec" style={{ "--wall": "var(--t-planks)" }}>
                <h2 className="mc-h">Install</h2>
                <div className="mc-two">
                    <div className="mc-panel">
                        <h3>Getting it running</h3>
                        <ol>
                            <li>Install Minecraft 1.21.1 with <a href="https://neoforged.net/" target="_blank" rel="noopener noreferrer">NeoForge</a> 21.1 or later.</li>
                            <li>Add <a href="https://github.com/IAFEnvoy/IceAndFire-CE" target="_blank" rel="noopener noreferrer">Ice and Fire Community Edition</a> 2.0 or later, and anything it asks for.</li>
                            <li>Put Sofy Dragons in your mods folder. The download will be on CurseForge once it's out.</li>
                        </ol>
                    </div>
                    <div className="mc-panel">
                        <h3>Works with</h3>
                        <dl className="mc-mods">
                            {MODS.map(([n, d]) => <div key={n}><dt>{n}</dt><dd>{d}</dd></div>)}
                        </dl>
                    </div>
                </div>
                <div className="mc-panel mc-credits">
                    <h3>Credits</h3>
                    <p>
                        The models and textures are based on <a href="https://github.com/AlexModGuy/Ice_and_Fire" target="_blank" rel="noopener noreferrer">Ice and Fire</a> by
                        Alexthe666 and Raptorfarian, and on <a href="https://github.com/IAFEnvoy/IceAndFire-CE" target="_blank" rel="noopener noreferrer">Ice and Fire Community Edition</a> by
                        IAFEnvoy and contributors, recolored and with new horns, fins, crystals and patterns. Both are LGPL-3.0, and so is Sofy Dragons.
                    </p>
                    <p>
                        This is an unofficial add-on. It isn't made or endorsed by the Ice and Fire authors. NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.
                    </p>
                </div>
                <Link className="mc-btn mc-quit" to="/">Back to suspiciousMans</Link>
            </section>
            <Hotbar />
        </div>
    );
}
