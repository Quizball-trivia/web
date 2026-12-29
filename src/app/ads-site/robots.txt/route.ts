import { IS_PRODUCTION_DEPLOYMENT } from "@/lib/seo/site";
import { ADS_PRODUCTION_ORIGIN, isAdsHost, isAdsStagingHost } from "@/features/ads-site/adsHosts";

/** robots.txt of the advertiser site (next.config rewrites /robots.txt to here on the ads hosts). */
export function GET(request: Request) {
  const host = request.headers.get("host");
  const indexable = IS_PRODUCTION_DEPLOYMENT && isAdsHost(host) && !isAdsStagingHost(host);
  const body = indexable
    ? `User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /signin\nDisallow: /join\nDisallow: /for/\n\nSitemap: ${ADS_PRODUCTION_ORIGIN}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
