"use client";

/**
 * Dev preview of four sticker-pack openings. `?style=packet|bowl|tunnel|envelope`, `&extra=1` (bonus Extra · Gold),
 * `&spares=1` (nothing new). Invented fixture stickers, no backend. Guarded by NODE_ENV.
 */
import dynamic from "next/dynamic";

const StickerPackLab = dynamic(() => import("@/features/stickers/opening/StickerPackLab").then((m) => m.StickerPackLab), { ssr: false });

export default function DevStickerPackPage() {
  if (process.env.NODE_ENV !== "development") {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <StickerPackLab />;
}
