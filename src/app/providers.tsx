"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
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
import { AccountKinds } from "@/features/account-kinds/AccountKinds";
import type { Locale } from "@/lib/i18n/messages";
import type { MessageDictionary } from "@/lib/i18n/client-messages";
import dynamic from "next/dynamic";
import { keepLoading } from "@/lib/recovery/keepLoading";
import { SEASON_3_ENABLED } from "@/lib/config";
import { openedPage } from "@/lib/realtime/pageReload";

/** Season 3 streak animation after a result; not loaded at all while Season 3 is off. */
const RewardSheetHost = SEASON_3_ENABLED
  ? dynamic(() => keepLoading(() => import("@/features/rewards/RewardSheetHost")).then((module) => module.RewardSheetHost), { ssr: false })
  : null;

function OpenedPage() {
  const pathname = usePathname();
  useEffect(() => openedPage(window.location.pathname), [pathname]);
  return null;
}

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
              <OpenedPage />
              <AuthSessionBridge />
              {SEASON_3_ENABLED && <AccountScopeSync />}
              <AccountKinds />
              <PostHogPageView />
              {children}
              <Toaster />
              {RewardSheetHost && <RewardSheetHost />}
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
