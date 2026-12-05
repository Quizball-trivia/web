"use client";

/**
 * Dev preview of the Cup Draw opening (bowl, hand, ball, slip). `?draw=kickoff|derby|final`, `?rarity=common|rare|epic|legendary`.
 * Fixture prize (a ball from the item catalogue), no backend. Guarded by NODE_ENV.
 */
import dynamic from "next/dynamic";

const CupDrawLab = dynamic(() => import("@/features/chests/CupDrawLab").then((m) => m.CupDrawLab), { ssr: false });

export default function DevCupDrawPage() {
  if (process.env.NODE_ENV !== "development") {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <CupDrawLab />;
}
