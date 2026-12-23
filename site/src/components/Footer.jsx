import { Link } from "react-router-dom";

export default function Footer() {
    return (
        <footer className="foot">
            <div className="wrap">
                <p>Still watching.</p>
                <nav aria-label="Footer">
                    <Link to="/projects.html">Work</Link>
                    <Link to="/lab.html">Lab</Link>
                    <Link to="/sofy-dragons/">Sofy Dragons</Link>
                    <a href="https://github.com/suspiciousMans" target="_blank" rel="noopener noreferrer">GitHub</a>
                </nav>
            </div>
        </footer>
    );
}
