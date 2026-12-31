import type { NextConfig } from "next";
import { partnerHostPattern } from "./src/features/partner/partnerHosts";
import { OWN_PICTURE_HOSTS } from "./src/lib/images/pictureHosts";
import { ADS_SITE_PREFIX, adsHostPattern } from "./src/features/ads-site/adsHosts";
import { limitClientInitialRequests, startupRequestLimitEnabled } from "./scripts/lib/initial-request-limit";
import { deferredShellChromeEnabled, optimizeWordShellStartup } from "./scripts/lib/deferred-shell-chrome";
import { buildAvatarAssetCache } from "./scripts/lib/avatar-asset-cache";

const avatarAssetHeaders = buildAvatarAssetCache(process.cwd());

// Only the canonical production deployment should be indexable. Vercel
// sets VERCEL_ENV at build time — "production" on quizball.io, "preview"
// on branch deploys, "development" locally. Any other value (including
// missing) gets noindex headers.
const IS_PRODUCTION_DEPLOYMENT = process.env.VERCEL_ENV === "production";

const SECURITY_HEADERS = [
  // CSP is generated in middleware so scripts can use a per-request nonce.
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin-allow-popups",
  },
  {
    key: "Cross-Origin-Resource-Policy",
    value: "same-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

// Partner hosts are embedded by the partner (CSP frame-ancestors, set in middleware from the same host list).
// Every other host keeps DENY, so the two headers can never disagree about who may frame a page.
// The game previews (/demos, /dev/games, /dev/studio) are left to the CSP alone: on staging the middleware lets HQ frame them,
// everywhere else it answers 404 with frame-ancestors 'none'. So are the games on the Ads home page (/live-game), which
// only that site itself may frame. X-Frame-Options has no way to name an allowed site.
const QUIZBALL_HOST_RULE = {
  source: "/:path*",
  missing: [{ type: "host" as const, value: partnerHostPattern() }],
  headers: [{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }],
};
const QUIZBALL_NO_FRAMING_RULE = {
  // Local development also leaves the Quiz Match storyboard (/dev/quiz-match) to the CSP, so it can frame its own pages.
  source: process.env.NODE_ENV === "development" ? "/((?!demos(?:/|$)|dev/(?:games|studio)(?:/|$)|(?:ads-site/)?live-game/|dev/quiz-match(?:/|$)).*)" : "/((?!demos(?:/|$)|dev/(?:games|studio)(?:/|$)|(?:ads-site/)?live-game/).*)",
  missing: [{ type: "host" as const, value: partnerHostPattern() }],
  // Local development: our own dev pages (/dev/devices) may frame the app.
  headers: [{ key: "X-Frame-Options", value: process.env.NODE_ENV === "development" ? "SAMEORIGIN" : "DENY" }],
};

// The partner launch URL carries a one-time token; no request from that page may repeat it in a Referer.
const PARTNER_HOST_RULE = {
  source: "/:path*",
  has: [{ type: "host" as const, value: partnerHostPattern() }],
  headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
};

const nextConfig: NextConfig = {
  // `next dev` would write its own text into AGENTS.md (agentRules, agentUpgrade); in the Game Studio's read-only copy
  // that ended the server.
  agentRules: false,
  // Next inlines a NEXT_PUBLIC_ variable only when it is set. This one is inlined unset too, so the bundler can drop
  // the hidden game's page texts (src/lib/seo/season3-game-pages.ts).
  env: { NEXT_PUBLIC_S3_FOOTBALL_CHESS: process.env.NEXT_PUBLIC_S3_FOOTBALL_CHESS ?? "" },
  // A Game Studio copy shows the games in HQ: no developer badge on them.
  ...(process.env.STUDIO_COPY ? { devIndicators: false as const } : {}),
  // Off everywhere: with source maps the Season 3 app no longer builds within Vercel's 8 GB (production OOM 2026-12-21).
  productionBrowserSourceMaps: false,
  // A custom webpack hook (the staging experiments below) turns Next's separate build worker off by default, so the
  // client, server and edge compiles share one heap: the Season 3 app no longer fits in it (staging OOM 2026-12-11).
  experimental: {
    agentUpgrade: false,
    ...(startupRequestLimitEnabled(process.env) || deferredShellChromeEnabled(process.env) ? { webpackBuildWorker: true } : {}),
  },
  // Staging-preview-only, explicit build-time opt-in. Roll back by unsetting the flag
  // and rebuilding staging, or by reverting this isolated change. Main is inert.
  ...(startupRequestLimitEnabled(process.env) ? {
    webpack: (config, options) => limitClientInitialRequests(config, options),
  } : {}),
  // Select only the word route's isolated client entry. Default hub/app bundles
  // keep the original static widgets; flag-off selects that same original entry.
  ...(deferredShellChromeEnabled(process.env) ? {
    webpack: (config, options) => optimizeWordShellStartup(config, options, process.cwd()),
  } : {}),
  images: {
    // Local CMS previews read artwork from the local Supabase Storage service.
    // Keep private-IP image fetching disabled everywhere except development.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    // The CDN keeps one copy per picture, so every browser must be able to read it.
    formats: ["image/webp"],
    // Local assets may carry a cache-busting query (e.g. /assets/coin-1.png?v=2
    // after an in-place asset regeneration). Omitting `search` allows any query.
    localPatterns: [{ pathname: "/**" }],
    // Whitelist the explicit qualities used by remote images and the
    // performance-sensitive campaign quiz hero.
    qualities: [60, 70, 75, 90],
    // Next defaults to 60s, so the optimizer re-fetched origin constantly even
    // for art that never changes. Question/category images are effectively
    // content-addressed (a replacement gets a new object path), so a long TTL
    // is safe and keeps optimizer cache misses — each one an origin pull — rare.
    minimumCacheTTL: 31536000,
    remotePatterns: [
      ...(process.env.NODE_ENV === "development"
        ? [
            {
              protocol: "http" as const,
              hostname: "127.0.0.1",
              port: "54321",
              pathname: "/storage/v1/object/public/**",
            },
            {
              protocol: "http" as const,
              hostname: "127.0.0.1",
              port: "54321",
              pathname: "/storage/v1/render/image/public/**",
            },
          ]
        : []),
      // Named projects, not *.supabase.co: anyone can open a project there and feed the optimizer their own files.
      ...OWN_PICTURE_HOSTS.flatMap((hostname) => [
        {
          // Own Supabase storage (question/category images) — lets the
          // optimizer resize the stored 1440×1080 PNGs down to card size.
          // Still needed: oversized sources bypass the transform endpoint and
          // are fetched raw (see lib/images/remoteImage.ts).
          protocol: "https" as const,
          hostname,
          pathname: "/storage/v1/object/public/**",
        },
        {
          // Supabase's image-transform endpoint, which lib/images/remoteImage.ts
          // rewrites public object URLs to: the optimizer fetches a resized WebP
          // (6.9 MB original -> 53 KB, measured 2026-09-04) instead of the full
          // stored PNG, and the response carries the object's real cache-control
          // rather than the `no-cache` /object/public/ always returns.
          protocol: "https" as const,
          hostname,
          pathname: "/storage/v1/render/image/public/**",
        },
      ]),
      {
        protocol: "https",
        hostname: "api.dicebear.com",
      },
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "randomuser.me",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
      {
        protocol: "https",
        hostname: "robohash.org",
      },
      {
        protocol: "https",
        hostname: "flagcdn.com",
      },
    ],
  },
  async rewrites() {
    // QuizBall Ads has its own robots.txt and sitemap. Dotted paths skip the middleware, so the host rule lives here.
    const adsHost = [{ type: "host" as const, value: adsHostPattern() }];
    return {
      beforeFiles: [
        { source: "/robots.txt", has: adsHost, destination: `${ADS_SITE_PREFIX}/robots.txt` },
        { source: "/sitemap.xml", has: adsHost, destination: `${ADS_SITE_PREFIX}/sitemap.xml` },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    // Brand images are embedded by email clients and other sites: the site-wide same-origin CORP would block them.
    // Listed after the site-wide rule, so this value wins for these paths.
    const brandAssets = { source: "/assets/brand/:path*", headers: [{ key: "Cross-Origin-Resource-Policy", value: "cross-origin" }] };
    // Generated content-addressed assets. The source images/fonts remain unchanged;
    // regenerated bytes get new URLs, so cached visitors cannot receive stale art.
    const criticalAssets = ["/assets/fonts/poppins/:path*", "/assets/demos/word-heroes/:path*", "/assets/backgrounds/:path*", "/buscaminas/v1/p/:portrait(\\d+).webp"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }));
    const fontLicense = { source: "/assets/fonts/poppins/LICENSE.txt", headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }] };
    // Vercel's default for public files (max-age=0) makes every page view re-ask
    // for each image and sound, and each 304 is a billed CDN request. These files
    // are replaced by new names or a ?v= bump, not edited in place. Listed before
    // the immutable rules so those still win; store art keeps its own versioning.
    // 3D models are left out: a .gltf and the .bin it references are rebuilt
    // under the same names and must never be cached apart.
    const dailyCachedAssets = ["/assets/:path((?!store/)(?!.*\\.(?:gltf|bin|glb)$).*)", "/sounds/:path*", "/clubs/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
    }));
    // Images go through /_next/image, whose shared cache reports an Age of weeks,
    // so a day-long max-age is already stale on arrival and every view
    // revalidates. CI rejects in-place edits to these files
    // (scripts/check-immutable-assets.mjs): changed art needs a new file name.
    const immutableAssetImages = {
      source: "/assets/:path((?!store/).*\\.(?:png|webp|avif|jpe?g|svg|gif))",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    };
    // Block preview/branch deploys from search indexes even for
    // non-HTML responses (sitemap.xml, JSON, etc.).
    if (IS_PRODUCTION_DEPLOYMENT) {
      return [
        {
          source: "/:path*",
          headers: SECURITY_HEADERS,
        },
        QUIZBALL_HOST_RULE,
        QUIZBALL_NO_FRAMING_RULE,
        PARTNER_HOST_RULE,
        brandAssets,
        ...dailyCachedAssets,
        immutableAssetImages,
        ...criticalAssets,
        ...avatarAssetHeaders,
        fontLicense,
      ];
    }
    return [
      {
        source: "/:path*",
        headers: [
          ...SECURITY_HEADERS,
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      QUIZBALL_HOST_RULE,
      QUIZBALL_NO_FRAMING_RULE,
      PARTNER_HOST_RULE,
      brandAssets,
      ...dailyCachedAssets,
      immutableAssetImages,
      ...criticalAssets,
      ...avatarAssetHeaders,
      fontLicense,
    ];
  },
};

export default nextConfig;
