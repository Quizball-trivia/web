"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";

import type { SlotId } from "../catalog";
import { SLOT_ICON } from "../controls";
import { DressingRoom } from "../DressingRoom";
import { useSlotName, type Browse } from "../useBrowse";
import { PlainSlotPage, usePageNav } from "./OptionShopWindow";

/**
 * C · Dressing room: store and locker are one place. Your look stays big; the slot bar shows what you wear in each
 * slot; tapping an item tries it on at once, and unowned items you try build a cart. Store entry = what you can
 * still get first, Locker = what you own first. Helplines and coins sit outside the room.
 */
export function OptionDressingRoom({ b }: { b: Browse }) {
  const slotName = useSlotName();
  const [slot, setSlot] = useState<SlotId>("celebrations");
  const [entry, setEntry] = useState<"store" | "locker">("store");
  const nav = usePageNav<SlotId>();
  if (nav.page) return <PlainSlotPage b={b} slot={nav.page} onBack={nav.back} />;
  return (
    <div className="space-y-5">
      <DressingRoom b={b} slot={slot} onSlot={setSlot} entry={entry} onEntry={setEntry} layout="stage" />
      <div className="grid grid-cols-2 gap-2 pb-24 lg:max-w-[640px] lg:pb-0">
        {(["helplines", "coins"] as const).filter((s) => (b.bySlot.get(s) ?? []).length > 0).map((s) => {
          const Icon = SLOT_ICON[s];
          return (
            <button key={s} type="button" onClick={() => nav.open(s)} className="flex h-14 items-center gap-2.5 rounded-[14px] border border-white/10 bg-store-card px-3 text-left hover:border-white/30">
              <Icon className="size-5 text-white/75" />
              <span className="flex-1 font-poppins text-[14px] font-semibold text-white">{slotName(s)}</span>
              <ChevronRight className="size-4 text-white/50" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
