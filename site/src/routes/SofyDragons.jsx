import { useEffect, useMemo, useRef, useState } from "react";
import dragons from "../data/dragons.json";
import { asset } from "../base.js";
import { contrast, mix, rgb } from "../theme.js";
import "../styles/dragons.css";

// A bright one, so the first thing you see reads well.
const FIRST = dragons.find((k) => k.id === "solar");
const POSES = [["fly", "Fly"], ["stand", "Stand"], ["sit", "Sit"], ["roar", "Roar"]];

const FEATURES = [
    ["Hatch and raise them", "Every kind has its own eggs, in four colors. Breed for bloodlines, enter shows, and keep a journal of the ones you've had."],
    ["Ride them", "Saddles, banners and armor in every color, wing trails, sky races, and duels with other riders."],
    ["Hunt for lairs", "Themed dungeons under the ground with a boss at the bottom, and lair maps that lead to them."],
    ["Follow the story", "Dragon villages, temples, sky islands and hunter camps, and the tale of the last Dragon King."],
    ["Fight the World-eater", "A dragon the size of a hill. You climb it, and it doesn't like that."],
    ["Mix it with other mods", "A stoker job for Create, and dragon spells for Iron's Spells."],
];

// Turn a kind's two signature colors into a readable palette for the page.
function palette({ dark, glow }) {
    let [bg, ink] = contrast(dark, "#000000") < contrast(glow, "#000000") ? [dark, glow] : [glow, dark];
    while (contrast(bg, "#ffffff") < 13) bg = mix(bg, "#000000", 0.12);
    while (contrast(bg, ink) < 6) ink = mix(ink, "#ffffff", 0.12);
    const text = mix(ink, "#ffffff", 0.55);
    return {
        "--bg": bg, "--bg-deep": mix(bg, ink, 0.05), "--bg-deeper": mix(bg, ink, 0.1),
        "--fg": ink, "--fg-rgb": rgb(ink).join(", "), "--fg-dim": text, "--fg-faint": text,
        "--line": `rgba(${rgb(ink)}, .2)`, "--line-strong": `rgba(${rgb(ink)}, .5)`, "--accent": ink, "--head": ink,
    };
}

export default function SofyDragons() {
    const [kind, setKind] = useState(FIRST);
    const [color, setColor] = useState(FIRST.colors[0]);
    const [pose, setPose] = useState("fly");
    const [failed, setFailed] = useState(false);
    const canvas = useRef(null);
    const viewer = useRef(null);
    const list = useRef(null);
    const vars = useMemo(() => palette(kind), [kind]);

    useEffect(() => {
        let gone = false;
        import("../dragons/DragonViewer.js")
            .then(({ DragonViewer }) => {
                if (gone) return;
                viewer.current = new DragonViewer(canvas.current, { reduced: matchMedia("(prefers-reduced-motion: reduce)").matches });
                viewer.current.show(FIRST.id, 0);
                if (window.__roomTest) window.__viewer = viewer.current;
            })
            .catch(() => setFailed(true));
        return () => {
            gone = true;
            viewer.current?.dispose();
            viewer.current = null;
        };
    }, []);

    useEffect(() => {
        viewer.current?.show(kind.id, Math.max(0, kind.colors.indexOf(color)));
    }, [kind, color]);
    useEffect(() => {
        viewer.current?.setPose(pose);
    }, [pose]);

    function pick(k) {
        setKind(k);
        setColor(k.colors[0]);
    }
    function step(n) {
        const k = dragons[(dragons.indexOf(kind) + n + dragons.length) % dragons.length];
        pick(k);
        const el = list.current.querySelector(`[data-kind="${k.id}"]`);
        list.current.scrollTo({ left: el.offsetLeft - list.current.clientWidth / 2 + 60, behavior: "smooth" });
    }

    return (
        <div className="sofy" style={vars}>
            <section className="sofy-hero" aria-label="Dragon viewer">
                <h1 className="sofy-brand">Sofy Dragons</h1>
                <canvas ref={canvas} role="img" aria-label={`${kind.name} dragon in ${color.name}. Drag to turn it.`} />
                {failed && <p className="sofy-fail">The 3D viewer needs WebGL, which this browser has switched off.</p>}
                <p className="sofy-name display" aria-live="polite">{kind.name}</p>
                <div className="sofy-info">
                    <p>{kind.about}</p>
                    <p>{kind.breath}</p>
                    <p>Lives in: {kind.home}</p>
                </div>
                <div className="sofy-controls">
                    <div role="group" aria-label="Color">
                        {kind.colors.map((c) => (
                            <button key={c.id} type="button" aria-pressed={c === color} onClick={() => setColor(c)}>{c.name}</button>
                        ))}
                    </div>
                    <div role="group" aria-label="Pose">
                        {POSES.map(([id, name]) => (
                            <button key={id} type="button" aria-pressed={id === pose} onClick={() => setPose(id)}>{name}</button>
                        ))}
                    </div>
                </div>
                <button type="button" className="sofy-step sofy-prev" aria-label="Previous dragon" onClick={() => step(-1)} />
                <button type="button" className="sofy-step sofy-next" aria-label="Next dragon" onClick={() => step(1)} />
            </section>

            <div className="sofy-kinds" ref={list} role="group" aria-label="All 25 kinds">
                {dragons.map((k) => (
                    <button key={k.id} type="button" data-kind={k.id} aria-pressed={k === kind} onClick={() => pick(k)} style={{ "--a": k.dark, "--b": k.glow }}>
                        <i aria-hidden="true" />
                        {k.name}
                    </button>
                ))}
            </div>

            <section className="wrap sofy-lead">
                <h2 className="display display-md">25 new kinds of dragon, four colors each.</h2>
                <div>
                    <p className="lede">
                        Sofy Dragons is an add-on for Ice and Fire Community Edition. Each kind has its own look, breath, home, eggs, scales and armor.
                        You're looking at the real models from the mod.
                    </p>
                    <div className="actions">
                        <button type="button" className="btn btn-primary" disabled>CurseForge: coming soon</button>
                    </div>
                </div>
            </section>

            <section className="wrap">
                <h2 className="display display-md">What you can do</h2>
                <dl className="sofy-do">
                    {FEATURES.map(([t, d]) => (
                        <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
                    ))}
                </dl>
            </section>

            <section className="wrap split">
                <h2 className="display display-md">Getting it running</h2>
                <ol className="steps">
                    <li>Install Minecraft 1.21.1 with <a href="https://neoforged.net/" target="_blank" rel="noopener noreferrer">NeoForge</a> 21.1 or later.</li>
                    <li>Add <a href="https://github.com/IAFEnvoy/IceAndFire-CE" target="_blank" rel="noopener noreferrer">Ice and Fire Community Edition</a> 2.0 or later, and anything it asks for.</li>
                    <li>Drop Sofy Dragons into your mods folder. The download will be on CurseForge once it's out.</li>
                </ol>
            </section>

            <section className="wrap split">
                <h2 className="display display-md">Credits</h2>
                <div className="prose">
                    <p>
                        The models and textures are based on <a href="https://github.com/AlexModGuy/Ice_and_Fire" target="_blank" rel="noopener noreferrer">Ice and Fire</a> by
                        Alexthe666 and Raptorfarian, and on <a href="https://github.com/IAFEnvoy/IceAndFire-CE" target="_blank" rel="noopener noreferrer">Ice and Fire Community Edition</a> by
                        IAFEnvoy and contributors, recolored and with new horns, fins, crystals and patterns. Both are LGPL-3.0, and so is Sofy Dragons.
                    </p>
                    <p>This is an unofficial add-on. It isn't made or endorsed by the Ice and Fire authors, and it isn't an official Minecraft product or associated with Mojang or Microsoft.</p>
                </div>
            </section>
        </div>
    );
}
