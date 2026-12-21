"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

import { PublicCabinet } from "@/features/flair/cabinet/Cabinet";
import { SEASON_3_ENABLED } from "@/lib/config";

export default function UserBadgesPage() {
  const router = useRouter();
  const { userId } = useParams<{ userId: string }>();
  useEffect(() => {
    if (!SEASON_3_ENABLED) router.replace(`/profile/${userId}`);
  }, [router, userId]);
  return SEASON_3_ENABLED && userId ? <PublicCabinet userId={userId} /> : null;
}
