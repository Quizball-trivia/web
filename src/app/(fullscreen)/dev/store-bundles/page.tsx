"use client";

/** Dev preview of the Store's real-money bundles: card, buy window, opening. Real contents, no backend, nothing is sold. */
import dynamic from "next/dynamic";

const BundleLab = dynamic(() => import("@/features/store/coins/BundleLab").then((m) => m.BundleLab), { ssr: false });

export default function DevStoreBundlesPage() {
  if (process.env.NODE_ENV !== "development") {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <BundleLab />;
}
