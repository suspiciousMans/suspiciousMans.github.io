import { useEffect, useRef, useState } from "react";
import Dithered from "./Dithered.jsx";

// A game in its own frame, behind a poster so nothing downloads until asked.
export default function GameFrame({ src, title, poster, start, note, children, autoStart = false }) {
    const [on, setOn] = useState(autoStart);
    const [full, setFull] = useState(false);
    const box = useRef(null);
    const frame = useRef(null);
    const canFull = typeof document !== "undefined" && (document.fullscreenEnabled || document.webkitFullscreenEnabled);

    useEffect(() => {
        const change = () => {
            setFull(!!(document.fullscreenElement || document.webkitFullscreenElement));
            frame.current?.contentWindow?.focus();
        };
        document.addEventListener("fullscreenchange", change);
        document.addEventListener("webkitfullscreenchange", change);
        return () => {
            document.removeEventListener("fullscreenchange", change);
            document.removeEventListener("webkitfullscreenchange", change);
        };
    }, []);

    function toggle() {
        if (full) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else (box.current.requestFullscreen || box.current.webkitRequestFullscreen).call(box.current);
    }

    // Some games swallow Escape, so leave fullscreen from inside the frame too.
    function loaded() {
        try {
            frame.current.contentWindow.focus();
            frame.current.contentDocument?.addEventListener("keydown", (e) => {
                if (e.key === "Escape" && document.fullscreenElement) document.exitFullscreen();
            }, true);
        } catch {
            // another origin (the shared preview): the browser's own Escape still works
        }
    }

    return (
        <div className="game">
            <div className="game-box" ref={box}>
                {on ? (
                    <iframe ref={frame} src={src} title={title} allow="fullscreen; autoplay; gamepad" onLoad={loaded} />
                ) : (
                    <button type="button" className="poster" onClick={() => setOn(true)}>
                        <Dithered src={poster} ratio="auto" eager />
                        <span className="btn btn-primary">{start}</span>
                    </button>
                )}
            </div>
            <div className="game-bar">
                <p>{note}</p>
                <div className="actions">
                    {on && canFull && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={toggle}>
                            {full ? "Exit fullscreen" : "Fullscreen"}
                        </button>
                    )}
                    {children}
                </div>
            </div>
        </div>
    );
}
