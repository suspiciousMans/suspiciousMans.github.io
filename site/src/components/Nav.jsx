import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import ThemeSwitch from "./ThemeSwitch.jsx";
import { projects } from "../data/projects.js";
import features from "../data/features.js";

const LINKS = [
    ["/projects.html", "Work", projects.length],
    ["/play.html", "Play", projects.filter((p) => p.play).length],
    ["/lab.html", "Lab", features.length],
    ["/sofy-dragons/", "Dragons"],
    ["/about.html", "About"],
];

export default function Nav() {
    const [open, setOpen] = useState(false);
    const { pathname } = useLocation();
    useEffect(() => setOpen(false), [pathname]);
    useEffect(() => {
        if (!open) return;
        const key = (e) => e.key === "Escape" && setOpen(false);
        addEventListener("keydown", key);
        return () => removeEventListener("keydown", key);
    }, [open]);

    return (
        <header className={"top" + (open ? " is-open" : "")}>
            <Link to="/" className="brand">suspiciousMans</Link>
            <nav id="nav" aria-label="Main">
                {LINKS.map(([to, label, count]) => (
                    <NavLink key={to} to={to} className={({ isActive }) => (isActive || (to === "/lab.html" && pathname.startsWith("/lab/")) ? "is-on" : "")}>
                        {label}
                        {count && <sup>{count}</sup>}
                    </NavLink>
                ))}
                <a href="https://github.com/suspiciousMans" target="_blank" rel="noopener noreferrer">GitHub</a>
            </nav>
            <ThemeSwitch />
            <button type="button" className="menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen((v) => !v)}>
                {open ? "Close" : "Menu"}
            </button>
        </header>
    );
}
