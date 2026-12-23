import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { projects } from "../data/projects.js";
import features from "../data/features.js";
import { useThemeVersion } from "../theme.js";
import { isAway, isStandalone } from "../components/SmartLink.jsx";
import { asset, build } from "../base.js";

// Keeps one 3D room alive behind the whole app, so moving between the main
// pages is a camera move. Pages place a <Stage>, which is a clear window onto
// it that also passes pointer and keys through. Without WebGL the stage shows
// a still of the room instead.

const Ctx = createContext(null);
const STATIONS = { "/": "home", "/index.html": "home", "/projects.html": "work", "/play.html": "work", "/lab.html": "lab", "/about.html": "about" };

function visit(href) {
    const a = document.createElement("a");
    a.href = build(href);
    if (isAway(href)) Object.assign(a, { target: "_blank", rel: "noopener" });
    a.click();
}

export function WatchRoom({ children }) {
    const canvas = useRef(null);
    const room = useRef(null);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [hover, setHover] = useState(null);
    const [lab, setLabState] = useState(0);
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const version = useThemeVersion();
    const station = STATIONS[pathname] || null;
    const wanted = useRef(station);
    wanted.current = station;
    const go = useRef(null);
    const labRef = useRef(0);

    const setLab = useCallback((i) => {
        const n = features.length;
        labRef.current = (i + n) % n;
        room.current?.setLab(labRef.current);
        setLabState(labRef.current);
    }, []);

    go.current = (pick, touch) => {
        const r = room.current;
        const open = (href, from) => {
            if (isStandalone(href)) return visit(href);
            r.dive(from, () => navigate(href));
        };
        const openLab = () => open("/lab/" + features[labRef.current].slug, { id: "lab" });
        switch (pick.id) {
            case "project":
                return open(pick.project.href, pick);
            case "eye":
                return r.focus && wanted.current === "work" ? open(r.focus.href, pick) : undefined;
            case "link":
                return isStandalone(pick.href) ? visit(pick.href) : navigate(pick.href);
            case "lab":
                return navigate("/lab.html");
            case "about":
                return navigate("/about.html");
            case "row":
                if (touch && pick.index !== labRef.current) return setLab(pick.index);
                setLab(pick.index);
                return openLab();
            case "up":
                return setLab(labRef.current - 1);
            case "down":
            case "dial":
                return setLab(labRef.current + 1);
            case "open":
                return openLab();
        }
    };

    // Load the room the first time a page needs it, once the page is up.
    const needed = station !== null;
    useEffect(() => {
        if (!needed || room.current || failed) return;
        let gone = false;
        const start = () =>
            import("./Room.js")
                .then(({ Room }) => {
                    if (gone || room.current) return;
                    room.current = new Room(canvas.current, {
                        projects,
                        lab: features,
                        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
                        onPick: (p, touch) => go.current(p, touch),
                        onHover: (p) => {
                            if (p?.id === "row") setLab(p.index);
                            setHover(p);
                        },
                    });
                    if (window.__roomTest) window.__room = room.current;
                    if (wanted.current) room.current.setStation(wanted.current);
                    room.current.snap();
                    setReady(true);
                })
                .catch((err) => {
                    console.warn("The 3D room needs WebGL; showing a still instead.", err.message);
                    setFailed(true);
                });
        const id = window.requestIdleCallback ? requestIdleCallback(start, { timeout: 600 }) : setTimeout(start, 200);
        return () => {
            gone = true;
            window.cancelIdleCallback ? cancelIdleCallback(id) : clearTimeout(id);
        };
    }, [needed, failed, setLab]);

    useEffect(() => () => {
        room.current?.dispose();
        room.current = null;
    }, []);

    useEffect(() => {
        setHover(null);
        const r = room.current;
        if (!r) return;
        r.setFocus(null);
        if (station) r.setStation(station);
        else r.visible = false;
    }, [station]);

    useEffect(() => {
        room.current?.setTheme();
    }, [version]);

    const value = useMemo(() => ({ room, ready, hover, lab, setLab, canvas, open: (p) => go.current(p) }), [ready, hover, lab, setLab]);

    return (
        <Ctx.Provider value={value}>
            <div className={"room" + (ready ? " is-ready" : "")} hidden={!station} aria-hidden="true">
                <div className="room-still" style={{ "--still": `url("${new URL(asset(`/assets/room/${station || "home"}.webp`), document.baseURI).href}")` }} />
                <canvas ref={canvas} />
            </div>
            {children}
        </Ctx.Provider>
    );
}

export const useRoom = () => useContext(Ctx);

export function Stage({ className = "", label, onKey, children }) {
    const { room, ready, hover, canvas } = useRoom();
    const ref = useRef(null);
    const [tip, setTip] = useState(null);

    // The canvas is as tall as the stage and stops drawing once it's scrolled away.
    useEffect(() => {
        const el = ref.current;
        const holder = canvas.current.parentElement;
        const size = () => (holder.style.height = el.offsetHeight - holder.offsetTop + "px");
        size();
        const ro = new ResizeObserver(size);
        ro.observe(el);
        const io = new IntersectionObserver(([e]) => {
            if (room.current) room.current.visible = e.isIntersecting;
        });
        io.observe(el);
        return () => {
            ro.disconnect();
            io.disconnect();
        };
    }, [canvas, room, ready]);

    // Desktop: the arrow keys work on arrival, without a click first.
    useEffect(() => {
        if (onKey && matchMedia("(hover: hover)").matches) ref.current.focus({ preventScroll: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const at = (e) => {
        const r = canvas.current.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
    };
    const direct = (e) => e.target === ref.current;

    return (
        <section
            ref={ref}
            className={"stage " + className}
            aria-label={label}
            tabIndex={onKey ? 0 : undefined}
            style={{ cursor: hover ? "pointer" : undefined }}
            onKeyDown={onKey && ((e) => e.target === e.currentTarget && onKey(e))}
            onPointerMove={(e) => {
                const r = room.current;
                if (!r) return;
                const [x, y] = at(e);
                r.setPointer(x, y);
                if (e.pointerType === "touch") return;
                if (direct(e)) {
                    r.updateHover(x, y);
                    setTip([e.clientX, e.clientY]);
                } else if (r.hover) r.clearHover();
            }}
            onPointerLeave={() => {
                room.current?.clearHover();
                room.current?.setPointer(0, 0);
            }}
            onClick={(e) => {
                if (direct(e)) room.current?.click(...at(e), e.nativeEvent.pointerType === "touch");
            }}
        >
            {children}
            {hover?.label && tip && (
                <span className="tip" style={{ left: tip[0], top: tip[1] }} aria-hidden="true">
                    {hover.label}
                </span>
            )}
        </section>
    );
}
