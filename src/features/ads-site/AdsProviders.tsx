"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AdsApiError } from "./api/adsApi";
import { AdsSiteProvider } from "./context";
import { AdsSessionProvider } from "./session";

/**
 * The advertiser site's whole provider tree. Deliberately none of the player app's: no player profile, sockets,
 * analytics, consent banner or service worker.
 */
export function AdsProviders({ base, staging, company, children }: { base: string; staging: boolean; company: string; children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // A 4xx answer is final; retry only when the API could not be reached or failed.
        retry: (failures, error) => !(error instanceof AdsApiError && error.status >= 400 && error.status < 500) && failures < 1,
      },
    },
  }));
  return (
    <QueryClientProvider client={queryClient}>
      <AdsSiteProvider base={base} staging={staging} company={company}>
        <AdsSessionProvider>{children}</AdsSessionProvider>
      </AdsSiteProvider>
    </QueryClientProvider>
  );
}
