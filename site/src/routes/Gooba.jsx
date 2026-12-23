import { useEffect, useRef } from "react";
import PageHead from "../components/PageHead.jsx";
import { asset } from "../base.js";

// Raise this whenever anything under /gooba/ changes, so returning visitors
// don't get a cached copy inside the frame.
const VERSION = 2;

export default function Gooba() {
    const ref = useRef(null);
    useEffect(() => {
        const frame = ref.current;
        let ro;
        // Grow the frame to fit the tool, so the page has one scrollbar.
        const load = () => {
            const root = frame.contentDocument?.documentElement;
            if (!root) return;
            const fit = () => (frame.style.height = root.scrollHeight + "px");
            ro = new ResizeObserver(fit);
            ro.observe(root);
            fit();
        };
        frame.addEventListener("load", load);
        return () => {
            frame.removeEventListener("load", load);
            ro?.disconnect();
        };
    }, []);
    return (
        <>
            <PageHead title="Gooba">
                A retro dithering studio. Drop in a photo, GIF or video and turn it into crunchy pixel art, still or animated, with stackable effects
                and batch export. Nothing you add leaves your browser.
            </PageHead>
            <section className="wrap wrap-wide">
                <iframe ref={ref} className="tool" src={asset(`/gooba/index.html?v=${VERSION}`)} title="Gooba, the dithering studio" />
            </section>
        </>
    );
}
