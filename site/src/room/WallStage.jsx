import { useEffect, useRef } from "react";
import { Stage, useRoom } from "./WatchRoom.jsx";

// The monitor wall. Left and right step through the monitors, Enter opens one.
export default function WallStage({ items, only, title, children }) {
    const { room, ready, open } = useRoom();
    const at = useRef(-1);

    useEffect(() => {
        const r = room.current;
        r?.setChannels(only ? items : null);
        return () => r?.setChannels(null);
    }, [room, ready, items, only]);

    function onKey(e) {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (step) {
            e.preventDefault();
            at.current = (at.current + step + items.length) % items.length;
            room.current?.setFocus(items[at.current]);
        } else if (e.key === "Enter" && items[at.current]) {
            open({ id: "project", project: items[at.current] });
        } else if (e.key === "Escape") {
            at.current = -1;
            room.current?.setFocus(null);
        }
    }

    return (
        <Stage className="stage-wall" label={title + ": the monitor wall. Use the left and right arrow keys, or the list below."} onKey={onKey}>
            <div className="intro intro-low">
                <h1 className="display cut"><span>{title}</span></h1>
                <p className="cut-p"><span>{children}</span></p>
            </div>
        </Stage>
    );
}
