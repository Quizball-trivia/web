"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { useLocale } from "@/contexts/LocaleContext";
import { useShowingMoment } from "@/stores/moment.store";
import { PackArt } from "./PackArt";
import { packKindOf } from "./PackFront";
import { PackOpening } from "./PackOpening";
import { PackLabelsContext } from "./opening/labels";
import { StickerBack, StickerFace } from "./opening/StickerFace";
import { localName, toPackSticker } from "./packSticker";
import { useNewStickers, useStickerAlbum, type StickerGrant, type StickerView } from "./stickers.api";

const DEMO_KEY = "qb.panini.demo";

/** Local builds only: show a preview card after every finish, so the moment can be checked on every result screen. */
export function paniniDemoOn(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  try {
    return localStorage.getItem(DEMO_KEY) === "1";
  } catch {
    return false;
  }
}

export function setPaniniDemo(on: boolean): void {
  try {
    if (on) localStorage.setItem(DEMO_KEY, "1");
    else localStorage.removeItem(DEMO_KEY);
  } catch {
    // Storage blocked: the preview stays off.
  }
}

type Step = { grant: StickerGrant; preview?: boolean };

/**
 * After a finish, over the game's own result screen: each Panini card that dropped falls in face down, turns over
 * and shines; each pack earned (rank tier, Road level) can be opened on the spot or kept for the album. Nothing new:
 * closes at once and the reward sheet follows.
 */
export function PaniniMoment({ onClose, forcePreview = false }: { onClose: () => void; forcePreview?: boolean }) {
  const { t } = useLocale();
  const { grants, stickers, markSeen, ready } = useNewStickers(true);
  const demo = forcePreview || paniniDemoOn();
  const album = useStickerAlbum(true);
  const [seed] = useState(() => Math.random());
  const [index, setIndex] = useState(0);
  const [opening, setOpening] = useState<StickerGrant | null>(null);
  const sent = useRef(false);

  const real = useMemo<Step[]>(() => {
    const drops = grants.filter((g) => g.source === "drop" && g.contents?.length);
    const packs = grants.filter((g) => g.kind === "pack" && !g.opened && (g.source === "tier" || g.source === "road"));
    return [...drops, ...packs].map((grant) => ({ grant }));
  }, [grants]);

  const preview = useMemo<{ step: Step; views: StickerView[] } | null>(() => {
    const data = album.data;
    if (!demo || !data) return null;
    const pool = data.stickers.filter((s) => s.finish !== "extra");
    const pick = pool[Math.floor(seed * pool.length)];
    if (!pick) return null;
    const grant: StickerGrant = { id: "preview", kind: "single", source: "drop", detail: {}, createdAt: "", opened: true, contents: [{ id: pick.id, isNew: !data.owned[pick.id] }] };
    return { step: { grant, preview: true }, views: data.stickers };
  }, [demo, album.data, seed]);

  const waiting = !ready || (demo && album.isLoading);
  const steps = !waiting && real.length === 0 && preview ? [preview.step] : real;
  const views = real.length ? stickers : preview?.views ?? [];

  useEffect(() => {
    if (waiting || sent.current || real.length === 0) return;
    sent.current = true;
    void markSeen(real.map((s) => s.grant.id));
  }, [waiting, real, markSeen]);

  useEffect(() => {
    if (!waiting && steps.length === 0) onClose();
  }, [waiting, steps.length, onClose]);

  if (waiting || steps.length === 0 || typeof document === "undefined") return null;
  const step = steps[Math.min(index, steps.length - 1)]!;
  const next = () => (index + 1 < steps.length ? setIndex(index + 1) : onClose());

  return createPortal(
    <PackLabelsContext.Provider value={{ fresh: t("stickers.tagNew"), spare: t("stickers.tagSpare"), shiny: t("stickers.shiny"), extra: t("stickers.extraGold") }}>
      <MomentShell onClose={onClose}>
        <AnimatePresence mode="wait">
          {step.grant.kind === "pack" ? (
            <PackStep key={step.grant.id} grant={step.grant} onOpen={() => setOpening(step.grant)} onLater={next} />
          ) : (
            <CardStep key={`${step.grant.id}:${index}`} grant={step.grant} views={views} preview={!!step.preview} onNext={next} spares={album.data?.spares ?? null} swapCost={album.data?.swapCost.base ?? null} />
          )}
        </AnimatePresence>
        {steps.length > 1 && (
          <div className="mt-4 text-center font-poppins text-[12px] font-bold tabular-nums text-white/45" data-panini-step>{index + 1} / {steps.length}</div>
        )}
      </MomentShell>
      {opening && <PackOpening key={opening.id} grant={opening} onClose={() => { setOpening(null); next(); }} />}
    </PackLabelsContext.Provider>,
    document.body,
  );
}

function MomentShell({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const onTop = useShowingMoment("moment");
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.div
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center overflow-y-auto bg-[#050A18] px-5 py-8 font-poppins text-white"
      role="dialog" aria-modal="true" aria-label="Shmanini" data-panini-moment
      initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.2 }}
      onKeyDown={(e) => { if (onTop() && e.key === "Escape") { e.stopPropagation(); onClose(); } }}
    >
      {children}
    </motion.div>
  );
}

function CardStep({ grant, views, preview, onNext, spares, swapCost }: { grant: StickerGrant; views: StickerView[]; preview: boolean; onNext: () => void; spares: number | null; swapCost: number | null }) {
  const { t, locale } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const c = grant.contents?.[0];
  const view = c ? views.find((v) => v.id === c.id) : undefined;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  if (!c || !view) return null;
  const card = toPackSticker(view, c.isNew, locale);
  const d = reduce ? 0 : 1;
  return (
    <motion.div className="flex w-full max-w-[360px] flex-col items-center text-center" exit={reduce ? undefined : { opacity: 0, y: -20 }} data-panini-card={view.id}>
      <motion.div className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-brand-yellow"
        initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * d }}>
        {grant.detail.firstWin ? t("stickers.firstWinTitle") : t("stickers.dropTitle")}{preview && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[10px] tracking-[0.1em] text-white/70">Preview</span>}
      </motion.div>
      <motion.div className="relative mt-5 aspect-[3/4] w-[min(64vw,250px)]" style={{ perspective: 900 }}
        initial={reduce ? false : { y: "-80vh", rotate: -24, scale: 1.15 }} animate={{ y: 0, rotate: 0, scale: 1 }}
        transition={{ delay: 0.25 * d, type: "spring", stiffness: 140, damping: 15 }}>
        <motion.div className="relative size-full" style={{ transformStyle: "preserve-3d" }}
          initial={reduce ? false : { rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ delay: 1.05 * d, duration: 0.6, ease: [0.3, 0, 0.2, 1] }}>
          <div className="absolute inset-0" style={{ backfaceVisibility: "hidden" }}><StickerFace s={card} sweepDelay={reduce ? undefined : 1.7} shine /></div>
          <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}><StickerBack /></div>
        </motion.div>
        <motion.span className={c.isNew
          ? "absolute -right-3 -top-3 rounded-full bg-brand-yellow px-3 py-1 text-[13px] font-extrabold uppercase text-black"
          : "absolute -right-3 -top-3 rounded-full bg-white px-3 py-1 text-[13px] font-extrabold uppercase text-[#0B1220]"}
          initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.75 * d, type: "spring", stiffness: 420, damping: 14 }} data-panini-tag={c.isNew ? "new" : "spare"}>
          {c.isNew ? t("stickers.tagNew") : t("stickers.tagSpare")}
        </motion.span>
      </motion.div>
      <motion.div className="mt-5" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 * d }}>
        <div className="text-[20px] font-extrabold leading-tight">{localName(view.name, locale)}</div>
        <div className="mt-1 text-[12px] font-bold uppercase tracking-[0.12em] text-white/55">{view.code} · {localName(view.pageName, locale)}</div>
        {!c.isNew && spares !== null && swapCost !== null && (
          <p className="mx-auto mt-3 max-w-[300px] rounded-[12px] bg-white/[0.06] px-3 py-2 text-[13px] font-semibold leading-snug text-white/80" data-spare-line>
            {spares >= swapCost
              ? t("stickers.spareReady", { count: String(spares), cost: String(swapCost) })
              : t("stickers.spareProgress", { count: String(spares), cost: String(swapCost) })}
          </p>
        )}
      </motion.div>
      <motion.div className="mt-6 flex w-full flex-col items-center gap-3" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9 * d }}>
        <button ref={button} type="button" onClick={onNext} data-panini-next
          className="h-12 w-full max-w-[280px] rounded-[14px] bg-brand-yellow text-[15px] font-extrabold uppercase text-black hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
          {t("stickers.continue")}
        </button>
        <Link href="/stickers" className="text-[13px] font-semibold text-white/65 underline-offset-4 hover:text-white hover:underline">{t("stickers.openAlbum")}</Link>
      </motion.div>
    </motion.div>
  );
}

function PackStep({ grant, onOpen, onLater }: { grant: StickerGrant; onOpen: () => void; onLater: () => void }) {
  const { t } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  const why = grant.source === "tier" && grant.detail.tier
    ? t("stickers.from.tier", { tier: t(`tiers.${grant.detail.tier}` as never) })
    : t("stickers.from.road", { level: String(grant.detail.level ?? "") });
  const d = reduce ? 0 : 1;
  return (
    <motion.div className="flex w-full max-w-[360px] flex-col items-center text-center" exit={reduce ? undefined : { opacity: 0, y: -20 }} data-panini-pack={grant.source}>
      <div className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-brand-yellow">{t("stickers.packEarned")}</div>
      <div className="mt-1 text-[20px] font-extrabold">{why}</div>
      <motion.div className="mt-6 w-[min(44vw,170px)]"
        initial={reduce ? false : { y: "-80vh", rotate: 18 }} animate={{ y: 0, rotate: [18, 18, -6, 4, 0] }}
        transition={{ delay: 0.2 * d, duration: 1.1 * d || 0.01, times: [0, 0.55, 0.72, 0.86, 1], y: { delay: 0.2 * d, type: "spring", stiffness: 140, damping: 15 } }}>
        <PackArt kind={packKindOf(grant.source)} className="aspect-[5/7] w-full" />
      </motion.div>
      <motion.div className="mt-7 flex w-full flex-col items-center gap-3" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 * d }}>
        <button ref={button} type="button" onClick={onOpen} data-panini-open
          className="h-12 w-full max-w-[280px] rounded-[14px] bg-brand-yellow text-[15px] font-extrabold uppercase text-black hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
          {t("stickers.openNow")}
        </button>
        <button type="button" onClick={onLater} data-panini-later className="text-[13px] font-semibold text-white/65 underline-offset-4 hover:text-white hover:underline">
          {t("stickers.later")}
        </button>
      </motion.div>
    </motion.div>
  );
}
