import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { defaultImage, pageFor, SITE_URL } from "../data/pages.js";

function set(selector, attrs) {
    let el = document.head.querySelector(selector);
    if (!el) {
        el = document.createElement(attrs.rel ? "link" : "meta");
        document.head.appendChild(el);
    }
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
}

export default function PageMeta() {
    const { pathname } = useLocation();
    useEffect(() => {
        const page = pageFor(pathname);
        const image = SITE_URL + (page.image || defaultImage);
        document.title = page.title;
        set('meta[name="description"]', { name: "description", content: page.description });
        set('link[rel="canonical"]', { rel: "canonical", href: SITE_URL + page.path });
        for (const [k, v] of Object.entries({ title: page.title, description: page.description, url: SITE_URL + page.path, image }))
            set(`meta[property="og:${k}"]`, { property: "og:" + k, content: v });
        document.head.querySelector('meta[name="robots"]')?.remove();
        if (page.noindex) set('meta[name="robots"]', { name: "robots", content: "noindex" });
    }, [pathname]);
    return null;
}
