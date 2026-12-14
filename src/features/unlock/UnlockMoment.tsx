"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";

import type { AvatarCustomization } from "@/types/game";
import { cn } from "@/lib/utils";
import type { Collectible } from "@/features/collection-layouts/model";
import { StadiumPicture } from "@/features/stadiums/StadiumPicture";
import { STADIUM_BY_ID, type HomeStadiumId } from "@/features/stadiums/catalog";
import { ItemThumb } from "@/features/profile/season3/collection/ItemThumb";
import { TICKET_STRIPES } from "@/features/season-road/SeasonRoadBanners";
import { useLocale } from "@/contexts/LocaleContext";
import { useFlairCopy, type FlairCopy } from "@/features/flair/copy";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShowingMoment, type MomentKind } from "@/stores/moment.store";
import { useAuthStore } from "@/stores/auth.store";
import { TitleReveal } from "./TitleReveal";

type Rarity = NonNullable<Collectible["entry"]["rarity"]>;

const NAVY = "#0E1B3D";

/** One colour per rarity, as the Collection's tags (flat bands, never a glow: owner rule). */
const RARITY: Record<Rarity, { color: string; wait: number; burst: boolean }> = {
  starter: { color: "#AEB7C2", wait: 0.45, burst: false },
  common: { color: "#AEB7C2", wait: 0.5, burst: false },
  rare: { color: "#7FB0FF", wait: 0.7, burst: false },
  epic: { color: "#C792FF", wait: 1, burst: true },
  legendary: { color: "#FFD23F", wait: 1.25, burst: true },
  iconic: { color: "#E9C85B", wait: 1.4, burst: true },
};

/** The rarity names the Collection's tags and the store use (the Collection never tags a starter; here it is named). */
const RARITY_LABEL: Record<Rarity, MessageKey> = {
  starter: "cosmetics.rarity.starter",
  common: "store.rarity.common",
  rare: "store.rarity.rare",
  epic: "store.rarity.epic",
  legendary: "store.rarity.legendary",
  iconic: "store.rarity.iconic",
};

/** The Collection draws items at grid size; scaled up to fill the card face. */
const FACE_SCALE: Partial<Record<Collectible["slot"], number>> = { card_animation: 1.6, badge: 1.5, ball: 1.35, tifo: 1.1, kit: 1.6, jersey: 1.3, celebration: 0.82 };

/** "New frame" etc. by slot, in the member's language. */
const kindLabel = (copy: FlairCopy, slot: Collectible["slot"]) => (slot === "badge" ? copy.ui.newBadge : copy.newItem[slot]);

export interface UnlockItem {
  item: Collectible;
  /** How it was earned: "100 ranked wins", "Season Pass L20". */
  how: string;
  /** Replaces "New frame" etc., e.g. "Duplicate" from a crate (already in the member's language). */
  kicker?: string;
  /** Draws the item instead of the Collection thumb (store items). */
  face?: ReactNode;
  /** Its Equip as the caller keeps it (so it survives the moment closing and reopening); unset: kept by the card. */
  equip?: EquipState;
  /** Already turned over once (shown again after an interruption): drawn face up, no flip. */
  faceUp?: boolean;
}

export type EquipState = "idle" | "busy" | "done";

/**
 * The shared unlock moment (owner 12-04: "one big shared unlock animation for all"): a face-down card in the item's
 * rarity colour rises, waits longer the rarer it is, turns over to the item drawn as the Collection draws it (moving),
 * then its type, name, rarity and how it was earned. Several unlocks play one after another.
 */
export function UnlockMoment({ queue, owner, onDone, onSee, onEquip, canEquip, onRevealed, layer = "moment" }: {
  queue: UnlockItem[];
  owner: AvatarCustomization | null;
  onDone: () => void;
  onSee?: (item: Collectible) => void;
  /** Equips in one tap; the button shows only where `canEquip` says yes. */
  onEquip?: (item: Collectible) => Promise<boolean> | boolean;
  canEquip?: (item: Collectible) => boolean;
  /** The card at `index` turned face up (its prize is visible): only then may a caller count it as seen. */
  onRevealed?: (index: number) => void;
  /** How it counts among the moments on screen: the unlock feed's own is "unlock". */
  layer?: MomentKind;
}) {
  const { t } = useLocale();
  const { copy } = useFlairCopy();
  const [index, setIndex] = useState(0);
  const open = queue.length > 0 && index < queue.length;
  const onTop = useShowingMoment(layer, open);
  // Closed (even while a flip is still turning): nothing after this counts as seen.
  const closed = useRef(false);
  const finish = useCallback(() => {
    closed.current = true;
    onDone();
  }, [onDone]);
  const next = useCallback(() => (index + 1 < queue.length ? setIndex(index + 1) : finish()), [index, queue.length, finish]);
  const dialog = useRef<HTMLDivElement>(null);
  const revealed = useRef(onRevealed);
  useEffect(() => {
    revealed.current = onRevealed;
  });
  const reveal = useCallback(() => {
    if (!closed.current) revealed.current?.(index);
  }, [index]);

  // Focus returns to where it was when the moment closes.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => before?.focus?.();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      // Another moment opened over this one: the keys are its.
      if (!onTop()) return;
      if (e.key === "Escape") {
        finish();
        return;
      }
      // Tab stays inside the dialog.
      const root = dialog.current;
      if (e.key !== "Tab" || !root) return;
      const nodes = [...root.querySelectorAll<HTMLElement>("button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])")];
      if (nodes.length === 0) return;
      const first = nodes[0]!;
      const last = nodes[nodes.length - 1]!;
      const active = document.activeElement;
      if (!root.contains(active) || (e.shiftKey && active === first) || (!e.shiftKey && active === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, finish, onTop]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="unlock"
          ref={dialog}
          className="fixed inset-0 z-[95] flex items-center justify-center overflow-hidden bg-[#070D1F]/95 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={queue[index]!.kicker ?? kindLabel(copy, queue[index]!.item.slot)}
          data-unlock-moment
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: TICKET_STRIPES }} />
          <button type="button" onClick={finish} aria-label={t("common.close")} className="absolute right-4 top-4 z-10 grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
            <X className="size-4" strokeWidth={2.5} />
          </button>
          <Stage key={`${index}:${queue[index]!.item.key}`} entry={queue[index]!} owner={owner} position={queue.length > 1 ? `${index + 1} / ${queue.length}` : null} last={index + 1 >= queue.length} onNext={next} onSee={onSee} onEquip={onEquip && (!canEquip || canEquip(queue[index]!.item)) ? onEquip : undefined} onRevealed={reveal} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Stage({ entry, owner, position, last, onNext, onSee, onEquip, onRevealed }: {
  entry: UnlockItem;
  owner: AvatarCustomization | null;
  position: string | null;
  last: boolean;
  onNext: () => void;
  onSee?: (item: Collectible) => void;
  onEquip?: (item: Collectible) => Promise<boolean> | boolean;
  onRevealed: () => void;
}) {
  const { item, how, kicker, face, faceUp = false } = entry;
  const { t } = useLocale();
  const { copy } = useFlairCopy();
  const reduce = useReducedMotion();
  const rarity: Rarity = item.entry.rarity && item.entry.rarity in RARITY ? item.entry.rarity : "common";
  const r = RARITY[rarity];
  const rarityLabel = t(RARITY_LABEL[rarity]);
  const [shown, setShown] = useState(!!reduce || faceUp);
  // Face up: the flip has finished (at once with reduced motion, which has no flip). Only then may Next move on.
  const [up, setUp] = useState(!!reduce || faceUp);
  const reported = useRef(false);
  const report = useCallback(() => {
    if (reported.current) return;
    reported.current = true;
    onRevealed();
  }, [onRevealed]);
  useEffect(() => {
    if (reduce || faceUp) report();
  }, [reduce, faceUp, report]);
  const nextButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (up) nextButton.current?.focus();
  }, [up]);
  const [ownEquip, setOwnEquip] = useState<EquipState>("idle");
  const equip = entry.equip ?? ownEquip;
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (reduce || faceUp) return;
    timer.current = window.setTimeout(() => setShown(true), (0.55 + r.wait) * 1000);
    return () => { if (timer.current) window.clearTimeout(timer.current); };
  }, [reduce, faceUp, r.wait]);

  const reveal = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setShown(true);
  };

  // A title is revealed as a nameplate (the member's name with the title stamped under it), not on the item card.
  const titleEntry = item.slot === "title" && !face ? item.entry.title ?? null : null;
  const nickname = useAuthStore((st) => st.user?.nickname ?? null);

  const doEquip = async () => {
    if (!onEquip || equip !== "idle") return;
    setOwnEquip("busy");
    setOwnEquip((await onEquip(item)) ? "done" : "idle");
  };

  return (
    <div className="relative flex w-full max-w-[360px] flex-col items-center" onClick={shown ? undefined : reveal} data-unlock-stage={shown ? "shown" : "back"} data-unlock-kind={item.slot} data-unlock-rarity={item.entry.rarity ?? "common"}>
      <p className={cn("mb-4 font-poppins text-[11px] font-bold uppercase tracking-[0.22em] transition-opacity", shown ? "opacity-100" : "opacity-0")} style={{ color: r.color }}>
        {kicker ?? kindLabel(copy, item.slot)}
        {position && <span className="ml-2 text-white/40">{position}</span>}
      </p>

      {titleEntry ? (
        <TitleReveal
          title={titleEntry}
          name={nickname ?? t("common.you")}
          color={r.color}
          shown={shown}
          reduce={!!reduce}
          onDone={() => {
            setUp(true);
            report();
          }}
        />
      ) : (
      <div className="relative aspect-[5/7] w-[min(62vw,240px)] [perspective:1100px]">
        {shown && r.burst && !reduce && <Shards color={r.color} />}
        <motion.div
          className="relative size-full [transform-style:preserve-3d]"
          initial={reduce ? false : faceUp ? { y: 0, opacity: 1, rotateY: 180 } : { y: 80, opacity: 0, rotateY: 0 }}
          animate={
            reduce
              ? { opacity: 1 }
              : shown
                ? { y: 0, opacity: 1, rotateY: 180, rotateZ: 0 }
                : { y: 0, opacity: 1, rotateY: 0, rotateZ: r.burst ? [0, 0, -3, 3, -2, 0] : 0 }
          }
          transition={
            shown
              ? { rotateY: { duration: 0.55, ease: [0.3, 0.7, 0.2, 1] }, default: { duration: 0.3 } }
              : { y: { type: "spring", stiffness: 210, damping: 22 }, opacity: { duration: 0.25 }, rotateZ: { duration: r.wait, times: [0, 0.55, 0.68, 0.8, 0.9, 1] } }
          }
          onAnimationComplete={(done) => {
            if (!reduce && shown && typeof done === "object" && (done as { rotateY?: number }).rotateY === 180) {
              setUp(true);
              report();
            }
          }}
        >
          {/* Back: the rarity band on the ticket navy. */}
          <div className={cn("absolute inset-0 overflow-hidden rounded-[18px] ring-1 ring-white/15 [backface-visibility:hidden]", reduce && "hidden")} style={{ backgroundColor: NAVY, backgroundImage: TICKET_STRIPES }}>
            <div className="absolute inset-x-0 top-1/2 h-14 -translate-y-1/2" style={{ backgroundColor: r.color }} />
            <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center font-poppins text-[13px] font-extrabold uppercase tracking-[0.24em]" style={{ color: NAVY }}>{rarityLabel}</div>
            <div className="absolute inset-3 rounded-[12px] border-2" style={{ borderColor: `${r.color}66` }} />
          </div>
          {/* Face: the item as the Collection draws it, moving. */}
          <div className={cn("absolute inset-0 overflow-hidden rounded-[18px] bg-white/[0.04] ring-2 [backface-visibility:hidden]", !reduce && "[transform:rotateY(180deg)]")} style={{ ["--tw-ring-color" as string]: r.color }}>
            {shown && face ? <div className="absolute inset-[9%] flex items-center justify-center">{face}</div> : shown && (item.slot === "stadium" && item.entry.itemId && item.entry.itemId in STADIUM_BY_ID ? (
              // A wide picture on a tall card: full height, centred, sides cropped evenly.
              <div className="absolute inset-y-0 left-1/2 aspect-[400/240] h-full -translate-x-1/2">
                <StadiumPicture id={item.entry.itemId as HomeStadiumId} animate={!reduce} title={item.name} />
              </div>
            ) : (
              <div className="absolute inset-[9%]" style={{ transform: `scale(${FACE_SCALE[item.slot] ?? 1})` }}>
                <ItemThumb entry={item.entry} owner={owner} still={!!reduce} playing={!reduce} />
              </div>
            ))}
          </div>
        </motion.div>
      </div>
      )}

      <AnimatePresence>
        {shown && (
          <motion.div className="mt-5 flex w-full flex-col items-center text-center" aria-live="polite" initial={reduce ? false : { y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: reduce ? 0 : 0.35, duration: 0.3 }}>
            {!titleEntry && <h2 className="font-poppins text-[24px] font-extrabold uppercase leading-tight text-white">{item.name}</h2>}
            <p className="mt-1 font-poppins text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: r.color }}>{rarityLabel}</p>
            {how && <p className="mt-2 max-w-[300px] font-poppins text-[13px] font-medium leading-snug text-white/65">{how}</p>}
            <div className="mt-6 flex w-full flex-col gap-2">
              {onEquip && (
                <button type="button" onClick={() => void doEquip()} disabled={equip !== "idle"} className="h-12 w-full rounded-full bg-brand-yellow font-poppins text-[13px] font-bold uppercase tracking-[0.08em] text-[#0E1B3D] outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-70" data-unlock-equip={equip}>
                  {equip === "done" ? copy.ui.equipped : equip === "busy" ? t("wlRewards.equipping") : copy.ui.equip}
                </button>
              )}
              <div className="flex gap-2">
                {onSee && (
                  <button type="button" onClick={() => onSee(item)} className="h-11 flex-1 rounded-full bg-white/10 font-poppins text-[12px] font-bold uppercase tracking-[0.08em] text-white outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60" data-unlock-see>
                    {copy.ui.seeInCollection}
                  </button>
                )}
                <button ref={nextButton} type="button" onClick={up ? onNext : undefined} disabled={!up} className={cn("h-11 flex-1 rounded-full font-poppins text-[12px] font-bold uppercase tracking-[0.08em] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-60", onEquip ? "bg-white/10 text-white hover:bg-white/15" : "bg-brand-yellow text-[#0E1B3D] hover:opacity-90")} data-unlock-next>
                  {last ? t("wlRewards.done") : t("wlRewards.next")}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {!shown && (
        <button type="button" onClick={reveal} autoFocus className="mt-6 h-10 rounded-full px-5 font-poppins text-[11px] font-bold uppercase tracking-[0.2em] text-white/45 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60" data-unlock-skip>
          {copy.ui.tapToReveal}
        </button>
      )}
    </div>
  );
}

/** Flat paper shards thrown out once from behind the card (epic and up). */
function Shards({ color }: { color: string }) {
  const bits = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.21;
        const d = 150 + ((i * 37) % 90);
        return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.9, r: ((i * 53) % 180) - 90, w: 6 + (i % 3) * 3, light: i % 4 === 0 };
      }),
    [],
  );
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-0">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute block h-2.5 rounded-[2px]"
          style={{ width: b.w, backgroundColor: b.light ? "#FFFFFF" : color }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 0.6 }}
          animate={{ x: b.x, y: b.y + 40, rotate: b.r * 3, opacity: 0, scale: 1 }}
          transition={{ duration: 1.1, ease: [0.15, 0.7, 0.3, 1] }}
        />
      ))}
    </div>
  );
}
