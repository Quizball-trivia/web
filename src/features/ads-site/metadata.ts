import type { Metadata } from "next";
import { headers } from "next/headers";
import { IS_PRODUCTION_DEPLOYMENT } from "@/lib/seo/site";
import { ADS_PRODUCTION_ORIGIN, ADS_STAGING_ORIGIN, adsBasePath, isAdsHost, isAdsStagingHost } from "./adsHosts";

export const ADS_SITE_NAME = "QuizBall Ads";
/** What a shared link shows in an email or a chat: the stadium boards, not the player game. */
const ADS_OG_IMAGE_PATH = "/assets/ads-site/og.jpg";
export const ADS_DESCRIPTION =
  "Book sponsor placements in QuizBall, the football trivia game played in a 3D stadium: stadium boards, matchmaking screen, full-time card and more. Public prices per 1,000 viewable impressions by country, one budget you set, a live preview on the stadium boards and a full report.";

export type AdsRequest = { base: string; staging: boolean; origin: string; indexable: boolean; company: string };

/** The company behind the site: Quizball LLC for visitors in Georgia, Quizball Inc. everywhere else (and when the country is unknown). */
export const companyFor = (country: string | null | undefined): string => (country?.trim().toUpperCase() === "GE" ? "Quizball LLC" : "Quizball Inc.");

/** What this request's host means for links, canonical addresses and indexing. */
export async function adsRequest(): Promise<AdsRequest> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  const staging = isAdsStagingHost(host);
  return {
    base: adsBasePath(host),
    staging,
    company: companyFor(requestHeaders.get("x-vercel-ip-country")),
    origin: staging ? ADS_STAGING_ORIGIN : ADS_PRODUCTION_ORIGIN,
    // Only adsmanager.quizball.io on the production deployment belongs in a search index.
    indexable: IS_PRODUCTION_DEPLOYMENT && isAdsHost(host) && !staging,
  };
}

/** Title, description, canonical address and Open Graph for one page of the advertiser site. */
export async function adsMetadata(page: { title: string; description?: string; path: string; index?: boolean }): Promise<Metadata> {
  const request = await adsRequest();
  const description = page.description ?? ADS_DESCRIPTION;
  const url = `${request.origin}${page.path === "/" ? "" : page.path}`;
  const index = request.indexable && page.index !== false;
  return {
    title: { absolute: page.path === "/" ? `${ADS_SITE_NAME}: advertising inside the game` : `${page.title} · ${ADS_SITE_NAME}` },
    description,
    alternates: { canonical: url },
    robots: index ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website", siteName: ADS_SITE_NAME, title: page.title, description, url, locale: "en_GB",
      images: [{ url: `${ADS_PRODUCTION_ORIGIN}${ADS_OG_IMAGE_PATH}`, width: 1200, height: 630, alt: "QuizBall Ads: put your brand pitchside" }],
    },
    twitter: { card: "summary_large_image", title: page.title, description, images: [`${ADS_PRODUCTION_ORIGIN}${ADS_OG_IMAGE_PATH}`] },
  };
}

export const PUBLIC_PATHS = ["/", "/placements", "/how-we-count", "/custom"];
