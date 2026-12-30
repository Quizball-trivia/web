"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";

/** Loads the marks for an account whose own profile says it may have them; for everybody else, nothing. */
export function AccountKinds() {
  const client = useQueryClient();
  const allowedId = useAuthStore(({ user }) => ((user as { account_kinds?: boolean } | null)?.account_kinds === true ? user!.id : null));

  useEffect(() => {
    if (!allowedId) return;
    let remove: (() => void) | null = null;
    let gone = false;
    import("./marks")
      .then(({ installMarks }) => { if (!gone) remove = installMarks(client, allowedId); })
      .catch(() => undefined);
    return () => {
      gone = true;
      remove?.();
    };
  }, [allowedId, client]);

  return null;
}
