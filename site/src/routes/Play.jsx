import { projects } from "../data/projects.js";
import ProjectList from "../components/ProjectList.jsx";
import WallStage from "../room/WallStage.jsx";

const playable = projects.filter((p) => p.play);

export default function Play() {
    return (
        <>
            <WallStage items={playable} only title="Play">Everything here runs in your browser. Nothing to install, no account.</WallStage>
            <div className="solid">
                <section className="wrap">
                    <ProjectList items={playable} play />
                </section>
            </div>
        </>
    );
}
