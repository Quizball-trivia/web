import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Instrument_Sans } from "next/font/google";
import { AdsProviders } from "@/features/ads-site/AdsProviders";
import { ADS_DESCRIPTION, ADS_SITE_NAME, adsRequest } from "@/features/ads-site/metadata";
import "@/features/ads-site/styles/ads-site.css";

// The site's own type: Barlow Condensed for display, Instrument Sans for text. The wordmark and the game mock-ups use
// the Poppins the app already serves (src/styles/poppins.css).
const display = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["600", "700"], variable: "--qba-font-display", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--qba-font-body", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const request = await adsRequest();
  return {
    metadataBase: new URL(request.origin),
    title: { default: ADS_SITE_NAME, template: `%s · ${ADS_SITE_NAME}` },
    description: ADS_DESCRIPTION,
    applicationName: ADS_SITE_NAME,
    category: "advertising",
    robots: request.indexable ? { index: true, follow: true } : { index: false, follow: false },
    // Nothing of the player site's verification or ad-network tags belongs on this host.
    verification: {},
    // An empty value drops the tag the root layout sets for the player site.
    other: { "google-adsense-account": "" },
  };
}

export const viewport: Viewport = { themeColor: "#0b1430", colorScheme: "light", width: "device-width", initialScale: 1 };

/**
 * QuizBall Ads (adsmanager.quizball.io): the site companies use to book sponsor placements. The app has one root layout,
 * so this layout is the site's own frame inside it: the root skips every player provider, script and banner for
 * these routes (src/app/layout.tsx, route-providers.tsx) and all styling here is scoped to `.qba`.
 */
export default async function AdsSiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const request = await adsRequest();
  return (
    <div className={`qba ${display.variable} ${body.variable}`}>
      <a className="skip" href="#main">Skip to the content</a>
      <AdsProviders base={request.base} staging={request.staging}>{children}</AdsProviders>
    </div>
  );
}
