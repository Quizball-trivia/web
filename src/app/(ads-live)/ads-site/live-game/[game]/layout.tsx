import "@/styles/application-utilities.css";

/**
 * Outside the Ads site's own layout on purpose (src/app/ads-site/layout.tsx): this page is a game in a frame, with the
 * game's styles and none of the site's.
 */
export default function LiveGameLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
