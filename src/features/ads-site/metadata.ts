import type { Metadata } from "next";
import { headers } from "next/headers";
import { IS_PRODUCTION_DEPLOYMENT, SITE_OG_IMAGE_PATH } from "@/lib/seo/site";
import { ADS_PRODUCTION_ORIGIN, ADS_STAGING_ORIGIN, adsBasePath, isAdsHost, isAdsStagingHost } from "./adsHosts";

export const ADS_SITE_NAME = "QuizBall Ads";
export const ADS_DESCRIPTION =
  "Book sponsor placements in QuizBall, the football trivia game played in a 3D stadium: stadium boards, matchmaking screen, full-time card and more. A public price per 1,000 viewable impressions by country, a budget you set, a preview of your brand on the real boards, and a report of what was counted and spent.";

export type AdsRequest = { base: string; staging: boolean; origin: string; indexable: boolean };

/** What this request's host means for links, canonical addresses and indexing. */
export async function adsRequest(): Promise<AdsRequest> {
  const host = (await headers()).get("host");
  const staging = isAdsStagingHost(host);
  return {
    base: adsBasePath(host),
    staging,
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
    title: { absolute: page.path === "/" ? `${ADS_SITE_NAME}: your brand on the boards of a football game` : `${page.title} · ${ADS_SITE_NAME}` },
    description,
    alternates: { canonical: url },
    robots: index ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website", siteName: ADS_SITE_NAME, title: page.title, description, url, locale: "en_GB",
      images: [{ url: `${ADS_PRODUCTION_ORIGIN}${SITE_OG_IMAGE_PATH}`, width: 1200, height: 630, alt: "QuizBall, the football trivia game" }],
    },
    twitter: { card: "summary_large_image", title: page.title, description, images: [`${ADS_PRODUCTION_ORIGIN}${SITE_OG_IMAGE_PATH}`] },
  };
}

export const PUBLIC_PATHS = ["/", "/placements", "/how-we-count", "/custom"];
