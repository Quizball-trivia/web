"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import { Repeat2, X } from "lucide-react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { PackLabelsContext } from "./opening/labels";
import { StickerBack, StickerFace } from "./opening/StickerFace";
import { localName, toPackSticker } from "./packSticker";
import { useStickerActions, useStickerAlbum, type StickerAlbum, type StickerView } from "./stickers.api";

type Stage = { kind: "choose" } | { kind: "confirm"; target: StickerView } | { kind: "swapping"; target: StickerView; spent: StickerView[] } | { kind: "done"; target: StickerView; spent: StickerView[] };

const costOf = (s: StickerView, data: StickerAlbum) => (s.finish === "shiny" ? data.swapCost.shiny : data.swapCost.base);

/** The spares a swap would hand in: the most-copied first, ties by id (the server's rule, so the preview matches). */
function sparesFor(data: StickerAlbum, cost: number): StickerView[] {
  const spare = new Map(data.stickers.filter((s) => s.finish !== "extra").map((s) => [s.id, Math.max(0, (data.owned[s.id] ?? 0) - 1)]));
  const byId = new Map(data.stickers.map((s) => [s.id, s]));
  const out: StickerView[] = [];
  for (let left = cost; left > 0; left--) {
    let best: string | null = null;
    for (const [id, n] of spare) if (n > 0 && (best === null || n > spare.get(best)! || (n === spare.get(best)! && id < best))) best = id;
    if (!best) break;
    spare.set(best, spare.get(best)! - 1);
    out.push(byId.get(best)!);
  }
  return out;
}

/**
 * The Swap Desk, full screen: pick any missing card, see the spares that go, then they fly in and the card you chose
 * comes out. `startWith` opens straight on one card (from the album).
 */
export function SwapDesk({ data: initial, startWith = null, onClose }: { data: StickerAlbum; startWith?: string | null; onClose: () => void }) {
  const { t } = useLocale();
  const data = useStickerAlbum().data ?? initial;
  const reduce = useReducedMotion() ?? false;
  const { swap } = useStickerActions();
  const [stage, setStage] = useState<Stage>(() => {
    const target = startWith ? data.stickers.find((s) => s.id === startWith) : undefined;
    return target ? { kind: "confirm", target } : { kind: "choose" };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && stage.kind !== "swapping" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, stage.kind]);

  const go = async (target: StickerView) => {
    const preview = sparesFor(data, costOf(target, data));
    setStage({ kind: "swapping", target, spent: preview });
    const started = Date.now();
    try {
      const out = await swap(target.id);
      const byId = new Map(data.stickers.map((s) => [s.id, s]));
      const spent = Object.entries(out.spent).flatMap(([id, n]) => Array.from({ length: n }, () => byId.get(id)!).filter(Boolean));
      // Let the hand-in play out before the card comes back.
      await new Promise((r) => setTimeout(r, Math.max(0, (reduce ? 0 : handInMs(preview.length)) - (Date.now() - started))));
      setStage({ kind: "done", target, spent: spent.length ? spent : preview });
    } catch {
      toast.error(t("stickers.swapFailed"));
      setStage({ kind: "confirm", target });
    }
  };

  return createPortal(
    <PackLabelsContext.Provider value={{ fresh: t("stickers.tagNew"), spare: t("stickers.tagSpare"), shiny: t("stickers.shiny"), extra: t("stickers.extraGold") }}>
      <div className="fixed inset-0 z-[96] flex flex-col bg-[#050A18] font-poppins text-white" role="dialog" aria-modal="true" aria-label={t("stickers.swapTitle")} data-swap-desk={stage.kind}>
        <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div>
            <h2 className="text-[18px] font-extrabold uppercase tracking-[0.06em]">{t("stickers.swapTitle")}</h2>
            <p className="text-[12px] font-semibold text-white/55" data-swap-spares={data.spares}>{t("stickers.swapSubtitle", { count: String(data.spares), base: String(data.swapCost.base), shiny: String(data.swapCost.shiny) })}</p>
          </div>
          {stage.kind !== "swapping" && (
            <button type="button" onClick={onClose} aria-label={t("common.close")} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/15">
              <X className="size-5" aria-hidden />
            </button>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 sm:px-8">
          {stage.kind === "choose" && <Choose data={data} spares={data.spares} onPick={(target) => setStage({ kind: "confirm", target })} />}
          {stage.kind === "confirm" && (
            <Confirm data={data} target={stage.target} spares={data.spares} onBack={() => setStage({ kind: "choose" })} onSwap={() => void go(stage.target)} />
          )}
          {(stage.kind === "swapping" || stage.kind === "done") && (
            <Exchange data={data} target={stage.target} spent={stage.spent} done={stage.kind === "done"} reduce={reduce}
              onAnother={() => setStage({ kind: "choose" })} onClose={onClose} canAnother={data.spares >= data.swapCost.base} />
          )}
        </div>
      </div>
    </PackLabelsContext.Provider>,
    document.body,
  );

}

function Choose({ data, spares, onPick }: { data: StickerAlbum; spares: number; onPick: (s: StickerView) => void }) {
  const { t, locale } = useLocale();
  const missing = data.stickers.filter((s) => s.finish !== "extra" && !data.owned[s.id]);
  const pages = new Map<string, StickerView[]>();
  for (const s of missing) pages.set(s.page, [...(pages.get(s.page) ?? []), s]);
  if (missing.length === 0) return <p className="mt-10 text-center text-white/60">{t("stickers.swapNothingMissing")}</p>;
  return (
    <div className="mx-auto max-w-[980px]">
      <p className="mb-4 text-[13px] text-white/65">{t("stickers.swapChoose")}</p>
      {[...pages.entries()].map(([page, list]) => (
        <section key={page} className="mb-5">
          <h3 className="mb-2 text-[13px] font-bold uppercase tracking-wide text-white/80">{localName(list[0]!.pageName, locale)}</h3>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-6">
            {list.map((s) => {
              const cost = costOf(s, data);
              const can = spares >= cost;
              return (
                <button key={s.id} type="button" disabled={!can} onClick={() => onPick(s)} data-swap-pick={s.id}
                  className={cn("group relative text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 rounded-[8px]", !can && "cursor-not-allowed")}>
                  <span className={cn("block aspect-[3/4] transition", can ? "opacity-90 group-hover:opacity-100" : "opacity-35 grayscale")}>
                    <StickerFace s={toPackSticker(s, false, locale)} />
                  </span>
                  <span className={cn("absolute -right-1.5 -top-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold", can ? "bg-brand-yellow text-black" : "bg-white/15 text-white/70")}>
                    <Repeat2 className="size-3" aria-hidden />{cost}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function Confirm({ data, target, spares, onBack, onSwap }: { data: StickerAlbum; target: StickerView; spares: number; onBack: () => void; onSwap: () => void }) {
  const { t, locale } = useLocale();
  const cost = costOf(target, data);
  const going = sparesFor(data, cost);
  const can = spares >= cost;
  return (
    <div className="mx-auto flex max-w-[560px] flex-col items-center text-center" data-swap-confirm={target.id}>
      <div className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-brand-yellow">{t("stickers.swapYouGet")}</div>
      <div className="mt-3 aspect-[3/4] w-[min(52vw,210px)]"><StickerFace s={toPackSticker(target, true, locale)} /></div>
      <div className="mt-3 text-[18px] font-extrabold">{localName(target.name, locale)}</div>
      <div className="text-[12px] font-bold uppercase tracking-[0.12em] text-white/55">{target.code} · {localName(target.pageName, locale)}</div>
      <div className="mt-6 text-[12px] font-extrabold uppercase tracking-[0.16em] text-white/70">{t("stickers.swapYouGive", { count: String(cost) })}</div>
      <div className="mt-3 flex flex-wrap justify-center gap-1.5" data-swap-going={going.length}>
        {going.map((s, i) => (
          <span key={`${s.id}-${i}`} className="block aspect-[3/4] w-[54px] sm:w-[62px]"><StickerFace s={toPackSticker(s, false, locale)} /></span>
        ))}
      </div>
      <p className="mt-3 max-w-[420px] text-[12px] text-white/50">{t("stickers.swapWhich")}</p>
      <div className="mt-6 flex w-full flex-col items-center gap-3">
        <button type="button" disabled={!can} onClick={onSwap} data-swap-go
          className="inline-flex h-12 w-full max-w-[300px] items-center justify-center gap-2 rounded-[14px] bg-brand-yellow text-[15px] font-extrabold uppercase text-black hover:bg-brand-yellow-deep disabled:opacity-40">
          <Repeat2 className="size-5" aria-hidden />{t("stickers.swapFor", { count: String(cost) })}
        </button>
        <button type="button" onClick={onBack} className="text-[13px] font-semibold text-white/65 hover:text-white">{t("stickers.swapPickOther")}</button>
      </div>
    </div>
  );
}

const DEAL_START = 0.15;
const DEAL_FLY = 0.42;
const dealGap = (n: number) => Math.min(0.13, 1 / Math.max(1, n));
/** How long the spares take to land on the slot; the card turns over only after this. */
const handInMs = (n: number) => (DEAL_START + (n - 1) * dealGap(n) + DEAL_FLY + 0.2) * 1000;

const CARD_W = 180;
const CARD_H = 240;

/**
 * The trade: the empty album slot waits in the middle, the spares are dealt onto it one by one, the stack folds into
 * one card that turns over to the one you chose, and it drops into its place on a small copy of the album page.
 */
function Exchange({ data, target, spent, done, reduce, onAnother, onClose, canAnother }: {
  data: StickerAlbum; target: StickerView; spent: StickerView[]; done: boolean; reduce: boolean; onAnother: () => void; onClose: () => void; canAnother: boolean;
}) {
  const { t, locale } = useLocale();
  const n = spent.length;
  const gap = dealGap(n);
  const [landed, setLanded] = useState(reduce ? n : 0);
  useEffect(() => {
    if (reduce) return;
    const timers = Array.from({ length: n }, (_, i) => setTimeout(() => setLanded((v) => Math.max(v, i + 1)), (DEAL_START + i * gap + DEAL_FLY) * 1000));
    return () => timers.forEach(clearTimeout);
  }, [n, gap, reduce]);

  const fan = useMemo(() => spent.map((_, i) => {
    const mid = (n - 1) / 2;
    return { x: (i - mid) * Math.min(34, 260 / Math.max(1, n)), y: 250 + Math.abs(i - mid) * 6, r: (i - mid) * 5 };
  }), [spent, n]);
  const page = useMemo(() => data.stickers.filter((s) => s.page === target.page && s.finish !== "extra").sort((a, b) => a.code.localeCompare(b.code)), [data.stickers, target.page]);
  const before = page.filter((s) => s.id !== target.id && (data.owned[s.id] ?? 0) > 0).length;

  return (
    <div className="flex flex-col items-center pt-[6vh] text-center" data-swap-exchange={done ? "done" : "swapping"}>
      <div className="relative" style={{ width: CARD_W + 120, height: CARD_H + 40 }}>
        <div className="absolute left-1/2 top-1/2 flex flex-col items-center justify-center rounded-[12px] border-2 border-dashed border-white/25 bg-white/[0.03]"
          style={{ width: CARD_W, height: CARD_H, marginLeft: -CARD_W / 2, marginTop: -CARD_H / 2 }}>
          <span className="font-poppins text-[22px] font-extrabold text-white/35">{target.code}</span>
        </div>

        {spent.map((s, i) => (
          <motion.span key={i} className="absolute left-1/2 top-1/2 block" style={{ width: CARD_W, height: CARD_H, marginLeft: -CARD_W / 2, marginTop: -CARD_H / 2, zIndex: 1 + i }}
            initial={reduce ? false : { x: fan[i]!.x, y: fan[i]!.y, rotate: fan[i]!.r, scale: 0.36, opacity: 0 }}
            animate={done
              ? { x: 0, y: 0, rotate: 0, scale: 0.97, opacity: 0, transition: { duration: 0.22, ease: "easeIn" } }
              : { x: (i % 2 ? 1 : -1) * Math.min(i, 4), y: -i * 1.4, rotate: (i % 2 ? 1 : -1) * (1 + (i % 3)), scale: 1, opacity: 1,
                  transition: { delay: DEAL_START + i * gap, duration: DEAL_FLY, ease: [0.2, 0.8, 0.25, 1] } }}>
            <StickerFace s={toPackSticker(s, false, locale)} />
          </motion.span>
        ))}

        {done && (
          <motion.div className="absolute left-1/2 top-1/2" style={{ width: CARD_W, height: CARD_H, marginLeft: -CARD_W / 2, marginTop: -CARD_H / 2, zIndex: 50, perspective: 900 }}
            initial={reduce ? false : { scale: 0.97 }} animate={{ scale: [0.97, 1.05, 1] }} transition={{ duration: 0.7, delay: 0.15, times: [0, 0.55, 1] }}>
            <motion.div className="relative size-full" style={{ transformStyle: "preserve-3d" }}
              initial={reduce ? false : { rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ delay: 0.15, duration: 0.6, ease: [0.3, 0, 0.2, 1] }}>
              <div className="absolute inset-0" style={{ backfaceVisibility: "hidden" }}><StickerFace s={toPackSticker(target, true, locale)} sweepDelay={reduce ? undefined : 0.85} shine /></div>
              <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}><StickerBack /></div>
            </motion.div>
          </motion.div>
        )}
      </div>

      {done ? (
        <motion.div className="mt-6 flex flex-col items-center gap-3" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }}>
          <div className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-brand-yellow">{t("stickers.swapDone")}</div>
          <div className="text-[20px] font-extrabold">{localName(target.name, locale)}</div>
          <div className="mt-1 rounded-[12px] bg-white/[0.05] px-3 py-2.5" data-swap-page>
            <div className="mb-2 flex items-center justify-between gap-6 text-[11px] font-bold uppercase tracking-[0.12em] text-white/60">
              <span>{localName(target.pageName, locale)}</span>
              <span className="tabular-nums">
                <span className="text-white/40">{before}</span> → <span className="text-white">{before + 1}</span> / {page.length}
              </span>
            </div>
            <div className="flex gap-1.5">
              {page.map((s) => s.id === target.id ? (
                <motion.span key={s.id} className="block h-[46px] w-[34px] rounded-[4px] ring-2 ring-brand-yellow"
                  initial={reduce ? false : { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.05, type: "spring", stiffness: 420, damping: 18 }}>
                  <StickerFace s={toPackSticker(s, false, locale)} />
                </motion.span>
              ) : (data.owned[s.id] ?? 0) > 0 ? (
                <span key={s.id} className="block h-[46px] w-[34px]"><StickerFace s={toPackSticker(s, false, locale)} /></span>
              ) : (
                <span key={s.id} className="block h-[46px] w-[34px] rounded-[4px] border border-dashed border-white/20" />
              ))}
            </div>
          </div>
          {canAnother && (
            <button type="button" onClick={onAnother} data-swap-another className="mt-2 h-11 w-[260px] rounded-[14px] bg-white/10 text-[14px] font-bold uppercase hover:bg-white/15">{t("stickers.swapAnother")}</button>
          )}
          <button type="button" onClick={onClose} data-swap-close className="h-12 w-[260px] rounded-[14px] bg-brand-yellow text-[15px] font-extrabold uppercase text-black hover:bg-brand-yellow-deep">{t("stickers.swapBackToAlbum")}</button>
        </motion.div>
      ) : (
        <div className="mt-6 text-[13px] font-bold uppercase tracking-[0.14em] text-white/60">
          {t("stickers.swapping")} <span className="tabular-nums text-white" data-swap-count>{landed} / {n}</span>
        </div>
      )}
    </div>
  );
}
