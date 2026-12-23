import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Nav from "./components/Nav.jsx";
import Footer from "./components/Footer.jsx";
import PageMeta from "./components/PageMeta.jsx";
import { WatchRoom } from "./room/WatchRoom.jsx";
import Home from "./routes/Home.jsx";
import Work from "./routes/Work.jsx";
import Play from "./routes/Play.jsx";
import Lab from "./routes/Lab.jsx";
import About from "./routes/About.jsx";
import NotFound from "./routes/NotFound.jsx";

const Dreamscape = lazy(() => import("./routes/Dreamscape.jsx"));
const HexColony = lazy(() => import("./routes/HexColony.jsx"));
const AutoCode = lazy(() => import("./routes/AutoCode.jsx"));
const Gooba = lazy(() => import("./routes/Gooba.jsx"));
const Battle = lazy(() => import("./routes/Battle.jsx"));
const Logistica = lazy(() => import("./routes/Logistica.jsx"));
const SofyDragons = lazy(() => import("./routes/SofyDragons.jsx"));
const LabFeature = lazy(() => import("./routes/LabFeature.jsx"));

function ScrollTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
}

export default function App() {
    // Sofy Dragons is a game screen of its own, with its own way around and back.
    const own = useLocation().pathname.startsWith("/sofy-dragons");
    return (
        <WatchRoom>
            <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main").focus(); }}>
                Skip to content
            </a>
            <PageMeta />
            <ScrollTop />
            {!own && <Nav />}
            <main id="main" tabIndex={-1}>
                <Suspense fallback={<div className="page-loading" />}>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/index.html" element={<Home />} />
                        <Route path="/projects.html" element={<Work />} />
                        <Route path="/play.html" element={<Play />} />
                        <Route path="/lab.html" element={<Lab />} />
                        <Route path="/lab/:slug" element={<LabFeature />} />
                        <Route path="/about.html" element={<About />} />
                        <Route path="/dreamscape.html" element={<Dreamscape />} />
                        <Route path="/hex-colony.html" element={<HexColony />} />
                        <Route path="/autocode.html" element={<AutoCode />} />
                        <Route path="/gooba.html" element={<Gooba />} />
                        <Route path="/battle.html" element={<Battle />} />
                        <Route path="/logistica.html" element={<Logistica />} />
                        <Route path="/sofy-dragons" element={<SofyDragons />} />
                        <Route path="*" element={<NotFound />} />
                    </Routes>
                </Suspense>
            </main>
            {!own && <Footer />}
        </WatchRoom>
    );
}
