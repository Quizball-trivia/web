"use client";

/**
 * Dev preview of the shared unlock moment (docs/season3/UNLOCK-MOMENT.md). Fixture catalogue, no backend.
 * `?kind=<slot>` one type, `?rarity=<rarity>` prefer that rarity, `?all=1` one of every type in a row. Guarded by NODE_ENV.
 */
import dynamic from "next/dynamic";

const UnlockLab = dynamic(() => import("@/features/unlock/UnlockLab").then((m) => m.UnlockLab), { ssr: false });

export default function DevUnlockPage() {
  if (process.env.NODE_ENV !== "development") {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <UnlockLab />;
}
