import { ADS_PRODUCTION_ORIGIN } from "@/features/ads-site/adsHosts";
import { PUBLIC_PATHS } from "@/features/ads-site/metadata";

/** Sitemap of the advertiser site's public pages (next.config rewrites /sitemap.xml to here on the ads hosts). */
export function GET() {
  const urls = PUBLIC_PATHS.map((path) => `  <url><loc>${ADS_PRODUCTION_ORIGIN}${path === "/" ? "/" : path}</loc></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
