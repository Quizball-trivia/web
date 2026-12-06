"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AlbumScreen } from "@/features/stickers/AlbumScreen";
import { SEASON_3_ENABLED } from "@/lib/config";

export default function StickersPage() {
  const router = useRouter();
  useEffect(() => {
    if (!SEASON_3_ENABLED) router.replace("/store");
  }, [router]);
  return SEASON_3_ENABLED ? <AlbumScreen /> : null;
}
