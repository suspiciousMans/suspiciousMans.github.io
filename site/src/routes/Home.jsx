import { Link } from "react-router-dom";
import { asset } from "../base.js";
import { Stage } from "../room/WatchRoom.jsx";
import { byId } from "../data/projects.js";
import features from "../data/features.js";
import SmartLink from "../components/SmartLink.jsx";
import Dithered from "../components/Dithered.jsx";

const PICKS = ["dreamscape", "hex-colony", "autocode"].map((id) => byId[id]);

export default function Home() {
    return (
        <>
            <Stage className="stage-home" label="The watch room">
                <div className="intro">
                    <h1 className="display cut">
                        <span>I am</span>
                        <br />
                        <span>suspicious.</span>
                    </h1>
                    <p className="cut-p">
                        <span>I build games, engines and odd little tools from scratch, mostly in Rust. Click anything in the room.</span>
                    </p>
                    <div className="actions">
                        <Link className="btn btn-primary" to="/projects.html">See the work</Link>
                        <Link className="btn btn-outline btn-solid" to="/dreamscape.html">Play Dreamscape</Link>
                    </div>
                </div>
            </Stage>

            <div className="solid">
                <section className="wrap picks">
                    <h2 className="display display-md">Start with one of these.</h2>
                    <div className="pick-grid">
                        {PICKS.map((p, i) => (
                            <SmartLink key={p.id} href={p.href} className={"pick" + (i ? "" : " pick-big")}>
                                <Dithered src={p.image} ratio={i ? "16 / 9" : "4 / 3"} />
                                <span className="pick-name">{p.name}</span>
                                <span className="pick-line">{p.line}</span>
                                <span className="pick-tags">{p.tags.join(", ")}</span>
                            </SmartLink>
                        ))}
                    </div>
                </section>

                <section className="dragon-band">
                    <Link to="/sofy-dragons/" className="wrap">
                        <div>
                            <h2 className="display display-md">Sofy Dragons</h2>
                            <p className="lede">{byId["sofy-dragons"].line} It's getting ready for CurseForge. Until then, you can walk around every one of them here.</p>
                            <span className="btn btn-primary">Meet the dragons</span>
                        </div>
                        <Dithered src="/assets/work/sofy-dragons.webp" ratio="4 / 3" />
                    </Link>
                </section>

                <section className="wrap">
                    <h2 className="display display-md">Fresh from the lab.</h2>
                    <ul className="toy-grid">
                        {features.slice(0, 8).map((f) => (
                            <li key={f.slug}>
                                <Link to={`/lab/${f.slug}`} className="toy">
                                    <span className="strip" style={{ "--strip": `url("${stripUrl(f.slug)}")` }} aria-hidden="true" />
                                    <span>{f.name}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <Link className="btn btn-outline" to="/lab.html">All {features.length} experiments</Link>
                </section>
            </div>
        </>
    );
}

// CSS variables resolve url() against the stylesheet, so make it absolute.
export const stripUrl = (slug) => new URL(asset(`/assets/lab/${slug}.webp`), document.baseURI).href;
