"use client";

import type { ReactNode } from "react";
import { useAuthStore } from "@/stores/auth.store";

/** Guest text in the server HTML; a signed-in member sees `member` once the session is known. */
export function AccessText({ guest, member }: { guest: ReactNode; member: ReactNode }) {
  const isMember = useAuthStore((state) => state.status) === "authenticated";
  return <>{isMember ? member : guest}</>;
}
