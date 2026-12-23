"use client";

import dynamic from "next/dynamic";

// Browser only: the catalogue holds every game, and rendering that on the server for each frame took seconds.
const loading = () => <div className="min-h-dvh bg-surface-page-alt" />;
export const StudioStage = dynamic(() => import("./StudioStage").then((m) => m.StudioStage), { ssr: false, loading });
export const StudioFeed = dynamic(() => import("./StudioStage").then((m) => m.StudioFeed), { ssr: false, loading });
export const ConceptPage = dynamic(() => import("./ConceptPage").then((m) => m.ConceptPage), { ssr: false, loading });
