"use client";

import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { trackShirtTried } from "@/lib/analytics/game-events";
import { markStoreSource } from "@/lib/analytics/storeSource";
import { translatePartName } from "@/lib/avatars/partNames";
import { StoreNewTag } from "@/features/store/news/StoreNewTag";
import { useStoreTest } from "@/lib/experiments/storeTests";
import type { Shirt } from "./shirts";
import { useShirts } from "./useShirts";
import s from "./DressUp.module.css";

const ShirtBuy = dynamic(() => import("./ShirtBuy").then((m) => m.ShirtBuy), { ssr: false });
const SWIPE_PX = 28;

export interface DressUp {
  shirts: Shirt[];
  coins: number | undefined;
  /** What the player on Play has on; null: their own shirt. */
  on: Shirt | null;
  wear: (shirt: Shirt | null) => void;
  step: (by: 1 | -1) => void;
  swipe: {
    draggable: false;
    onPointerDown: (e: PointerEvent) => void;
    onPointerUp: (e: PointerEvent) => void;
    onClickCapture: (e: MouseEvent) => void;
  };
}

/** Trying shirts on the player's own figure on Play: null for who isn't in that half of the test, or has nothing left to try. */
export function useDressUp(userId: string | undefined): DressUp | null {
  const enabled = useStoreTest("dress_up", userId) === "test";
  const { shirts, coins } = useShirts(enabled);
  const [slug, setSlug] = useState<string | null>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  // The last one bought: its window may still be open.
  const [had, setHad] = useState(false);
  if (shirts?.length && !had) setHad(true);
  if (!shirts || (!shirts.length && !had)) return null;
  const at = shirts.findIndex((shirt) => shirt.slug === slug);
  const wear = (shirt: Shirt | null) => {
    setSlug(shirt?.slug ?? null);
    if (shirt) trackShirtTried({ itemSlug: shirt.slug, price: shirt.price, of: shirt.of, position: shirts.indexOf(shirt) + 1 });
  };
  // Their own shirt is one of the stops.
  const step = (by: 1 | -1) => {
    const stops = shirts.length + 1;
    wear(shirts[((at + 1 + by + stops) % stops) - 1] ?? null);
  };
  return {
    shirts, coins, on: shirts[at] ?? null, wear, step,
    swipe: {
      draggable: false,
      onPointerDown: (e) => {
        from.current = { x: e.clientX, y: e.clientY };
        swiped.current = false;
      },
      onPointerUp: (e) => {
        const start = from.current;
        from.current = null;
        if (!start) return;
        const dx = e.clientX - start.x;
        if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(e.clientY - start.y)) return;
        swiped.current = true;
        step(dx < 0 ? 1 : -1);
      },
      // A swipe over the figure is not a tap on its link.
      onClickCapture: (e) => {
        if (!swiped.current) return;
        swiped.current = false;
        e.preventDefault();
        e.stopPropagation();
      },
    },
  };
}

export function DressArrows({ dress }: { dress: DressUp }) {
  const { t } = useLocale();
  if (!dress.shirts.length) return null;
  return (
    <>
      <button type="button" className={`${s.arrow} ${s.prev}`} onClick={() => dress.step(-1)} aria-label={t("store.shirt.prev")} data-dress-step="prev"><ChevronLeft aria-hidden data-physical-direction /></button>
      <button type="button" className={`${s.arrow} ${s.next}`} onClick={() => dress.step(1)} aria-label={t("store.shirt.next")} data-dress-step="next"><ChevronRight aria-hidden data-physical-direction /></button>
    </>
  );
}

export function DressPanel({ dress }: { dress: DressUp }) {
  const { t, locale } = useLocale();
  const { shirts, on, coins } = dress;
  const [opened, setOpened] = useState<Shirt | null>(null);
  // From the list while it is there, for a price that changed meanwhile; once owned it leaves the list, and its window stays.
  const buying = opened && (shirts.find((shirt) => shirt.slug === opened.slug) ?? opened);
  return (
    <div className={s.panel} data-dress-up={on?.slug ?? ""}>
      {shirts.length > 0 && <><div className={s.rail} role="group" aria-label={t("store.shirt.try")}>
        {shirts.map((shirt) => (
          <button key={shirt.slug} type="button" className={s.tile} aria-pressed={on === shirt} aria-label={translatePartName(shirt.part.name, t)}
            onClick={() => dress.wear(on === shirt ? null : shirt)} data-dress-shirt={shirt.slug}>
            {/* eslint-disable-next-line @next/next/no-img-element -- small static art */}
            <img src={shirt.part.asset} alt="" draggable={false} />
          </button>
        ))}
      </div>
      <div className={s.line}>
        <span className={s.name} aria-live="polite">
          {on?.of === "club" && <small>{t("store.shirt.club")}</small>}
          <b>{on ? translatePartName(on.part.name, t) : t(shirts[0]?.of === "club" ? "store.shirt.tryClub" : "store.shirt.try")}</b>
        </span>
        {on ? (
          <button type="button" className={s.get} onClick={() => setOpened(on)} data-dress-get>
            {t("store.shirt.get")}<CoinIcon size={18} /><span className="tabular-nums">{on.price.toLocaleString(locale)}</span>
          </button>
        ) : (
          <Link href="/store" prefetch={false} className={s.all} onClick={() => markStoreSource("dress_up")}><ShoppingBag size={15} aria-hidden />{t("playProfile.store")}<StoreNewTag className="ms-1" /></Link>
        )}
      </div></>}
      {buying && (
        <ShirtBuy shirt={buying} coins={coins} place="play" onClose={() => setOpened(null)} onBought={() => setOpened(null)} />
      )}
    </div>
  );
}
