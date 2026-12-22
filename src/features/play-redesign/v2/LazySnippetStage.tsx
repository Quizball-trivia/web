"use client";

import dynamic from "next/dynamic";

/** Same picture as SnippetStage; the animations load when the first one is shown. Holds its 320×200 box meanwhile. */
export const SnippetStage = dynamic(() => import("./Snippets").then((m) => m.SnippetStage), {
  loading: () => <div className="aspect-[16/10] w-full bg-surface-deep" />,
});
