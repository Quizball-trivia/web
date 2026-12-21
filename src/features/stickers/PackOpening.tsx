"use client";

import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { X } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { TICKET_STRIPES } from "@/features/season-road/SeasonRoadBanners";
import { BowlDraw } from "./opening/BowlDraw";
import { EnvelopeScene, EnvelopeSheet } from "./opening/EnvelopeSheet";
import { PacketTear } from "./opening/PacketTear";
import { packKindOf } from "./PackFront";
import { PackLabelsContext, Spread, spreadSlots, type Place, type PlayProps, type Size } from "./opening/shared";
import { TunnelScene, TunnelWalkout } from "./opening/TunnelWalkout";
import type { PackSticker } from "./opening/fixtures";
import { toPackStickers } from "./packSticker";
import { useStickerActions, type GrantSource, type StickerGrant } from "./stickers.api";

type Style = "packet" | "bowl" | "tunnel" | "envelope";
const STYLES: Record<Style, { place: Place; Play: ComponentType<PlayProps> }> = {
  packet: { place: "top", Play: PacketTear },
  bowl: { place: "center", Play: BowlDraw },
  tunnel: { place: "bottom", Play: TunnelWalkout },
  envelope: { place: "top", Play: EnvelopeSheet },
};

/** Every pack is torn open (its wrapper says where it came from: Matchday, Road, Rank); single cards come from the bowl. */
export const STYLE_BY_SOURCE: Record<GrantSource, Style> = { buy: "packet", tier: "packet", road: "packet", welcome: "packet", drop: "bowl", swap: "bowl" };

type Stage = "loading" | "play" | "done" | "skipped" | "failed";

/**
 * One pack opening, full screen: asks the server to open it (a repeat answers with the same stickers), plays the
 * source's wrapper, then the spread with what was new. `next` opens the following unopened pack in place.
 */
export function PackOpening({ grant, queue = [], onClose }: { grant: StickerGrant; queue?: StickerGrant[]; onClose: () => void }) {
  const { t, locale } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const { open } = useStickerActions();
  const [current, setCurrent] = useState(grant);
  const [rest, setRest] = useState(queue);
  const [pack, setPack] = useState<PackSticker[] | null>(null);
  const [stage, setStage] = useState<Stage>("loading");
  const [size, setSize] = useState<Size | null>(null);

  useEffect(() => {
    let live = true;
    open(current.id)
      .then(({ grant: opened, stickers }) => {
        if (!live) return;
        setPack(toPackStickers(opened.contents ?? [], stickers, locale));
        setStage(reduce ? "skipped" : "play");
      })
      .catch(() => live && setStage("failed"));
    return () => {
      live = false;
    };
  }, [current.id, open, locale, reduce]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const stageRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e!.contentRect.width), h: Math.round(e!.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const style = STYLES[STYLE_BY_SOURCE[current.source]];
  const slots = useMemo(() => (size && pack ? spreadSlots(pack.length, size, style.place) : []), [size, pack, style.place]);
  const onDone = useCallback(() => setStage((s) => (s === "play" ? "done" : s)), []);
  const fresh = pack?.filter((s) => s.isNew && s.finish !== "extra").length ?? 0;
  const spares = pack?.filter((s) => !s.isNew).length ?? 0;
  const extra = pack?.some((s) => s.finish === "extra") ?? false;

  const openNext = () => {
    const [next, ...others] = rest;
    if (!next) return;
    setPack(null);
    setStage("loading");
    setRest(others);
    setCurrent(next);
  };

  const Play = style.Play;
  const headline =
    current.source === "tier" && current.detail.tier
      ? t("stickers.from.tier", { tier: t(`tiers.${current.detail.tier}` as never) })
      : current.source === "road" && current.detail.level
        ? t("stickers.from.road", { level: String(current.detail.level) })
        : t(`stickers.from.${current.source === "tier" || current.source === "road" ? "pack" : current.source}` as never);

  return createPortal(
    <div className="fixed inset-0 z-[90] flex flex-col items-center gap-3 bg-[#050A18]/95 px-3 py-4 font-poppins text-white sm:gap-4 sm:px-6 sm:py-6"
      role="dialog" aria-modal="true" aria-label={headline} data-pack-opening={current.source} data-state={stage}>
      <div className="flex w-full max-w-[1040px] items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-[16px] font-extrabold uppercase leading-tight tracking-[0.06em] sm:text-[18px]">{headline}</h2>
          {rest.length > 0 && <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">{t("stickers.morePacks", { count: String(rest.length) })}</div>}
        </div>
        <button type="button" onClick={onClose} aria-label={t("common.close")} data-pack-close
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <PackLabelsContext.Provider value={{ fresh: t("stickers.tagNew"), spare: t("stickers.tagSpare"), shiny: t("stickers.shiny"), extra: t("stickers.extraGold") }}>
        <div ref={stageRef} className="relative min-h-0 w-full max-w-[1040px] flex-1 overflow-hidden rounded-[20px] sm:max-h-[560px]"
          style={{ backgroundColor: "#070D1F", backgroundImage: TICKET_STRIPES }} data-stage>
          {stage === "failed" && <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white/70">{t("stickers.openFailed")}</p>}
          {size && pack && slots.length > 0 && (stage === "play" ? (
            <Play key={current.id} pack={pack} kind={packKindOf(current.source)} size={size} slots={slots} onDone={onDone} />
          ) : stage === "done" || stage === "skipped" ? (
            <>
              {STYLE_BY_SOURCE[current.source] === "tunnel" && <TunnelScene size={size} slots={slots} live={false} />}
              {STYLE_BY_SOURCE[current.source] === "envelope" && <EnvelopeScene size={size} pack={pack} />}
              <Spread key={`spread-${current.id}`} pack={pack} slots={slots} sweep={stage === "skipped" && !reduce} />
            </>
          ) : null)}
        </div>
      </PackLabelsContext.Provider>

      <div className="flex min-h-11 w-full max-w-[1040px] flex-wrap items-center justify-center gap-3 pb-[env(safe-area-inset-bottom)]">
        {stage === "play" ? (
          <button type="button" onClick={() => setStage("skipped")} data-pack-skip
            className="h-10 rounded-full bg-white/10 px-6 text-[12px] font-bold uppercase tracking-wide text-white/80 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
            {t("stickers.skip")}
          </button>
        ) : stage === "done" || stage === "skipped" ? (
          <>
            <span className="text-[13px] font-bold sm:text-[14px]" data-pack-summary>
              <span className="text-brand-yellow">{t("stickers.newCount", { count: String(fresh) })}</span>
              <span className="text-white/35"> · </span>
              <span>{t("stickers.spareCount", { count: String(spares) })}</span>
              {extra && <span className="ml-2 rounded-full bg-[#E2B53A] px-2.5 py-1 text-[11px] font-extrabold uppercase leading-none tracking-[0.08em] text-[#2A1D00]">{t("stickers.extraGold")}</span>}
            </span>
            {rest.length > 0 ? (
              <button type="button" onClick={openNext} data-pack-next
                className="h-10 rounded-full bg-brand-yellow px-6 text-[12px] font-extrabold uppercase text-[#0B1220] hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
                {t("stickers.openNext")}
              </button>
            ) : (
              <button type="button" onClick={onClose} data-pack-done
                className="h-10 rounded-full bg-brand-yellow px-6 text-[12px] font-extrabold uppercase text-[#0B1220] hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
                {t("stickers.done")}
              </button>
            )}
          </>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
