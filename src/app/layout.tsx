import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "../styles/poppins.css";
import { RouteProviders } from "./route-providers";
import {
  SITE_URL,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_DESCRIPTION,
  SITE_ICON_PATH,
  SITE_OG_IMAGE_ALT,
  SITE_OG_IMAGE_PATH,
  IS_PRODUCTION_DEPLOYMENT,
} from "@/lib/seo/site";
import { HTML_LANG, explicitLocaleFromPathname, localeFromPathname } from "@/lib/i18n/locale";
import { dictionaries } from "@/lib/i18n/dictionaries";
import {
  buildSiteStructuredData,
  serializeJsonLd,
} from "@/lib/seo/structured-data";
import { partnerFromHost } from "@/features/partner/partnerHosts";
import { isAdsHost, isAdsSitePath } from "@/features/ads-site/adsHosts";
import { PARTNER_LAUNCH_CAPTURE_SCRIPT } from "@/features/partner/partnerLaunchToken";
import "../styles/globals.css";
import { isLightweightSeoRoute } from "@/lib/seo/lightweight-routes";
import { GoogleAnalyticsConsent } from "@/features/analytics/GoogleAnalyticsConsent";
import { googleAnalyticsId } from "@/lib/analytics/google-analytics";
import { WordGameFontPreloads } from "./word-game-font-preloads";
import { startupLocaleAssetSeedEnabled } from "../../scripts/lib/initial-request-limit";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "games",
  // Only the production deployment (quizball.io) should be indexed.
  // Preview/branch deployments at *.vercel.app emit noindex so Google
  // doesn't surface them as duplicate content.
  robots: IS_PRODUCTION_DEPLOYMENT
    ? {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      }
    : {
        index: false,
        follow: false,
      },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    locale: "en_GB",
    alternateLocale: ["ka_GE"],
    images: [
      {
        url: SITE_OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: SITE_OG_IMAGE_ALT,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: [SITE_OG_IMAGE_PATH],
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: SITE_ICON_PATH,
  },
  // Google Search Console / OAuth brand verification. Next.js renders
  // this as `<meta name="google-site-verification" content="..." />`
  // inside <head> on every page — Search Console only checks the home
  // page, but rendering it everywhere is harmless and keeps the tag in
  // place if someone later moves the index route.
  //
  // Don't remove this even after verification succeeds — Google
  // re-checks periodically and will revoke verification if the tag
  // disappears.
  verification: {
    google: "2ELGPt8HCqKUoe3dQWvBicT93KE2GYGfrAUaTLWk2m4",
  },
  other: {
    "google-adsense-account": "ca-pub-8572537761531435",
  },
};

export const viewport: Viewport = {
  themeColor: "#1645FF",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Derive <html lang> from URL so /ka/* routes get lang="ka" server-side
  // without forcing the entire app under [locale]. middleware.ts sets
  // x-pathname so we can read it here (Next doesn't expose the request URL
  // to the root layout otherwise).
  const headerList = await headers();
  const pathname = headerList.get("x-pathname") ?? "/";
  const cspNonce = headerList.get("x-nonce") ?? undefined;
  const locale = localeFromPathname(pathname);
  // Only URL-prefixed marketing/legal routes should seed the client locale.
  // App routes like /store and /play must hydrate from saved user choice.
  const explicitLocale = explicitLocaleFromPathname(pathname);
  // IP country (set by Vercel's edge). Threaded to the locale provider as a
  // geo signal so first-time visitors in Georgia default to Georgian — without
  // overriding a saved choice, account preference, or explicit URL locale.
  const geoCountry = headerList.get("x-vercel-ip-country");
  // Host decides the provider tree: a partner host never changes during client navigation (another origin).
  const partner = partnerFromHost(headerList.get("host"));
  // QuizBall Ads (adsmanager.quizball.io) is a separate site for companies: none of the player providers, scripts or banners.
  const adsSite = isAdsHost(headerList.get("host")) || isAdsSitePath(pathname);
  const isSeoRoute = isLightweightSeoRoute(pathname);
  const localeAssetSeed = startupLocaleAssetSeedEnabled(process.env);

  return (
    <html lang={HTML_LANG[locale]} dir={locale === "ar" ? "rtl" : "ltr"} className="dark" suppressHydrationWarning>
      <body
        className="antialiased"
        style={{ fontFamily: "'Poppins', sans-serif" }}
        suppressHydrationWarning
      >
        {partner && (
          // First in <body>: inline scripts run in document order, and Next cannot build its router state (which
          // copies window.location) before the later __next_f payload scripts have run.
          <script
            id="partner-launch-capture"
            nonce={cspNonce}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: PARTNER_LAUNCH_CAPTURE_SCRIPT }}
          />
        )}
        {!adsSite && <WordGameFontPreloads initialPathname={pathname} />}
        {/* JSON-LD in <body> not <head> to avoid hydration collision with Messenger's pcm.js injection. */}
        {!partner && !adsSite && (
          <script
            nonce={cspNonce}
            type="application/ld+json"
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildSiteStructuredData()) }}
          />
        )}
        <RouteProviders
          partner={partner}
          adsSite={adsSite}
          isSeoRoute={isSeoRoute}
          initialLocale={explicitLocale}
          initialMessages={!localeAssetSeed && !partner && !isSeoRoute && explicitLocale && explicitLocale !== "en" ? dictionaries[explicitLocale] : undefined}
          localeAssetSeed={localeAssetSeed}
          geoCountry={geoCountry}
          cspNonce={cspNonce}
        >
          {children}
        </RouteProviders>
        {!partner && !adsSite && googleAnalyticsId(headerList.get("host")) && <GoogleAnalyticsConsent />}
      </body>
    </html>
  );
}
