import { Link } from "react-router-dom";
import PageHead from "../components/PageHead.jsx";

export default function NotFound() {
    return (
        <PageHead title="Nothing suspicious here." aside={<div className="actions"><Link className="btn btn-primary" to="/">Back to the watch room</Link><Link className="btn btn-outline" to="/projects.html">See the work</Link></div>}>
            Whatever you were looking for isn't at this address. Maybe it moved, maybe you mistyped it, maybe it never existed and you're just testing me.
        </PageHead>
    );
}
