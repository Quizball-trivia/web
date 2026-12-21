"use client";

/**
 * Dev prototype: Season 3 store and earned frames, titles and badges on their surfaces, for owner approval before
 * any wiring (docs/season3/BADGES-TITLES-FRAMES-BUILD-PLAN.md, P0.3). Fixtures only. Guarded by NODE_ENV.
 */

import { FlairLab } from "@/features/flair/proto/FlairLab";

export default function DevFlairPage() {
  if (process.env.NODE_ENV !== "development") {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <FlairLab />;
}
