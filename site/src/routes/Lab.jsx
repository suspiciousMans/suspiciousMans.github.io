import { Link } from "react-router-dom";
import { Stage, useRoom } from "../room/WatchRoom.jsx";
import features from "../data/features.js";
import { stripUrl } from "./Home.jsx";

export default function Lab() {
    const { lab, setLab, open, room } = useRoom();

    function onKey(e) {
        const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[e.key];
        if (step && Math.abs(step) === 1) {
            e.preventDefault();
            room.current?.press(step > 0 ? "down" : "up");
            setLab(lab + step);
        } else if (e.key === "Enter") {
            room.current?.press("open");
            open({ id: "open" });
        }
    }

    return (
        <>
            <Stage className="stage-lab" label="The Lab terminal. Up and down arrow keys pick an experiment, Enter opens it. There is a full list below." onKey={onKey}>
                <h1 className="sr">The Lab</h1>
                <p className="sr" aria-live="polite">{features[lab].name}</p>
            </Stage>
            <div className="solid">
                <section className="wrap">
                    <h2 className="display display-md">Small things to poke at.</h2>
                    <ul className="toy-grid toy-grid-full">
                        {features.map((f) => (
                            <li key={f.slug}>
                                <Link to={`/lab/${f.slug}`} className="toy">
                                    <span className="strip" style={{ "--strip": `url("${stripUrl(f.slug)}")` }} aria-hidden="true" />
                                    <span>{f.name}</span>
                                    <span className="toy-blurb">{f.blurb}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </>
    );
}
