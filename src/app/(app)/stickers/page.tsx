"use client";

import { notFound } from "next/navigation";

import { PaniniAlbumPage } from "@/features/stickers/PaniniAlbumPage";
import { STICKERS_ENABLED } from "@/lib/config";

/** The Shmanini album. No such page while stickers are off (lib/config). */
export default function StickersPage() {
  if (!STICKERS_ENABLED) notFound();
  return <PaniniAlbumPage />;
}
