"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { OwnCabinet } from "@/features/flair/cabinet/Cabinet";
import { SEASON_3_ENABLED } from "@/lib/config";

export default function BadgesPage() {
  const router = useRouter();
  useEffect(() => {
    if (!SEASON_3_ENABLED) router.replace("/profile");
  }, [router]);
  return SEASON_3_ENABLED ? <OwnCabinet /> : null;
}
