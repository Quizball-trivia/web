import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { isOnboardingComplete } from "@/lib/auth/onboarding";
import { normalizePostAuthRedirect, peekPostAuthRedirect, rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { useAuthStore } from "@/stores/auth.store";

/**
 * ?signin=1 opens the sign-in. Where it leads back to is written into the address (?next=): inside Instagram and the like the
 * player is told to open this page in their own browser, which knows nothing of what was remembered here. Whoever is signed in
 * there already goes straight on. Only places a sign-in may return to count (normalizePostAuthRedirect).
 */
export function useSignInFromAddress(): void {
  const router = useRouter();
  const searchParams = useSearchParams();
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  const status = useAuthStore((state) => state.status);
  const complete = useAuthStore((state) => isOnboardingComplete(state.user));
  /** Who signs in here is led on by the gate (AppAuthGate), to whatever they asked for last. */
  const cameAsGuest = useRef(false);
  useEffect(() => {
    if (searchParams.get("signin") !== "1") return;
    const next = normalizePostAuthRedirect(searchParams.get("next"));
    if (status === "anonymous") {
      cameAsGuest.current = true;
      if (next) rememberPostAuthRedirect(next);
      else {
        const back = peekPostAuthRedirect();
        if (back) {
          const url = new URL(window.location.href);
          url.searchParams.set("next", back);
          window.history.replaceState(window.history.state, "", url);
        }
      }
      openAuthPrompt(searchParams.get("signup") === "1" ? "signup" : "signin");
    } else if (status === "authenticated" && next && !cameAsGuest.current) {
      if (complete) router.replace(next);
      else rememberPostAuthRedirect(next);
    }
  }, [searchParams, status, complete, openAuthPrompt, router]);
}
