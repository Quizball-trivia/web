"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";

import type { PaniniPage, PaniniSticker } from "@/features/flair/proto/panini/data";
import type { PlayerAlbum } from "@/features/profile/season3/collection/album";
import { ItemSheet } from "@/features/profile/season3/collection/ItemSheet";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { useLayoutData, type LayoutData } from "./data";
import type { Collectible } from "./model";
import { OptionBento } from "./OptionBento";
import { OptionCabinet } from "./OptionCabinet";
import { TAB_LAYOUTS, type TabLayout } from "./preview";
import { SIM_LEVELS, useSimLevel, type SimLevel } from "./simulate";
import { LabContext, StickerSheet, Thing, litUp, useHow } from "./shared";

export interface PreviewOwner {
  id: string;
  name: string;
  customization: AvatarCustomization | null;
  album: PlayerAlbum | null;
  isSelf: boolean;
}

/** The layouts' context for one profile (whose items, tap = item sheet, stickers = sticker sheet). */
export function PreviewProvider({ layout, owner, children }: { layout: TabLayout; owner: PreviewOwner; children: (data: LayoutData) => ReactNode }) {
  const { t } = useLocale();
  const data = useLayoutData("live", { id: owner.id, name: owner.name, customization: owner.customization, album: owner.album });
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState<Collectible | null>(null);
  const [sticker, setSticker] = useState<{ page: PaniniPage; sticker: PaniniSticker } | null>(null);
  const ownerParam = owner.isSelf ? null : owner.id;
  const how = useHow();
  const lab = useMemo(() => ({
    data,
    owner: data.owner,
    active,
    setActive,
    open: (c: Collectible) => setOpen(c),
    openSticker: (page: PaniniPage, s: PaniniSticker) => setSticker({ page, sticker: s }),
    nav: { layout, owner: ownerParam },
  }), [data, active, layout, ownerParam]);
  if (data.retry) return (
    <div className="mx-auto my-4 max-w-lg rounded-xl bg-white/5 p-4 text-center font-poppins text-sm text-white" data-collection-state="failed">
      <p role="status">{t("profileCollection.collection.failed")}</p>
      <button type="button" className="mt-3 min-h-11 rounded-full bg-white/10 px-5 font-bold" onClick={data.retry}>
        {t("profileCollection.collection.retry")}
      </button>
    </div>
  );
  return (
    <LabContext.Provider value={lab}>
      {children(data)}
      <ItemSheet entry={open?.entry ?? null} owner={data.owner} isSelf={owner.isSelf} progress={open?.progress ?? null} how={open ? how(open, true) : null} compactPreview={open?.entry.kind === "title"}
        art={open?.entry.kind === "title" ? <span className="block size-[84px]"><Thing c={litUp(open)} sealSize={36} /></span> : null} onClose={() => setOpen(null)} />
      <StickerSheet value={sticker} album={data.album} onClose={() => setSticker(null)} />
    </LabContext.Provider>
  );
}

/** The Collection tab in one of the candidate layouts (local preview). */
export function ProfileCollectionPreview({ layout, owner }: { layout: TabLayout; owner: PreviewOwner }) {
  return (
    <PreviewProvider layout={layout} owner={owner}>
      {(data) => (
        <div data-collection-layout={layout} data-profile-collection>
          {data.loading ? <div className="h-[320px] animate-pulse rounded-[18px] bg-white/[0.04]" /> : layout === "a" ? <OptionCabinet /> : <OptionBento />}
        </div>
      )}
    </PreviewProvider>
  );
}

/**
 * Floating switcher (local preview only): today's tab or a candidate layout. Lives above
 * the phone's bottom nav.
 */
export function LayoutSwitcher({ current }: { current: TabLayout | null }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const pick = (id: TabLayout | null) => {
    const q = new URLSearchParams(params.toString());
    if (id) q.set("collectionLayout", id);
    else q.delete("collectionLayout");
    q.set("tab", "collection");
    router.replace(`${pathname}?${q.toString()}`, { scroll: false });
  };
  const opts: { id: TabLayout | null; label: string }[] = [{ id: null, label: "Today" }, ...TAB_LAYOUTS.map((l) => ({ id: l.id, label: `${l.id.toUpperCase()} · ${l.name}` }))];
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[84px] z-40 flex flex-col items-center gap-2 px-4 xl:bottom-5 xl:left-[256px]" data-layout-switcher>
      {current && <OwnSwitcher />}
      <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-[#0B171D]/95 p-1 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur [scrollbar-width:none]">
        <span className="shrink-0 pl-2.5 pr-1 font-poppins text-[10px] font-bold uppercase tracking-[0.14em] text-white/40">Preview</span>
        {opts.map((o) => (
          <button key={o.label} type="button" onClick={() => pick(o.id)} aria-pressed={current === o.id}
            className={cn("h-8 shrink-0 whitespace-nowrap rounded-full px-3 font-poppins text-[11.5px] font-bold transition-colors", current === o.id ? "bg-white text-surface-page" : "text-white/65 hover:text-white")}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Local preview: pretend the profile owns a share of everything (`?own=`), to see the layouts filled in. */
export function OwnSwitcher({ floating = false }: { floating?: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const sim = useSimLevel();
  const pick = (id: SimLevel | "real") => {
    const q = new URLSearchParams(params.toString());
    q.set("own", id);
    router.replace(`${pathname}?${q.toString()}`, { scroll: false });
  };
  const opts: { id: SimLevel | "real"; label: string }[] = [{ id: "real", label: "Real" }, ...SIM_LEVELS];
  const bar = (
    <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-[#0B171D]/95 p-1 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur [scrollbar-width:none]" data-own-switcher>
      <span className="shrink-0 pl-2.5 pr-1 font-poppins text-[10px] font-bold uppercase tracking-[0.14em] text-white/40">Owns</span>
      {opts.map((o) => {
        const on = (sim ?? "real") === o.id;
        return (
          <button key={o.id} type="button" onClick={() => pick(o.id)} aria-pressed={on} data-own={o.id}
            className={cn("h-8 shrink-0 whitespace-nowrap rounded-full px-3 font-poppins text-[11.5px] font-bold transition-colors", on ? "bg-brand-yellow text-surface-page" : "text-white/65 hover:text-white")}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
  if (!floating) return bar;
  return <div className="pointer-events-none fixed inset-x-0 bottom-[84px] z-40 flex justify-center px-4 xl:bottom-5 xl:left-[256px]">{bar}</div>;
}
