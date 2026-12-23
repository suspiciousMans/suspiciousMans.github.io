export default function PageHead({ title, children, aside }) {
    return (
        <header className="page-head wrap">
            <h1 className="display">{title}</h1>
            <div className="page-lede">
                <p className="lede">{children}</p>
                {aside}
            </div>
        </header>
    );
}
