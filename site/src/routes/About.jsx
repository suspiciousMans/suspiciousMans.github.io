import { Link } from "react-router-dom";
import { Stage } from "../room/WatchRoom.jsx";

export default function About() {
    return (
        <>
            <Stage className="stage-about" label="The case board">
                <div className="intro intro-about">
                    <h1 className="display cut">
                        <span>I'm a very</span>
                        <br />
                        <span>suspicious person.</span>
                    </h1>
                </div>
            </Stage>
            <div className="solid">
                <section className="wrap about">
                    <p className="about-big">
                        As you may know. I enjoy a lot of suspicious things: touching grass (occasionally), Assembly, and Rust. I dream in
                        JavaScript and exist in binary. Send help.
                    </p>
                    <div className="prose">
                        <p>
                            I'm somewhat of a web designer, but mostly I like building things from the ground up: game engines, hex-grid colony
                            builders, and whatever project currently has my attention. I'd rather build a small engine than use a big one. Most of
                            it ends up written in Rust, because I enjoy fighting the borrow checker more than is probably healthy.
                        </p>
                        <p>
                            Lately my time goes into <Link to="/dreamscape.html">Dreamscape</Link>, a roguelike about falling asleep, and{" "}
                            <Link to="/sofy-dragons/">Sofy Dragons</Link>, a Minecraft mod with 25 kinds of dragon in it. Everything I ship is on
                            the <Link to="/projects.html">Work page</Link>.
                        </p>
                        <p>
                            The best way to find me is on{" "}
                            <a href="https://github.com/suspiciousMans" target="_blank" rel="noopener noreferrer">GitHub</a>.
                        </p>
                    </div>
                </section>
            </div>
        </>
    );
}
