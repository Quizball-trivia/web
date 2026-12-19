"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ThemeProvider } from "next-themes";
import { PlayerProvider } from "@/contexts/PlayerContext";
import { Toaster } from "@/components/ui/sonner";
import { LocaleProvider } from "@/contexts/LocaleContext";
import { CspNonceProvider } from "@/contexts/CspNonceContext";
import { PostHogPageView } from "@/components/PostHogProvider";
import { AuthSessionBridge } from "@/components/auth/AuthSessionBridge";
import { AccountScopeSync } from "@/components/auth/AccountScopeSync";
import type { Locale } from "@/lib/i18n/messages";
import type { MessageDictionary } from "@/lib/i18n/client-messages";
import dynamic from "next/dynamic";
import { keepLoading } from "@/lib/recovery/keepLoading";
import { SEASON_3_ENABLED } from "@/lib/config";

/** Season 3 reward sheet after results; not loaded at all while Season 3 is off. */
const RewardSheetHost = SEASON_3_ENABLED
  ? dynamic(() => keepLoading(() => import("@/features/rewards/RewardSheetHost")).then((module) => module.RewardSheetHost), { ssr: false })
  : null;

/** Season 3 unlock moments from the server's feed (idle screens and after results); absent while Season 3 is off. */
const UnlockHost = SEASON_3_ENABLED
  ? dynamic(() => keepLoading(() => import("@/features/unlock/UnlockHost")).then((module) => module.UnlockHost), { ssr: false })
  : null;

export type ProvidersProps = {
  children: React.ReactNode;
  initialLocale?: Locale;
  initialMessages?: MessageDictionary;
  geoCountry?: string | null;
  cspNonce?: string;
};

export function Providers({ children, initialLocale, initialMessages, geoCountry, cspNonce }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} nonce={cspNonce}>
        <LocaleProvider initialLocale={initialLocale} initialMessages={initialMessages} geoCountry={geoCountry}>
          <CspNonceProvider nonce={cspNonce}>
            <PlayerProvider>
              <AuthSessionBridge />
              {SEASON_3_ENABLED && <AccountScopeSync />}
              <PostHogPageView />
              {children}
              <Toaster />
              {RewardSheetHost && <RewardSheetHost />}
              {UnlockHost && <UnlockHost />}
            </PlayerProvider>
          </CspNonceProvider>
        </LocaleProvider>
      </ThemeProvider>
      {process.env.NODE_ENV === "development" ? (
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
      ) : null}
    </QueryClientProvider>
  );
}
