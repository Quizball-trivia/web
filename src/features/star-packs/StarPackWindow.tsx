"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, Loader2, Target } from "lucide-react";

import { AvatarLayers } from "@/components/AvatarLayers";
import { FigureItemIcon } from "@/components/AvatarFigure";
import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinTopUp } from "@/features/store/coins/CoinTopUp";
import { useBuyer } from "@/features/store/coins/LinePreview";
import { maybeOwned } from "@/features/store/maybeOwned";
import { StadiumPhoto } from "@/features/stadiums/StadiumPhoto";
import { ballImage } from "@/features/zone-match/zoneMatch.ballSkin";
import { getAvatarPart, getSkinPart } from "@/lib/avatars/parts";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { shirtName, starItemId, starName, starSlug, type StarPack } from "./catalog";
import { starLook } from "./look";
import { StarCelebration, StarScene } from "./StarFigure";
import { StarPrice, StarProgress } from "./StarPrice";
import { useWearStarPack } from "./useWearStarPack";

const BUTTON = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-yellow px-4 text-base font-bold text-black transition-opacity disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

/** Moves whose best moment is off the ground: drawn smaller, so all of it fits. */
const AIRBORNE: ReadonlySet<string> = new Set(["backflip", "keeper"]);

/** A light tile, so dark hair and boots read on it. */
const TILE = "linear-gradient(#e6edf8, #b4c4de)";

function Tile({ label, children, padded = false }: { label: string; children: ReactNode; padded?: boolean }) {
  return (
    <li className="flex min-w-0 flex-col items-center gap-1.5 text-center text-xs font-semibold leading-tight">
      <span className={cn("relative flex aspect-[1.25] w-full items-center justify-center overflow-hidden rounded-lg", padded && "p-[8%]")} style={{ background: TILE }}>{children}</span>{label}
    </li>
  );
}

/** Hair, beard and earring on the head they are for. */
function Head({ pack, skin }: { pack: StarPack; skin: AvatarCustomization["skin"] }) {
  const look = { ...starLook(pack, 0, skin), jersey: undefined };
  return (
    <span className="absolute left-1/2 top-[12%] block w-[128%] -translate-x-[45%]" style={{ aspectRatio: "495.25 / 543.03" }}>
      <AvatarLayers customization={look} placement="back" />
      {/* eslint-disable-next-line @next/next/no-img-element -- an avatar layer. */}
      <img src={getSkinPart(skin).asset} alt="" className="absolute inset-0 size-full object-contain [clip-path:inset(0_0_0_24%)]" />
      <AvatarLayers customization={look} />
    </span>
  );
}

const Picture = ({ src, className }: { src: string; className: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a small static picture.
  <img src={src} alt="" draggable={false} className={className} />
);

export interface StarBuy {
  price: number;
  /** Null: unknown yet, the store has the last word. */
  coins: number | null;
  busy: boolean;
  confirm: () => void;
  /** The player's goal: what they save their coins for. */
  saving: boolean;
  save: (on: boolean) => void;
  /** On the way to a coin pack. */
  toCoins: () => void;
}

/** Not enough coins yet: how far they go, saving for it, and the coins that are missing. */
function Short({ pack, buy, coins }: { pack: StarPack; buy: StarBuy; coins: number }) {
  const { t, locale } = useLocale();
  return (
    <div data-star-short>
      <div className="mb-3 flex items-center gap-3">
        <StarProgress coins={coins} price={buy.price} label={starName(pack, locale)} className="min-w-0 flex-1" />
        <button type="button" aria-pressed={buy.saving} onClick={() => buy.save(!buy.saving)} data-star-save
          className={cn("flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", buy.saving ? "bg-white text-black" : "bg-raised text-white")}>
          {buy.saving ? <Check aria-hidden className="size-4" strokeWidth={3} /> : <Target aria-hidden className="size-4" />}{t(buy.saving ? "starPacks.goal" : "starPacks.save")}
        </button>
      </div>
      <CoinTopUp short={buy.price - coins} coins={coins} itemSlug={starSlug(pack)} place="store" priced offerOnly onLeave={buy.toCoins} />
    </div>
  );
}

/**
 * One star outfit, the same from every place: the star celebrating in either shirt and everything inside. `buy`: for
 * this many coins; else it is already the player's (just bought, or opened again), to put on in one tap.
 */
export function StarPackWindow({ pack, shirt: first, buy, onClose }: { pack: StarPack; shirt: number; buy?: StarBuy | null; onClose: () => void }) {
  const { t, locale } = useLocale();
  const { skin } = useBuyer();
  const [shirt, setShirt] = useState(first);
  const { wear, busy: dressing } = useWearStarPack();
  const [worn, setWorn] = useState(false);
  const jersey = getAvatarPart(pack.shirts[shirt]!.id);
  const busy = buy?.busy === true || dressing;
  const has = (slot: string) => pack.parts.some((part) => part.slot === slot);
  const head = [t(has("facialHair") ? "starPacks.hairBeard" : "starPacks.hair"), ...(has("earwear") ? [t("starPacks.earring")] : [])].join(", ");
  // The shirt it is opened in stays first.
  const shirts = [first, ...pack.shirts.map((_, i) => i).filter((i) => i !== first)];
  const close = () => { if (!buy?.busy) onClose(); };
  // Back to the card it was opened from.
  const [from] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  // While it is being bought, or may have been unheard, the balance may already be the one after it: the store says.
  const short = buy && !buy.busy && buy.coins !== null && buy.coins < buy.price && !maybeOwned(starSlug(pack)) ? buy.coins : null;
  const action = buy && short !== null ? <Short pack={pack} buy={buy} coins={short} /> : buy ? (
    <button type="button" disabled={busy} onClick={buy.confirm} className={BUTTON} data-star-buy>
      {buy.busy && <Loader2 aria-hidden className="size-4 animate-spin" />}<span>{t("starPacks.getPack")}</span><StarPrice price={buy.price} size={22} />
    </button>
  ) : worn ? (
    <Link href="/play" onClick={onClose} className={BUTTON} data-star-play>{t("starPacks.playNow")}</Link>
  ) : (
    <button type="button" disabled={busy} onClick={() => void wear(pack, shirt).then(setWorn)} className={BUTTON} data-star-wear>
      {dressing && <Loader2 aria-hidden className="size-4 animate-spin" />}{t("starPacks.putOn")}
    </button>
  );
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent aria-describedby={undefined} onCloseAutoFocus={(event) => { event.preventDefault(); if (from?.isConnected) from.focus(); }} data-star-window={pack.id} data-star-state={buy ? "buy" : worn ? "worn" : "yours"}
        className="flex max-h-[calc(100dvh-1.5rem)] flex-col gap-0 overflow-hidden rounded-xl border-0 bg-store-card p-0 font-poppins text-white sm:max-w-[420px] md:grid md:max-w-[820px] md:grid-cols-2 md:grid-rows-[minmax(0,1fr)_auto] [&>button:last-child]:hidden">
        <ModalCloseButton label={t("common.close")} onClose={close} className="right-3 top-3 z-10 size-11 rtl:left-3 rtl:right-auto" />
        {/* On a phone the star scrolls with what is inside; wider, they stand side by side. */}
        <div className="min-h-0 flex-1 overflow-y-auto md:contents">
          <div className="relative h-[min(310px,38dvh)] md:row-span-2 md:h-full md:min-h-[min(500px,calc(100dvh-1.5rem))]"><StarScene pack={pack} shirt={shirt} skin={skin} live wide /></div>
          <div className="flex flex-col p-4 md:min-h-0 md:overflow-y-auto md:p-6 md:pt-16">
            <DialogTitle className="flex items-center gap-2 text-2xl font-extrabold leading-tight">
              {!buy && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-green"><Check aria-hidden className="size-4 text-black" strokeWidth={4} /></span>}
              {starName(pack, locale)}
            </DialogTitle>
            {!buy && <p className="mt-1.5 text-sm leading-snug text-white/70" role="status">{t(worn ? "starPacks.wearing" : "starPacks.yours")}</p>}
            {pack.shirts.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {shirts.map((i) => (
                  <button key={i} type="button" aria-pressed={i === shirt} disabled={busy} onClick={() => { setShirt(i); setWorn(false); }} data-star-shirt={i}
                    className={cn("min-h-11 rounded-lg px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", i === shirt ? "bg-white text-black" : "bg-raised text-white")}>
                    {shirtName(pack, i, locale)}
                  </button>
                ))}
              </div>
            )}
            <ul className="mt-3.5 grid grid-cols-3 gap-2">
              <Tile label={head}><Head pack={pack} skin={skin} /></Tile>
              <Tile label={pack.shirts.map((_, i) => shirtName(pack, i, locale)).join(", ")}>
                {pack.shirts.length > 1 && <Picture src={getAvatarPart(pack.shirts[1 - shirt]!.id)!.asset} className="absolute left-[34%] top-[6%] w-[62%] rotate-6 opacity-95" />}
                {jersey && <Picture src={jersey.asset} className={cn("absolute", pack.shirts.length > 1 ? "left-[4%] top-[18%] w-[72%] -rotate-3" : "w-[88%]")} />}
              </Tile>
              <Tile label={t("starPacks.celebration")}><StarCelebration pack={pack} shirt={shirt} skin={skin} className={cn("absolute bottom-[3%] left-1/2 -translate-x-1/2", AIRBORNE.has(pack.move) ? "h-[62%]" : "h-[88%]")} /></Tile>
              <Tile label={t("starPacks.boots")} padded><FigureItemIcon garment="boots" colors={pack.boots} className="size-full" /></Tile>
              <Tile label={t("starPacks.ball")} padded><Picture src={ballImage(starItemId(pack))} className="h-full" /></Tile>
              <Tile label={t("starPacks.stadium")}><StadiumPhoto id={starItemId(pack)} /></Tile>
            </ul>
          </div>
        </div>
        <div className="border-t border-line p-4 md:col-start-2 md:border-0 md:p-6 md:pt-0">{action}</div>
      </DialogContent>
    </Dialog>
  );
}
