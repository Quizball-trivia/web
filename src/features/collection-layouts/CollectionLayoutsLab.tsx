"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { ItemSheet } from "@/features/profile/season3/collection/ItemSheet";
import type { PaniniPage, PaniniSticker } from "@/features/flair/proto/panini/data";
import { cn } from "@/lib/utils";
import { useLayoutData, type DataSource } from "./data";
import type { Collectible } from "./model";
import { OptionBento } from "./OptionBento";
import { OptionBoard } from "./OptionBoard";
import { OptionBook } from "./OptionBook";
import { OptionCabinet } from "./OptionCabinet";
import { OptionPaths } from "./OptionPaths";
import { LabContext, StickerSheet } from "./shared";

const OPTIONS = [
  { id: "a", name: "Trophy room", View: OptionCabinet },
  { id: "b", name: "Progress board", View: OptionBoard },
  { id: "c", name: "Sticker book", View: OptionBook },
  { id: "d", name: "Bento", View: OptionBento },
  { id: "e", name: "Paths", View: OptionPaths },
] as const;
type OptionId = (typeof OPTIONS)[number]["id"];

/**
 * /dev/collection-layouts (changelog 4b29): five layouts of the profile's earn-only Collection over the same data, for
 * the owner to pick one. `?v=a|b|c|d|e`, `?data=fixture` for the fuller planned catalogue.
 */
export function CollectionLayoutsLab() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const v = (OPTIONS.some((o) => o.id === params.get("v")) ? params.get("v") : "a") as OptionId;
  const want: DataSource = params.get("data") === "fixture" ? "fixture" : "live";
  const data = useLayoutData(want);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState<Collectible | null>(null);
  const [sticker, setSticker] = useState<{ page: PaniniPage; sticker: PaniniSticker } | null>(null);
  const lab = useMemo(() => ({
    data,
    owner: data.owner,
    active,
    setActive,
    open: (c: Collectible) => setOpen(c),
    openSticker: (page: PaniniPage, s: PaniniSticker) => setSticker({ page, sticker: s }),
  }), [data, active]);

  const go = (next: Partial<{ v: string; data: string }>) => {
    const q = new URLSearchParams(params.toString());
    for (const [k, val] of Object.entries(next)) {
      if (val) q.set(k, val);
      else q.delete(k);
    }
    router.replace(`${pathname}?${q.toString()}`, { scroll: false });
  };
  const View = OPTIONS.find((o) => o.id === v)!.View;

  return (
    <LabContext.Provider value={lab}>
      <div className="min-h-dvh bg-surface-page font-poppins text-white" data-collection-layout={v}>
        <div className="sticky top-0 z-30 border-b border-white/[0.06] bg-surface-page/90 backdrop-blur">
          <div className="mx-auto flex max-w-[1280px] items-center gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] md:px-8">
            {OPTIONS.map((o) => (
              <button key={o.id} type="button" onClick={() => go({ v: o.id })} aria-pressed={v === o.id}
                className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold transition-colors", v === o.id ? "bg-white text-surface-page" : "bg-white/[0.06] text-white/65 hover:text-white")}>
                <span className="uppercase opacity-60">{o.id}</span>{o.name}
              </button>
            ))}
            <span className="mx-1 h-5 w-px shrink-0 bg-white/10" />
            <button type="button" onClick={() => go({ data: want === "fixture" ? "" : "fixture" })}
              className="h-8 shrink-0 rounded-full bg-white/[0.04] px-3 text-[11px] font-bold text-white/50 hover:text-white">
              {data.source === "live" ? `Live · ${data.ownerName}` : "Fixture catalogue"}
            </button>
          </div>
        </div>
        {data.loading ? (
          <div className="mx-auto max-w-[1240px] px-4 pt-10 md:px-8"><div className="h-40 animate-pulse rounded-[18px] bg-white/[0.04]" /></div>
        ) : (
          <View />
        )}
      </div>
      <ItemSheet entry={open?.entry ?? null} owner={data.owner} isSelf progress={open?.progress ?? null} onClose={() => setOpen(null)} />
      <StickerSheet value={sticker} album={data.album} onClose={() => setSticker(null)} />
    </LabContext.Provider>
  );
}
