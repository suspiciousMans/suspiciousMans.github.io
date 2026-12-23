import { more, projects } from "../data/projects.js";
import ProjectList from "../components/ProjectList.jsx";
import WallStage from "../room/WallStage.jsx";

export default function Work() {
    return (
        <>
            <WallStage items={projects} title="Work">Mostly Rust, mostly from scratch. Pick a monitor.</WallStage>
            <div className="solid">
                <section className="wrap">
                    <ProjectList items={projects} />
                </section>
                <section className="wrap">
                    <h2 className="display display-md">Source only.</h2>
                    <ul className="more">
                        {more.map((p) => (
                            <li key={p.name}>
                                <a href={p.source} target="_blank" rel="noopener noreferrer">
                                    <h3>{p.name}</h3>
                                    <p>{p.line}</p>
                                    <span>{p.tags.join(", ")}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </>
    );
}
