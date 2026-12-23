import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { pages } from "../data/pages.js";

// The preview build is one page in an unknown folder, so its address bar
// carries the route as a plain #name: /lab/hex-toy is #lab-hex-toy.
const slug = (path) => path.replace(/\.html$/, "").replace(/^\/|\/$/g, "").replace(/\//g, "-");

export function fromHash() {
    const name = decodeURIComponent(location.hash.slice(1));
    return pages.find((p) => slug(p.path) === name)?.path || "/";
}

export function HashSync() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    useEffect(() => {
        if (fromHash() !== pathname) history.pushState(null, "", "#" + slug(pathname));
    }, [pathname]);
    useEffect(() => {
        const on = () => navigate(fromHash());
        addEventListener("popstate", on);
        return () => removeEventListener("popstate", on);
    }, [navigate]);
    return null;
}
