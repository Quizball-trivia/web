"use client";

/** Dev prototype: stadiums as a "home ground" cosmetic (gallery, VS backdrop, profile, stage note). Guarded by NODE_ENV. */

import dynamic from "next/dynamic";

// Client-only: the scenes' svg ids come from useId, and the lab's media queries would otherwise differ from the server pass.
const StadiumLab = dynamic(() => import("@/features/stadiums/StadiumLab").then((m) => m.StadiumLab), { ssr: false });

export default function DevStadiumsPage() {
  if (process.env.NODE_ENV !== "development") {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <StadiumLab />;
}
