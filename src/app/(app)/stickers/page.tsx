"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { PaniniAlbumPage } from "@/features/stickers/PaniniAlbumPage";
import { STICKERS_ENABLED } from "@/lib/config";

/** The Shmanini album. While stickers are off (lib/config) the address only sends back to the Store. */
export default function StickersPage() {
  const router = useRouter();
  useEffect(() => {
    if (!STICKERS_ENABLED) router.replace("/store");
  }, [router]);
  return STICKERS_ENABLED ? <PaniniAlbumPage /> : null;
}
