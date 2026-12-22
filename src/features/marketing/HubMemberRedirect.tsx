"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { useAuthPromptStore } from "@/stores/authPrompt.store";

/** Members do not stay on the locale hub: /play is their Play, in their saved language. */
export function HubMemberRedirect() {
  const router = useRouter();
  const status = useAuthStore((state) => state.status);
  useEffect(() => {
    // A tab tapped while the account was loading may still be on its way: redirecting to Play would cancel it.
    if (status === "authenticated") router.replace(useAuthPromptStore.getState().earlyTap?.path ?? "/play");
  }, [status, router]);
  return null;
}
