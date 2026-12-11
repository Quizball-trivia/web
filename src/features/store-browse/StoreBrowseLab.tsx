"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { useAuthStore } from "@/stores/auth.store";
import { cn } from "@/lib/utils";
import { useBrowseCopy } from "./copy";
import { OptionCatalog } from "./options/OptionCatalog";
import { OptionCollection } from "./options/OptionCollection";
import { OptionDressingRoom } from "./options/OptionDressingRoom";
import { OptionShopWindow } from "./options/OptionShopWindow";
import { OptionSearch } from "./options/OptionSearch";
import { OptionProfileShop } from "./options/OptionProfileShop";
import { OptionCollections } from "./options/OptionCollections";
import { useBrowse } from "./useBrowse";

export type Variant = "a" | "b" | "c" | "d" | "e" | "f" | "g";

/** Prototype labels (English): the four ways to browse, switched with `?v=`. */
const OPTIONS: { id: Variant; name: string; pitch: string }[] = [
  { id: "a", name: "Catalog", pitch: "One grid per slot, filters, preview pane" },
  { id: "b", name: "Shop window", pitch: "Shelves home → slot pages you try on (research pick)" },
  { id: "c", name: "Dressing room", pitch: "Store + locker as one: try everything on" },
  { id: "d", name: "Collection", pitch: "Album per slot and set, X/Y owned" },
  { id: "e", name: "Search first", pitch: "One search over everything, categories as calm rows" },
  { id: "f", name: "Profile shop", pitch: "Steam / Discord style: quiet list, clean grid, try on your card" },
  { id: "g", name: "Collections", pitch: "One curated card, themed collections, all items" },
];

export function StoreBrowseLab({ variant }: { variant: Variant }) {
  const router = useRouter();
  const params = useSearchParams();
  const b = useBrowse();
  const { locale } = useBrowseCopy();
  const nickname = useAuthStore((s) => s.user?.nickname);
  const go = (v: Variant) => {
    const next = new URLSearchParams(params.toString());
    next.set("v", v);
    router.replace(`?${next.toString()}`, { scroll: false });
    window.scrollTo({ top: 0 });
  };
  const current = OPTIONS.find((o) => o.id === variant)!;

  return (
    <main className="min-h-dvh bg-surface-page text-white">
      <div className="border-b border-white/10 bg-black/40" data-browse-switcher>
        <div className="mx-auto flex max-w-[1440px] items-center gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-white/40">Prototype</span>
          {OPTIONS.map((o) => (
            <button key={o.id} type="button" onClick={() => go(o.id)} aria-pressed={variant === o.id}
              className={cn("h-7 shrink-0 rounded-full px-3 font-poppins text-[12px] font-semibold", variant === o.id ? "bg-brand-yellow text-black" : "bg-white/[0.06] text-white/75 hover:bg-white/10")}>
              {o.id.toUpperCase()} · {o.name}
            </button>
          ))}
          <button type="button" onClick={b.seen.reset} className="ml-auto h-7 shrink-0 rounded-full px-2 text-[11px] text-white/50 hover:text-white">Reset “New”</button>
        </div>
      </div>
      <div className="mx-auto max-w-[1440px] px-4 lg:px-6">
        <header className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <h1 className="font-poppins text-[22px] font-bold leading-tight sm:text-[26px]">Store</h1>
            <p className="truncate text-[12px] text-white/50">{current.pitch}{b.signedIn ? ` · ${nickname ?? ""}` : " · signed out"}</p>
          </div>
          {b.coins !== null && (
            <span className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3 font-poppins text-[14px] font-bold" data-browse-coins>
              <CoinIcon size={18} />{b.coins.toLocaleString(locale)}
            </span>
          )}
        </header>
        {variant === "a" && <OptionCatalog b={b} />}
        {variant === "b" && <OptionShopWindow b={b} />}
        {variant === "c" && <OptionDressingRoom b={b} />}
        {variant === "d" && <OptionCollection b={b} />}
        {variant === "e" && <OptionSearch b={b} />}
        {variant === "f" && <OptionProfileShop b={b} />}
        {variant === "g" && <OptionCollections b={b} />}
      </div>
    </main>
  );
}
