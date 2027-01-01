// No imports: the middleware, the root layout and instrumentation-client.ts load this file too.

/** Internal route prefix the QuizBall Ads hosts are rewritten to. */
export const ADS_SITE_PREFIX = "/ads-site";

export const ADS_PRODUCTION_ORIGIN = "https://adsmanager.quizball.io";
export const ADS_STAGING_ORIGIN = "https://staging-adsmanager.quizball.io";

const ADS_HOSTNAMES = new Set(["adsmanager.quizball.io", "staging-adsmanager.quizball.io"]);
const LOCAL_ADS_HOSTNAMES = new Set(["adsmanager.localhost"]);

function hostnameOf(host: string | null | undefined): string {
  return host?.trim().toLowerCase().replace(/:\d+$/, "") ?? "";
}

/** True when this Host header is one of the QuizBall Ads hosts (advertiser site, not the player site). */
export function isAdsHost(host: string | null | undefined, nodeEnv = process.env.NODE_ENV): boolean {
  const hostname = hostnameOf(host);
  if (!hostname) return false;
  return ADS_HOSTNAMES.has(hostname) || (nodeEnv === "development" && LOCAL_ADS_HOSTNAMES.has(hostname));
}

export function isAdsStagingHost(host: string | null | undefined): boolean {
  return hostnameOf(host) === "staging-adsmanager.quizball.io";
}

export function isAdsSitePath(pathname: string): boolean {
  return pathname === ADS_SITE_PREFIX || pathname.startsWith(`${ADS_SITE_PREFIX}/`);
}

/** The pages the Ads home page shows in a frame (a game with the visitor's brand on its boards): only the site itself may. */
export function isAdsLiveGame(pathname: string, host: string | null | undefined): boolean {
  return pathname.startsWith(`${ADS_SITE_PREFIX}/live-game/`) || (isAdsHost(host) && pathname.startsWith("/live-game/"));
}

/**
 * The prefix is reachable directly (http://localhost:3000/ads-site) everywhere except the production deployment,
 * where the site lives only on its own host. Staging keeps its password in front of it.
 */
export function adsPrefixIsPublic(vercelEnv = process.env.VERCEL_ENV): boolean {
  return vercelEnv !== "production";
}

/** Path the browser shows for an internal ads path: no prefix on an ads host, the prefix everywhere else. */
export function adsBasePath(host: string | null | undefined): string {
  return isAdsHost(host) ? "" : ADS_SITE_PREFIX;
}

/** Regex for next.config `has` host conditions; must select exactly the hosts `isAdsHost` accepts. */
export function adsHostPattern(nodeEnv = process.env.NODE_ENV): string {
  const names = [...ADS_HOSTNAMES, ...(nodeEnv === "development" ? LOCAL_ADS_HOSTNAMES : [])];
  return `(?:${names.map((hostname) => hostname.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`;
}
