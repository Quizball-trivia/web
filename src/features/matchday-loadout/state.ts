"use client";

/**
 * The ball, celebration and tifo you play with (owner 12-16): one item per slot, picked once in the avatar editor and
 * used as-is in every game. Equipping writes the account's loadout (useQuizMatchItems → PUT /zone-match/loadout).
 */

import { useCallback, useSyncExternalStore } from "react";
import { BALL_ITEMS, CELEBRATION_ITEMS, TIFO_ITEMS, type CosmeticItem, type CosmeticKind, type Locker } from "@/features/play-redesign/cosmetics/locker";
import { useMyCosmetics, useQuizMatchItems } from "@/features/play-redesign/cosmetics/quizMatchItems";
import { ROAD_COPY } from "@/features/season-road/copy";
import { ROAD_ITEM_ART, ROAD_ITEM_IDS } from "@/features/season-road/road";
import { DARK_ART_GOALS } from "@/features/zone-match/dark-arts/moments";
import { darkArtName } from "@/features/zone-match/dark-arts/names";
import { BALL_STYLES } from "@/features/zone-match/zoneMatch.ballSkin";
import { STAR_PACKS, starItemId, starPackOfItem } from "@/features/star-packs/catalog";
import { useAuthStore } from "@/stores/auth.store";

/** Every design a slot can hold: the shop's, then the earned ones (Season Road rewards, earned balls), shown once owned. */
function slotItems(kind: CosmeticKind): CosmeticItem[] {
  const shop = kind === "ball" ? BALL_ITEMS : kind === "tifo" ? TIFO_ITEMS : CELEBRATION_ITEMS;
  const items = [...shop];
  const has = (id: string) => items.some((item) => item.id === id);
  for (const id of ROAD_ITEM_IDS) {
    const art = ROAD_ITEM_ART[id];
    if (art.slot !== kind || has(id)) continue;
    const name = (ROAD_COPY.en.items as Record<string, string>)[id] ?? id;
    items.push({ id, name, earned: true, rarity: !art.rarity || art.rarity === "iconic" ? "legendary" : art.rarity });
  }
  if (kind === "ball") for (const { id, label } of BALL_STYLES) if (!has(id)) items.push({ id, name: label, earned: true, rarity: starPackOfItem(id) ? "legendary" : "common" });
  if (kind === "celebration") for (const pack of STAR_PACKS) items.push({ id: starItemId(pack), name: pack.name, earned: true, rarity: "legendary" });
  if (kind === "celebration") for (const id of DARK_ART_GOALS) if (!has(id)) items.push({ id, name: darkArtName(id, "en")!, earned: true, rarity: "legendary" });
  return items;
}
const SLOT_ITEMS: Record<CosmeticKind, CosmeticItem[]> = { ball: slotItems("ball"), celebration: slotItems("celebration"), tifo: slotItems("tifo") };

/**
 * Per slot, for the signed-in account: the last tapped item while it saves, and whether its save failed. Shared by the
 * editor's preview and grid; dropped when another account signs in. Taps are saved one at a time, the latest last.
 */
interface SlotSave {
  pending?: string;
  failed?: boolean;
}
type Saves = { owner: string | null; slots: Partial<Record<CosmeticKind, SlotSave>> };
const EMPTY: Saves = { owner: null, slots: {} };
let saves: Saves = EMPTY;
const listeners = new Set<() => void>();
const running = new Set<string>();
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));

function setSlot(owner: string, kind: CosmeticKind, next: SlotSave) {
  saves = { owner, slots: { ...(saves.owner === owner ? saves.slots : {}), [kind]: next } };
  listeners.forEach((l) => l());
}

const ownerOf = (s: ReturnType<typeof useAuthStore.getState>) => (s.status === "authenticated" ? s.user?.id ?? null : null);
const useOwner = () => useAuthStore(ownerOf);

function useSlotSave(kind: CosmeticKind): SlotSave {
  const owner = useOwner();
  const current = useSyncExternalStore(subscribe, () => saves, () => EMPTY);
  return owner && current.owner === owner ? current.slots[kind] ?? {} : {};
}

async function saveLatest(owner: string, kind: CosmeticKind, equip: (kind: CosmeticKind, id: string) => Promise<boolean>) {
  const job = `${owner}:${kind}`;
  if (running.has(job)) return;
  running.add(job);
  try {
    let ok = true;
    let sent: string | undefined;
    // Nothing more is sent once another account has signed in (equip writes for whoever is signed in now).
    const latest = () => (saves.owner === owner && ownerOf(useAuthStore.getState()) === owner ? saves.slots[kind]?.pending : undefined);
    // A tap made while a save runs is sent after it, so the last tap is the one that sticks.
    while (latest() && latest() !== sent) {
      sent = latest()!;
      ok = await equip(kind, sent);
      // A failed save stops here unless a newer tap is waiting: that one is tried next.
      if (!ok && latest() === sent) break;
    }
    if (saves.owner === owner) setSlot(owner, kind, ok ? {} : { failed: true });
  } finally {
    running.delete(job);
  }
}

const equippedOf = (my: Locker, kind: CosmeticKind) => (kind === "ball" ? my.ball : kind === "tifo" ? my.tifo : my.celebration);

/** Just the equipped item (the tapped one while it saves), for the preview. */
export function useMatchdayEquipped(kind: CosmeticKind): string {
  const my = useMyCosmetics();
  return useSlotSave(kind).pending ?? equippedOf(my, kind);
}

export interface MatchdaySlot {
  /** The items you own in this slot (the free ones included), catalogue order. */
  owned: CosmeticItem[];
  /** The equipped item (the last tapped one while it saves). */
  equipped: string;
  ready: boolean;
  failed: boolean;
  /** The last tap in this slot could not be saved. */
  saveFailed: boolean;
  equip: (id: string) => void;
}

export function useMatchdaySlot(kind: CosmeticKind): MatchdaySlot {
  const items = useQuizMatchItems();
  const { my, equip: equipItem } = items;
  const owner = useOwner();
  const slot = useSlotSave(kind);
  const equip = useCallback((id: string) => {
    if (!owner) return;
    setSlot(owner, kind, { pending: id });
    void saveLatest(owner, kind, equipItem);
  }, [equipItem, kind, owner]);
  return {
    owned: SLOT_ITEMS[kind].filter((item) => my.owns(kind, item.id)),
    equipped: slot.pending ?? equippedOf(my, kind),
    ready: items.ready,
    failed: items.failed,
    saveFailed: !!slot.failed,
    equip,
  };
}
