"use client";

import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";

/** Logs out and lands on the guest Play page (the landing no longer exists). */
export function useLogOut() {
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);
  return async () => {
    await logout();
    router.replace("/play");
  };
}
