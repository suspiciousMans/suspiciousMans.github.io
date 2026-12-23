import { Link } from "react-router-dom";
import { build } from "../base.js";

// Pages of this app route in place. Standalone pages (Oxidized, AutoCode's
// worlds) and other sites load normally.
export const isStandalone = (href) => /^https?:/.test(href) || /^\/(oxidized|autocode)\//.test(href);

export const isAway = (href) => /^https?:/.test(build(href));

export default function SmartLink({ href, children, ...rest }) {
    if (!isStandalone(href)) return <Link to={href} {...rest}>{children}</Link>;
    return (
        <a href={build(href)} {...(isAway(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
            {children}
        </a>
    );
}
