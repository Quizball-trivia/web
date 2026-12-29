"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { lazy, useState } from "react";
import type { Locale } from "@/lib/i18n/messages";
import type { MessageDictionary } from "@/lib/i18n/client-messages";
import type { PartnerSlug } from "@/features/partner/partnerHosts";
import { SeoProviders } from "./seo-providers";
import { isLightweightSeoRoute } from "@/lib/seo/lightweight-routes";
import { isAdsSitePath } from "@/features/ads-site/adsHosts";

// Keep the shell split from SEO routes without a server-only next/dynamic
// preload sibling. The first client render must use the same tree for useId.
const FullProviders = lazy(() =>
  import("./providers").then(({ Providers }) => ({ default: Providers })),
);

const PartnerProviders = dynamic(() =>
  import("@/features/partner/PartnerProviders").then((module) => module.PartnerProviders),
);

// Direct imports in each entry keep unrelated locale assets out of startup.
// All entries use the same Providers/contexts, never a separate auth tree.
const LocaleAssetProviders = {
  es: lazy(() => import("./locale-asset-providers.es").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
  tr: lazy(() => import("./locale-asset-providers.tr").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
  ka: lazy(() => import("./locale-asset-providers.ka").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
  ru: lazy(() => import("./locale-asset-providers.ru").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
  pt: lazy(() => import("./locale-asset-providers.pt").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
  de: lazy(() => import("./locale-asset-providers.de").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
  fr: lazy(() => import("./locale-asset-providers.fr").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
  el: lazy(() => import("./locale-asset-providers.el").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
  it: lazy(() => import("./locale-asset-providers.it").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
  id: lazy(() => import("./locale-asset-providers.id").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
  ar: lazy(() => import("./locale-asset-providers.ar").then(({ LocaleAssetProviders }) => ({ default: LocaleAssetProviders }))),
};

type RouteProvidersProps = {
  children: React.ReactNode;
  /** Set from the request host; partner hosts get their own tree with no Quizball auth, player or analytics. */
  partner?: PartnerSlug | null;
  /** Set from the request host or path: QuizBall Ads brings its own providers (src/app/ads-site/layout.tsx). */
  adsSite?: boolean;
  isSeoRoute: boolean;
  initialLocale?: Locale;
  initialMessages?: MessageDictionary;
  /** Server-controlled, staging-only experiment; defaults to the original delivery. */
  localeAssetSeed?: boolean;
  geoCountry?: string | null;
  cspNonce?: string;
};

export function RouteProviders({
  children,
  partner,
  adsSite = false,
  isSeoRoute,
  initialLocale,
  initialMessages,
  localeAssetSeed = false,
  geoCountry,
  cspNonce,
}: RouteProvidersProps) {
  const pathname = usePathname();
  // Unconditional hook, including partner/SEO branches. A URL language change
  // must not change the component type and reset queries, sessions or tracking.
  const [entryLocale] = useState(() => localeAssetSeed && initialLocale && initialLocale !== "en" ? initialLocale : null);

  if (partner) {
    return <PartnerProviders cspNonce={cspNonce}>{children}</PartnerProviders>;
  }

  // The advertiser site: no player session, sockets, analytics or toasts. On its own host the path carries no
  // prefix, so the host decides; on a player host (development, staging) the prefix does.
  if (adsSite || isAdsSitePath(pathname ?? "")) {
    return <>{children}</>;
  }

  // Root layouts persist during App Router navigation. The server prop only
  // describes the first document request, so relying on it after leaving an
  // SEO page can render the signup screen without QueryClientProvider.
  const isCurrentSeoRoute = pathname
    ? isLightweightSeoRoute(pathname)
    : isSeoRoute;

  if (isCurrentSeoRoute) {
    return <SeoProviders>{children}</SeoProviders>;
  }

  // The games playground renders game components from fixtures: no auth, profile, socket or analytics providers.
  // That holds wherever it is served (local development and staging; the middleware answers 404 everywhere else),
  // so a tester's saved staging session is never loaded into it.
  if (/^\/(?:dev\/games|dev\/studio|concept)(\/|$)/.test(pathname ?? "")) {
    return <>{children}</>;
  }

  const SelectedProviders = entryLocale ? LocaleAssetProviders[entryLocale] : FullProviders;
  return (
    <SelectedProviders
      initialLocale={initialLocale}
      initialMessages={initialMessages}
      geoCountry={geoCountry}
      cspNonce={cspNonce}
    >
      {children}
    </SelectedProviders>
  );
}
