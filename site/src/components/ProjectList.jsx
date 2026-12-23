import SmartLink from "./SmartLink.jsx";
import Dithered from "./Dithered.jsx";

export default function ProjectList({ items, play }) {
    return (
        <ul className="plist">
            {items.map((p) => (
                <li key={p.id}>
                    <SmartLink href={p.href} className="plist-shot" tabIndex={-1} aria-hidden="true">
                        {p.image ? <Dithered src={p.image} /> : <span className="static-shot">Locked</span>}
                    </SmartLink>
                    <div className="plist-copy">
                        <h2><SmartLink href={p.href}>{p.name}</SmartLink></h2>
                        <p>{p.line}</p>
                        {play ? (
                            <dl className="facts">
                                <div><dt>Needs</dt><dd>{p.play.input}</dd></div>
                                <div><dt>Download</dt><dd>{p.play.size}</dd></div>
                            </dl>
                        ) : (
                            <p className="made">{p.kind}. Made with {p.tags.join(", ")}.</p>
                        )}
                        <div className="actions">
                            <SmartLink href={p.href} className="btn btn-primary btn-sm">{p.verb}</SmartLink>
                            {p.source && <SmartLink href={p.source} className="btn btn-outline btn-sm">Source</SmartLink>}
                        </div>
                    </div>
                </li>
            ))}
        </ul>
    );
}
