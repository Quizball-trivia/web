"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { useLayoutData } from "@/features/collection-layouts/data";
import type { Collectible } from "@/features/collection-layouts/model";
import { useHow } from "@/features/collection-layouts/shared";
import { UnlockMoment, type UnlockItem } from "./UnlockMoment";

const SLOTS: Collectible["slot"][] = ["badge", "title", "frame", "card_animation", "celebration", "ball", "stadium", "tifo", "kit", "jersey"];
const RANK: Record<string, number> = { iconic: 5, legendary: 4, epic: 3, rare: 2, common: 1, starter: 0 };

/** Pick one item per type from the fixture catalogue, the asked rarity first, else the rarest. */
export function UnlockLab() {
  const params = useSearchParams();
  const data = useLayoutData("fixture");
  const how = useHow();
  const kind = params.get("kind") as Collectible["slot"] | null;
  const rarity = params.get("rarity");
  const all = params.get("all") === "1";
  const [run, setRun] = useState(0);
  const [queue, setQueue] = useState<UnlockItem[] | null>(null);

  const picks = useMemo(() => {
    const pick = (slot: Collectible["slot"]) => {
      const of = data.items.filter((c) => c.slot === slot);
      return of.find((c) => c.entry.rarity === rarity) ?? [...of].sort((a, b) => (RANK[b.entry.rarity ?? "common"] ?? 0) - (RANK[a.entry.rarity ?? "common"] ?? 0))[0];
    };
    return SLOTS.map((s) => pick(s)).filter((c): c is Collectible => !!c);
  }, [data.items, rarity]);

  const start = (items: Collectible[]) => { setQueue(items.map((item) => ({ item, how: how(item) }))); setRun((n) => n + 1); };
  const initial = kind ? picks.filter((c) => c.slot === kind) : all ? picks : [];
  const shown = queue ?? (run === 0 && initial.length ? initial.map((item) => ({ item, how: how(item) })) : []);

  return (
    <div className="min-h-dvh bg-surface-page p-6 font-poppins text-white">
      <h1 className="text-[22px] font-extrabold uppercase">Unlock moment</h1>
      <p className="mt-1 text-[13px] text-white/55">One moment for every collectible. Pick one, or play them all in a row.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => start(picks)} className="h-10 rounded-full bg-brand-yellow px-5 text-[12px] font-bold uppercase tracking-wide text-[#0E1B3D]" data-unlock-play-all>Play all ({picks.length})</button>
        {picks.map((c) => (
          <button key={c.key} type="button" onClick={() => start([c])} className="h-10 rounded-full bg-white/10 px-4 text-[12px] font-bold uppercase tracking-wide hover:bg-white/15" data-unlock-try={c.slot}>
            {c.slot.replace("_", " ")} · {c.entry.rarity ?? "common"}
          </button>
        ))}
      </div>
      <UnlockMoment
        key={run}
        queue={shown}
        owner={data.owner}
        onDone={() => { setQueue([]); setRun((n) => n + 1); }}
        onSee={() => undefined}
        onEquip={() => new Promise<boolean>((r) => setTimeout(() => r(true), 500))}
        canEquip={(c) => ["frame", "title", "stadium"].includes(c.slot)}
      />
    </div>
  );
}
