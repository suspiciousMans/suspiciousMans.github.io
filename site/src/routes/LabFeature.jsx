import { lazy, Suspense, useMemo } from "react";
import { useParams } from "react-router-dom";
import features from "../data/features.js";
import FeatureFrame from "../components/FeatureFrame.jsx";
import NotFound from "./NotFound.jsx";

export default function LabFeature() {
    const { slug } = useParams();
    const feature = features.find((f) => f.slug === slug);
    const Component = useMemo(() => (feature ? lazy(feature.load) : null), [feature]);

    if (!feature) return <NotFound />;

    const next = features[(features.indexOf(feature) + 1) % features.length];
    return (
        <FeatureFrame key={slug} feature={feature} next={next}>
            <Suspense fallback={<div className="stage-loading">Loading…</div>}>
                <Component />
            </Suspense>
        </FeatureFrame>
    );
}
