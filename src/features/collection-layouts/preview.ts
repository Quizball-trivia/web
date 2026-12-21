import { SEASON_3_ENABLED } from "@/lib/config";

/**
 * Local preview of the Collection layouts inside the real profile (owner 12-02: "where will these options open"):
 * `/profile?tab=collection&collectionLayout=d|a`, a floating switcher, and the full "All collectibles" page they link
 * to. Season 3 flag on and non-production builds only; without the param the profile keeps today's Collection tab.
 */
export const COLLECTION_LAYOUT_PREVIEW = SEASON_3_ENABLED && process.env.NODE_ENV !== "production";

export const TAB_LAYOUTS = [
  { id: "d", name: "Bento", line: "Summary tiles + See all" },
  { id: "a", name: "Trophy shelf", line: "Showcase first + See all" },
] as const;
export type TabLayout = (typeof TAB_LAYOUTS)[number]["id"];

/** Owner 12-04: Trophy shelf is the Collection tab (Season 3 flag). Dev builds can still try another via the param. */
export const asTabLayout = (v: string | null | undefined): TabLayout | null =>
  COLLECTION_LAYOUT_PREVIEW && TAB_LAYOUTS.some((l) => l.id === v) ? (v as TabLayout) : SEASON_3_ENABLED ? "a" : null;

/** Groups the full page can open on: an item slot, honours, the sticker album or a way to earn. */
export type Group = string;

/** The full "All collectibles" page for a profile (self when `owner` is empty), optionally opened on one group. */
export function allHref(layout: TabLayout, owner: string | null, group?: Group, view?: "type" | "source", filter?: "locked"): string {
  const q = new URLSearchParams(layout === "a" ? {} : { collectionLayout: layout });
  if (owner) q.set("owner", owner);
  if (group) q.set("group", group);
  if (view) q.set("view", view);
  if (filter) q.set("filter", filter);
  return `/collection?${q.toString()}`;
}

/** Back to the profile's Collection tab with the same layout. */
export function profileHref(layout: TabLayout, owner: string | null): string {
  return `${owner ? `/profile/${owner}` : "/profile"}?tab=collection${layout === "a" ? "" : `&collectionLayout=${layout}`}`;
}
