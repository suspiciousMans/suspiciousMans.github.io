import PageHead from "../components/PageHead.jsx";
import GameFrame from "../components/GameFrame.jsx";
import { byId } from "../data/projects.js";
import { build } from "../base.js";

const CONTROLS = [
    ["Click", "Place the selected building on a tile"],
    ["1 to 9, 0, -", "Pick a building, or click the hotbar"],
    ["Enter", "End your turn"],
    ["H", "Open the full guide in the game"],
];

export default function HexColony() {
    return (
        <>
            <PageHead title="Hex Colony">
                A turn-based, pixel-art hex colony builder. Place buildings, manage resources and race to a score target. It's written in Rust and
                runs entirely on your machine.
            </PageHead>
            <section className="wrap">
                <GameFrame src={build("/assets/game/play.html")} title="Hex Colony" poster={byId["hex-colony"].image} start="Start a new colony" note="Needs a mouse and keyboard.">
                    <a className="btn btn-outline btn-sm" href="https://github.com/suspiciousMans/Hex-Colony-Builds/raw/master/hex-colony.exe">Download for Windows</a>
                    <a className="btn btn-outline btn-sm" href={byId["hex-colony"].source} target="_blank" rel="noopener noreferrer">Source</a>
                </GameFrame>
            </section>
            <section className="wrap split">
                <h2 className="display display-md">Controls</h2>
                <Keys rows={CONTROLS} />
            </section>
        </>
    );
}

export function Keys({ rows }) {
    return (
        <dl className="keys">
            {rows.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
        </dl>
    );
}
