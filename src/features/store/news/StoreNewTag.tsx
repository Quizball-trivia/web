"use client";

import { NewTag } from "@/features/unlock/NewDot";
import { useAuthStore } from "@/stores/auth.store";
import { useNewsState } from "./newsState";

/** "New" on a way into the Store, until the Store has been opened. */
export function StoreNewTag({ className }: { className?: string }) {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  return useNewsState(userId) === "fresh" ? <NewTag className={className} /> : null;
}
