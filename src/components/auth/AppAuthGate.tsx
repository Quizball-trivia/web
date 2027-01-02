"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { AccountBannedScreen } from "@/features/auth/AccountBannedScreen";
import { isOnboardingComplete } from "@/lib/auth/onboarding";
import { consumePostAuthRedirect, normalizePostAuthRedirect, pageWithLinkedDay, peekPostAuthRedirect, rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useLocale } from "@/contexts/LocaleContext";
import { stopLoadedBgm } from "@/lib/sounds/audioControl";
import { isGuestAllowedPath } from "@/lib/routes/publicHub";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { SEASON_3_ENABLED } from "@/lib/config";

// A closed sign-in panel needs neither its form code nor its availability
// requests. Keep it mounted after the first opening so closing the panel does
// not discard auth notices, recovery state or a pending OAuth operation.
const GuestAuthDialog = dynamic(() => import("@/features/auth/GuestAuthDialog").then((module) => module.GuestAuthDialog), { ssr: false });
const LoadingScreen = dynamic(() => import("@/components/shared/LoadingScreen").then((module) => module.LoadingScreen), { ssr: false });

/** Member-only pages a visitor reaches by link (the guest nav advertises them): opening one asks them to sign in. */
const isSignInFirstPath = (pathname: string | null) => pathname === "/store" || pathname === "/store/";

type AppAuthGateProps = {
  children: React.ReactNode;
};

export default function AppAuthGate({ children }: AppAuthGateProps) {
  const { t } = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const bootstrap = useAuthStore((state) => state.bootstrap);
  const isAuthPromptOpen = useAuthPromptStore((state) => state.isOpen);
  const closeAuthPrompt = useAuthPromptStore((state) => state.close);
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  const [hasOpenedAuthPrompt, setHasOpenedAuthPrompt] = useState(false);
  if (isAuthPromptOpen && !hasOpenedAuthPrompt) setHasOpenedAuthPrompt(true);
  const hasBootstrapped = useRef(false);
  const isDevelopmentDevRoute = process.env.NODE_ENV === "development" && (pathname?.startsWith("/dev") ?? false);

  useEffect(() => {
    if (hasBootstrapped.current) return;
    hasBootstrapped.current = true;
    void bootstrap();
  }, [bootstrap]);

  // An early menu tap counts only until the visitor is somewhere else than where it leads.
  useEffect(() => {
    const { earlyTap, setEarlyTap } = useAuthPromptStore.getState();
    if (earlyTap && earlyTap.path !== pathname) setEarlyTap(null);
  }, [pathname]);

  useEffect(() => {
    if (status === "banned") useAuthPromptStore.getState().setEarlyTap(null);
  }, [status]);

  useEffect(() => {
    if (isDevelopmentDevRoute) return;
    if (status !== "anonymous") return;
    const { loggingOut, setLoggingOut } = useAuthPromptStore.getState();
    if (isGuestAllowedPath(pathname)) {
      if (loggingOut) setLoggingOut(false);
    } else if (loggingOut) {
      stopLoadedBgm(0);
      router.replace("/play");
    } else {
      stopLoadedBgm(0);
      rememberPostAuthRedirect(pathname && pageWithLinkedDay(pathname));
      // The landing is retired — signed-out visitors land on the guest Play
      // page, where the header/nav offer the sign-in dialog.
      router.replace("/play");
      const { earlyTap, setEarlyTap } = useAuthPromptStore.getState();
      if (earlyTap) {
        setEarlyTap(null);
        openAuthPrompt(earlyTap.intent);
      } else if (SEASON_3_ENABLED && isSignInFirstPath(pathname)) {
        // Season 3: the store asks a visitor to sign in straight away (and
        // returns there after), instead of silently dropping them on the hub.
        openAuthPrompt();
      }
    }
  }, [isDevelopmentDevRoute, pathname, status, router, openAuthPrompt]);

  useEffect(() => {
    if (isDevelopmentDevRoute) return;
    if (status !== "authenticated" || !user) return;
    const { earlyTap, setEarlyTap } = useAuthPromptStore.getState();
    if (earlyTap?.path === pathname) setEarlyTap(null);

    const currentPath = pathname ?? "/";
    const onOnboardingPage = currentPath.startsWith("/onboarding");
    const completed = isOnboardingComplete(user);

    if (!completed && !onOnboardingPage) {
      const tapped = normalizePostAuthRedirect(earlyTap?.path);
      if (tapped || !peekPostAuthRedirect()) rememberPostAuthRedirect(tapped ?? pageWithLinkedDay(currentPath));
      if (isAuthPromptOpen) closeAuthPrompt();
      router.replace("/onboarding");
      return;
    }

    if (completed && onOnboardingPage) {
      if (isAuthPromptOpen) closeAuthPrompt();
      router.replace(consumePostAuthRedirect() ?? "/play");
    } else if (completed && isAuthPromptOpen) {
      closeAuthPrompt();
      router.replace(consumePostAuthRedirect() ?? "/play");
    }
  }, [isDevelopmentDevRoute, pathname, router, status, user, isAuthPromptOpen, closeAuthPrompt]);

  // This gate wraps both the normal app and fullscreen game routes. Owning
  // the prompt here keeps post-game sign-in available in either layout, and
  // navigation survives the guest UI unmounting after authentication.
  const page = <>{children}{(status === "anonymous" || isAuthPromptOpen) && (isAuthPromptOpen || hasOpenedAuthPrompt) && <GuestAuthDialog />}</>;

  if (isDevelopmentDevRoute) {
    return <>{children}</>;
  }

  if (status === "banned") {
    return <AccountBannedScreen />;
  }

  // Guest-visible routes render straight away, even before the session check
  // finishes: the server HTML then carries the real page (crawlable, and no
  // loading screen for guests). A signed-in player sees the guest chrome for
  // the split second until their session resolves, then the app takes over.
  if ((status === "loading" || status === "anonymous") && isGuestAllowedPath(pathname)) {
    return page;
  }

  if (status === "loading") {
    return <LoadingScreen text={t("appAuthGate.warmingUp")} />;
  }

  if (status !== "authenticated") {
    return <LoadingScreen text={t("appAuthGate.redirecting")} />;
  }

  return page;
}
