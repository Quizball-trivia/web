"use client";

/**
 * After a result (the reward sheet): a loose sticker that dropped falls in and turns over; a pack earned from a rank
 * tier or a Road level waits with an Open button. Each grant shows once per browser session, then is marked seen.
 */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import { useLocale } from "@/contexts/LocaleContext";
import { SEASON_3_ENABLED } from "@/lib/config";
import { PackArt } from "./PackArt";
import { PackOpening } from "./PackOpening";
import { PackLabelsContext } from "./opening/labels";
import { StickerBack, StickerFace } from "./opening/StickerFace";
import { localName, toPackSticker } from "./packSticker";
import { useNewStickers, type StickerGrant, type StickerView } from "./stickers.api";

const SHOWN_KEY = "qb.stickers.shown";
const shownSet = (): Set<string> => {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(SHOWN_KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
};
const remember = (ids: string[]) => {
  try {
    sessionStorage.setItem(SHOWN_KEY, JSON.stringify([...shownSet(), ...ids].slice(-200)));
  } catch {
    // Session only.
  }
};

export function StickerDropStrip({ className }: { className?: string }) {
  const { t, locale } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const { grants, stickers, markSeen } = useNewStickers(SEASON_3_ENABLED);
  const [already] = useState<Set<string>>(shownSet);
  const [opening, setOpening] = useState<StickerGrant | null>(null);
  const [opened, setOpened] = useState<Set<string>>(() => new Set());
  const incoming = useMemo(() => grants.filter((g) => !already.has(g.id)), [grants, already]);
  // What this sheet has shown stays on it: once marked seen (or after a pack opens) the server stops listing them.
  const [kept, setKept] = useState<{ grants: StickerGrant[]; stickers: StickerView[] }>({ grants: [], stickers: [] });
  const added = incoming.filter((g) => !kept.grants.some((k) => k.id === g.id));
  if (added.length > 0) {
    setKept({ grants: [...kept.grants, ...added], stickers: [...kept.stickers, ...stickers.filter((x) => !kept.stickers.some((k) => k.id === x.id))] });
  }
  const sent = useRef(new Set<string>());
  useEffect(() => {
    const unsent = kept.grants.filter((g) => !sent.current.has(g.id)).map((g) => g.id);
    if (unsent.length === 0) return;
    unsent.forEach((id) => sent.current.add(id));
    remember(unsent);
    void markSeen(unsent);
  }, [kept.grants, markSeen]);
  const fresh = kept.grants;
  if (fresh.length === 0) return null;
  const byId = new Map(kept.stickers.map((s) => [s.id, s]));
  const drops = fresh.filter((g) => g.source === "drop");
  const packs = fresh.filter((g) => g.kind === "pack" && !opened.has(g.id));

  return (
    <PackLabelsContext.Provider value={{ fresh: t("stickers.tagNew"), spare: t("stickers.tagSpare"), shiny: t("stickers.shiny"), extra: t("stickers.extraGold") }}>
      <div className={className} data-sticker-drops>
        <ul className="flex flex-col gap-2 rounded-2xl border border-brand-yellow/25 bg-brand-yellow/[0.06] p-3">
          {drops.map((g, i) => {
            const c = g.contents?.[0];
            const view = c ? byId.get(c.id) : undefined;
            if (!c || !view) return null;
            return (
              <li key={g.id} className="flex items-center gap-3" data-sticker-drop={view.id}>
                <motion.div className="relative h-[60px] w-[45px] shrink-0" style={{ perspective: 600 }}
                  initial={reduce ? false : { y: -36, opacity: 0, rotate: -10 }} animate={{ y: 0, opacity: 1, rotate: 0 }}
                  transition={{ delay: reduce ? 0 : 0.25 + 0.15 * i, type: "spring", stiffness: 260, damping: 18 }}>
                  <motion.div className="relative size-full" style={{ transformStyle: "preserve-3d" }}
                    initial={reduce ? false : { rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ delay: reduce ? 0 : 0.7 + 0.15 * i, duration: 0.42 }}>
                    <div className="absolute inset-0" style={{ backfaceVisibility: "hidden" }}><StickerFace s={toPackSticker(view, c.isNew, locale)} /></div>
                    <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}><StickerBack /></div>
                  </motion.div>
                </motion.div>
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-extrabold uppercase tracking-wide text-brand-yellow">{t("stickers.dropTitle")}</div>
                  <div className="truncate text-[14px] font-bold text-white">
                    {view.code} · {localName(view.name, locale)}
                    <span className={c.isNew ? "ml-2 text-brand-yellow" : "ml-2 text-white/50"}>{c.isNew ? t("stickers.tagNew") : t("stickers.tagSpare")}</span>
                  </div>
                </div>
                <Link href="/stickers" className="shrink-0 text-[12px] font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline">{t("stickers.openAlbum")}</Link>
              </li>
            );
          })}
          {packs.map((g, i) => (
            <motion.li key={g.id} className="flex items-center gap-3" data-sticker-pack-earned={g.source}
              initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduce ? 0 : 0.2 + 0.12 * (drops.length + i), type: "spring", stiffness: 260, damping: 20 }}>
              <PackArt className="h-[56px] w-[41px] shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-extrabold uppercase tracking-wide text-brand-yellow">{t("stickers.packEarned")}</div>
                <div className="truncate text-[14px] font-bold text-white">
                  {g.source === "tier" && g.detail.tier ? t("stickers.from.tier", { tier: t(`tiers.${g.detail.tier}` as never) }) : t("stickers.from.road", { level: String(g.detail.level ?? "") })}
                </div>
              </div>
              <button type="button" onClick={() => setOpening(g)} data-open-earned={g.id}
                className="h-9 shrink-0 rounded-[10px] bg-brand-yellow px-4 text-[13px] font-bold text-black hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
                {t("stickers.open")}
              </button>
            </motion.li>
          ))}
        </ul>
        {opening && <PackOpening key={opening.id} grant={opening} onClose={() => { setOpened((s) => new Set(s).add(opening.id)); setOpening(null); }} />}
      </div>
    </PackLabelsContext.Provider>
  );
}
