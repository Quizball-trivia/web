"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { isProfileOff, useCollectionHead } from "./api";
import { OwnerClubContext } from "./ItemThumb";
import { AlbumStrip, usePlayerAlbum, type PlayerAlbum } from "./album";
import { COLLECTION_LAYOUT_PREVIEW, asTabLayout } from "@/features/collection-layouts/preview";
import { useHasNewUnlocks, useOpenCollectionRequest } from "@/features/unlock/newUnlocks";
import { NewDot } from "@/features/unlock/NewDot";

const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;

// Opened on demand: the profile's first paint carries neither.
const CollectionTab = dynamic(() => import("./CollectionTab").then((m) => m.CollectionTab), { ssr: false, loading: () => <TabSkeleton /> });
// Local preview of the candidate Collection layouts (`?collectionLayout=d|a`, dev builds with the Season 3 flag only).
const CollectionPreview = dynamic(() => import("@/features/collection-layouts/ProfileCollectionPreview").then((m) => m.ProfileCollectionPreview), { ssr: false, loading: () => <TabSkeleton /> });
const LayoutSwitcher = dynamic(() => import("@/features/collection-layouts/ProfileCollectionPreview").then((m) => m.LayoutSwitcher), { ssr: false });
const PlayStatsTab = dynamic(() => import("./PlayStatsTab").then((m) => m.PlayStatsTab), { ssr: false, loading: () => <TabSkeleton /> });

type Tab = "overview" | "collection" | "stats";
const TABS: readonly Tab[] = ["overview", "collection", "stats"];
const asTab = (v: string | null): Tab => (TABS as readonly string[]).includes(v ?? "") ? (v as Tab) : "overview";

function TabSkeleton() {
  return <div className="h-[280px] animate-pulse rounded-[16px] bg-white/[0.04]" />;
}

/**
 * Season 3 profile (changelog 4b27): Overview (today's profile) · Collection · Stats. `?tab=collection|stats` opens one. With the server's Season 3 profile off, only the Overview shows, as before.
 */
/** The profile's album and a way to the Collection's album (the Overview's strip reads it). */
interface ProfileTabsApi {
  album: PlayerAlbum | null;
  openAlbum: () => void;
}
const TabsContext = createContext<ProfileTabsApi>({ album: null, openAlbum: () => undefined });

/** The Overview's album strip (under the recent matches): only while the album is shown to this viewer. */
export function ProfileAlbumStrip() {
  const { album, openAlbum } = useContext(TabsContext);
  return album ? <AlbumStrip album={album} onOpen={openAlbum} /> : null;
}

export function ProfileTabs({ ownerId, ownerName, owner, ownerClub = null, ownerCountry = null, isSelf, overview }: {
  ownerId: string;
  ownerName: string;
  owner: AvatarCustomization | null;
  ownerClub?: string | null;
  ownerCountry?: string | null;
  isSelf: boolean;
  overview: ReactNode;
}) {
  const { t } = useLocale();
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>(() => asTab(params.get("tab")));
  const head = useCollectionHead(ownerId);
  const layout = asTabLayout(params.get("collectionLayout"));
  const albumData = usePlayerAlbum(ownerId, ownerCountry);
  const hasNew = useHasNewUnlocks() && isSelf;
  // A dotted Profile link tapped while this profile is already open: the URL changes but the tab is local state.
  useOpenCollectionRequest(isSelf, () => setTab("collection"));
  const off = head.isError && isProfileOff(head.error);
  if (off) return <div className="mt-6 lg:mt-8">{overview}</div>;

  const pick = (next: Tab) => {
    setTab(next);
    try {
      const url = new URL(window.location.href);
      if (next === "overview") url.searchParams.delete("tab");
      else url.searchParams.set("tab", next);
      window.history.replaceState(window.history.state, "", url);
    } catch {
      // The URL is a convenience (deep link); the tab works without it.
    }
  };

  // The header read refused (visibility changed): the Collection tab says so too, whatever it loaded before.
  const headDenied = head.data ? !head.data.visible : false;
  // The album follows the Collection's visibility.
  const album = head.data?.visible ? albumData : null;
  const openAlbum = () => {
    pick("collection");
    // Owner 12-04: land on the album itself. The shelf renders after its data loads, so wait for it (up to ~3 s).
    const started = performance.now();
    const seek = () => {
      const target = document.querySelector('[data-case="album"]') ?? document.querySelector("[data-collection-album]");
      if (target) target.scrollIntoView({ block: "start", behavior: "smooth" });
      else if (performance.now() - started < 3000) requestAnimationFrame(seek);
      else document.getElementById("profile-tabbtn-collection")?.scrollIntoView({ block: "start", behavior: "smooth" });
    };
    requestAnimationFrame(seek);
  };
  return (
    <TabsContext.Provider value={{ album, openAlbum }}>
    <OwnerClubContext.Provider value={ownerClub}>
      <div className="mt-6 flex gap-1 border-b border-white/10 lg:mt-8" role="tablist" aria-label={t("profileCollection.tabs.label")} data-profile-tabs>
        {TABS.map((id, i) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} aria-controls={tab === id ? `profile-tab-${id}` : undefined} id={`profile-tabbtn-${id}`}
            tabIndex={tab === id ? 0 : -1} onClick={() => pick(id)}
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!step) return;
              e.preventDefault();
              const next = TABS[(i + step + TABS.length) % TABS.length];
              pick(next);
              document.getElementById(`profile-tabbtn-${next}`)?.focus();
            }}
            data-profile-tab={id}
            className={cn("-mb-px min-h-11 min-w-0 border-b-2 px-2 py-2 text-[12px] [overflow-wrap:anywhere] sm:px-3.5 sm:text-[13px] uppercase transition-colors md:px-5 md:text-[14px]",
              tab === id ? "border-brand-yellow text-white" : "border-transparent text-white/55 hover:text-white")}
            style={H}>
            {t(`profileCollection.tabs.${id}`)}
            {id === "collection" && hasNew && <NewDot className="ml-1.5 inline-block align-middle" />}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`profile-tab-${tab}`} aria-labelledby={`profile-tabbtn-${tab}`} className="mt-5">
        {tab === "overview" && overview}
        {tab === "collection" && (layout && !headDenied
          ? <CollectionPreview layout={layout} owner={{ id: ownerId, name: ownerName, customization: owner, album, isSelf }} />
          : <CollectionTab ownerId={ownerId} ownerName={ownerName} owner={owner} isSelf={isSelf} summary={head.data?.summary} headDenied={headDenied ? head.data!.visibility : null} album={album} />)}
        {tab === "stats" && <PlayStatsTab ownerId={ownerId} ownerName={ownerName} />}
      </div>
      {COLLECTION_LAYOUT_PREVIEW && tab === "collection" && params.has("collectionLayout") && <LayoutSwitcher current={layout} />}
    </OwnerClubContext.Provider>
    </TabsContext.Provider>
  );
}
