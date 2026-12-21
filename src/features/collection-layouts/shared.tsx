"use client";

import type { MessageKey } from "@/lib/i18n/messages";

/* eslint-disable @next/next/no-img-element -- dev-data sticker art at many small sizes */

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { createContext, useContext, useMemo, type CSSProperties, type ReactNode } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { artUrl, type PaniniPage, type PaniniSticker } from "@/features/flair/proto/panini/data";
import type { PlayerAlbum } from "@/features/profile/season3/collection/album";
import { ItemThumb } from "@/features/profile/season3/collection/ItemThumb";
import { LockIcon } from "@/features/season-road/art/RoadArt";
import { useLocale } from "@/contexts/LocaleContext";
import { fill, useFlairCopy, type FlairCopy } from "@/features/flair/copy";
import { badgeName, displayParams } from "@/features/flair/display";
import { GoldMark } from "@/features/flair/PlayerTitle";
import { WL_FRAME_PARTS } from "@/lib/avatars/frames";
import { howLine } from "@/features/profile/season3/collection/entry";
import { cn } from "@/lib/utils";
import { useNewKeys } from "@/features/unlock/newUnlocks";
import { NewTag } from "@/features/unlock/NewDot";
import type { AvatarCustomization } from "@/types/game";
import type { LayoutData } from "./data";
import { allHref, type Group, type TabLayout } from "./preview";
import type { Collectible } from "./model";

export const POP = { fontFamily: "'Poppins', sans-serif" } as const;

interface Lab {
  data: LayoutData;
  owner: AvatarCustomization | null;
  /** The one item that plays (hovered on desktop / selected). */
  active: string | null;
  setActive: (key: string | null) => void;
  open: (c: Collectible) => void;
  openSticker: (page: PaniniPage, sticker: PaniniSticker) => void;
  /** Inside the profile: the layout shown and whose profile it is (null: the viewer's own). */
  nav?: { layout: TabLayout; owner: string | null };
}

export const LabContext = createContext<Lab | null>(null);
export function useLab(): Lab {
  const lab = useContext(LabContext);
  if (!lab) throw new Error("useLab outside the collection layouts lab");
  return lab;
}

export type LockLook = "dim" | "silhouette" | "ghost";

const LOCK_FILTER: Record<LockLook, CSSProperties> = {
  dim: { filter: "grayscale(0.8) brightness(0.72) contrast(1.05)" },
  silhouette: { filter: "brightness(0) drop-shadow(0 0 0.6px rgba(210,235,245,0.75)) drop-shadow(0 0 5px rgba(120,190,215,0.22))", opacity: 0.92 },
  ghost: { filter: "grayscale(1) brightness(1.4) contrast(0.7)", opacity: 0.2 },
};

/** An item's picture: full colour when earned; locked ones dimmed, as a lit-edge silhouette or a faint print. */
export function Art({ c, lock = "dim", lockStyle, className, still = true }: { c: Collectible; lock?: LockLook; lockStyle?: CSSProperties; className?: string; still?: boolean }) {
  const { owner, active } = useLab();
  const reduce = usePrefersReducedMotion();
  const playing = active === c.key && !reduce;
  return (
    <div className={cn("relative size-full", className)} style={c.owned ? undefined : lockStyle ?? LOCK_FILTER[lock]}>
      <ItemThumb entry={c.entry} owner={owner} still={still} playing={playing} />
    </div>
  );
}

/** A tappable item: tap opens the item sheet; a mouse hover plays it. */
/** Just earned and not looked at before this visit (the member's own Collection only): tagged "New", shown first. */
export function useIsNew(): (c: Collectible) => boolean {
  const { data } = useLab();
  const keys = useNewKeys();
  return (c) => data.isSelf && c.owned && keys.has(c.key);
}

export function newFirst(list: Collectible[], isNew: (c: Collectible) => boolean): Collectible[] {
  return [...list.filter(isNew), ...list.filter((c) => !isNew(c))];
}

export function Tap({ c, children, className, style, label }: { c: Collectible; children: ReactNode; className?: string; style?: CSSProperties; label?: string }) {
  const { open, setActive } = useLab();
  const { t } = useLocale();
  const isNew = useIsNew()(c);
  const name = label ?? c.name;
  return (
    <button type="button" onClick={() => open(c)} aria-label={isNew ? `${name}, ${t("profileCollection.collection.isNew")}` : name} data-collectible={c.key} data-owned={c.owned || undefined}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setActive(c.key); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setActive(null); }}
      onFocus={() => setActive(c.key)} onBlur={() => setActive(null)}
      className={cn("group relative block text-left outline-none focus-visible:ring-2 focus-visible:ring-white/70", className)} style={style}>
      {children}
      {isNew && <NewTag className="absolute left-0.5 top-0.5 z-[2]" aria-hidden />}
    </button>
  );
}

export function Lock({ className }: { className?: string }) {
  return <LockIcon className={cn("size-3 text-white/70", className)} />;
}

export function Bar({ value, target, color = "hsl(var(--brand-yellow))", className, track = "rgba(255,255,255,0.08)" }: { value: number; target: number; color?: string; className?: string; track?: string }) {
  const pct = target > 0 ? Math.min(100, (100 * value) / target) : 0;
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full", className)} style={{ background: track }} aria-hidden>
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Ring({ value, total, size = 120, stroke = 10, color = "hsl(var(--brand-yellow))", children }: { value: number; total: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const pct = total > 0 ? value / total : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${len * pct} ${len}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/* ── Panini album ─────────────────────────────────────────────────────────── */

export function albumCount(album: PlayerAlbum, pages: readonly PaniniPage[] = album.pages) {
  let have = 0;
  let total = 0;
  for (const p of pages) for (const s of p.stickers) { total += 1; if (album.owned.has(s.num)) have += 1; }
  return { have, total };
}

/** A sticker: its art in a thin white border; missing ones a dashed numbered slot. */
export function Sticker({ page, sticker, owned, className, tilt = 0, thin = false }: { page: PaniniPage; sticker: PaniniSticker; owned: boolean; className?: string; tilt?: number; thin?: boolean }) {
  const src = artUrl(sticker, "thumb");
  if (!owned) {
    return (
      <span className={cn("flex aspect-[5/7] items-center justify-center rounded-[4px] border border-dashed border-white/20 font-poppins text-[11px] font-bold text-white/30", className)} data-sticker-empty={sticker.num}>
        {sticker.slot}
      </span>
    );
  }
  return (
    <span className={cn("relative block aspect-[5/7] overflow-hidden rounded-[4px] bg-[#0d1b21] shadow-[0_3px_8px_rgba(0,0,0,0.45)]", thin ? "border" : "border-2", "border-white", className)}
      style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined} data-sticker={sticker.num}>
      {src ? <img src={src} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 size-full object-cover" />
        : <span className="absolute inset-0 flex items-center justify-center font-poppins text-[18px] font-extrabold text-white/40" style={{ background: `linear-gradient(160deg, ${page.accent}, #0d1b21)` }}>{sticker.slot}</span>}
      {sticker.rarity === "shiny" && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,0.3)_48%,transparent_62%)] mix-blend-screen" />}
    </span>
  );
}

/** A tappable sticker (opens the sticker view). */
export function StickerTap({ page, sticker, owned, className, tilt, thin }: { page: PaniniPage; sticker: PaniniSticker; owned: boolean; className?: string; tilt?: number; thin?: boolean }) {
  const { openSticker } = useLab();
  return (
    <button type="button" onClick={() => openSticker(page, sticker)} aria-label={`${sticker.num} ${sticker.title}`} className={cn("block w-full rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-white/70", className)}>
      <Sticker page={page} sticker={sticker} owned={owned} tilt={tilt} thin={thin} />
    </button>
  );
}

export function StickerSheet({ value, album, onClose }: { value: { page: PaniniPage; sticker: PaniniSticker } | null; album: PlayerAlbum | null; onClose: () => void }) {
  const have = !!value && !!album?.owned.has(value.sticker.num);
  const src = value && have ? artUrl(value.sticker, "art") : null;
  return (
    <Dialog open={!!value} onOpenChange={(v) => { if (!v) onClose(); }}>
      {value && (
        <DialogContent className="gap-0 border-white/10 bg-surface-play-card p-5 text-white sm:max-w-[360px]">
          <div className="mx-auto w-[220px]">
            {have ? (
              <span className="relative block aspect-[5/7] overflow-hidden rounded-[10px] border-4 border-white bg-[#0d1b21] shadow-[0_14px_40px_rgba(0,0,0,0.6)]">
                {src && <img src={src} alt="" className="absolute inset-0 size-full object-cover" />}
              </span>
            ) : (
              <span className="flex aspect-[5/7] flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed border-white/20 text-white/40">
                <span className="font-poppins text-[48px] font-extrabold leading-none">{value.sticker.slot}</span>
                <span className="font-poppins text-[11px] font-bold uppercase tracking-wide">Missing</span>
              </span>
            )}
          </div>
          <div className="mt-4 text-center">
            <div className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/50">{value.sticker.num} · {value.page.name}</div>
            <DialogTitle className="mt-1 font-poppins text-[18px] font-bold uppercase leading-tight text-white">{value.sticker.title}</DialogTitle>
            <DialogDescription className="mt-1 font-poppins text-[12px] text-white/55">{have ? value.sticker.fact : "Open packs from Matchday play to find it."}</DialogDescription>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

/** Owned stickers first (with art first), for strips and fans. */
export function useOwnedStickers(album: PlayerAlbum | null, max = 12) {
  return useMemo(() => {
    if (!album) return [];
    const list = album.pages.flatMap((p) => p.stickers.filter((s) => album.owned.has(s.num)).map((s) => ({ page: p, sticker: s })));
    list.sort((a, b) => Number(!!artUrl(b.sticker, "thumb")) - Number(!!artUrl(a.sticker, "thumb")));
    return list.slice(0, max);
  }, [album, max]);
}

/** The tier word, coloured. */
export function TierTag({ c, className }: { c: Collectible; className?: string }) {
  const { t } = useLocale();
  const r = c.entry.rarity;
  if (!r || r === "starter") return null;
  const color = r === "iconic" ? "#E9C85B" : r === "legendary" ? "#FFD23F" : r === "epic" ? "#C792FF" : r === "rare" ? "#7FB0FF" : "#AEB7C2";
  return <span className={cn("font-poppins text-[10px] font-bold uppercase tracking-[0.08em]", className)} style={{ color }}>{t(`store.rarity.${r}` as MessageKey)}</span>;
}

/** A title's seal, in its metal (dimmed until earned). */
export function Seal({ c, size = 28 }: { c: Collectible; size?: number }) {
  const seal = c.entry.title?.seal ?? "bronze";
  return <GoldMark size={size} metal={seal} className={c.owned ? undefined : "opacity-45"} />;
}

const GRADE_WORD = ["", "Bronze", "Silver", "Gold", "Hall of Fame"];

/** How to get it: the shipped line for items; for titles and medals the honour behind it and its count. */
const PLACE = ["", "Win a Weekend League", "Finish 2nd in a Weekend League", "Finish 3rd in a Weekend League"];

/**
 * A badge rule names every step ("Different badges in your cabinet: 11 · 25 · 50 · 100.", "… Bronze 1 · Silver 5 ·
 * Gold 25 wins."): keep only the one this collectible needs ("…: 25", "… 5 wins"). Prototype English.
 */
export function focusRule(rule: string, target: number | null | undefined): string {
  if (!target || target <= 1) return rule;
  const ladder = /((?:Bronze|Silver|Gold|Hall of Fame)\s+)?\d+(?:\s*·\s*(?:(?:Bronze|Silver|Gold|Hall of Fame)\s+)?\d+)+(\s+[a-z][a-z ]*)?\.?\s*$/;
  if (!ladder.test(rule)) return rule;
  return rule.replace(ladder, (_m, _g, unit: string | undefined) => `${target}${unit ?? ""}`).replace(/:\s*$/, "");
}

/** A title's own rule ("Reach Season Pass level 6"), else just the word "Title": never a badge it doesn't have. */
export function titleHow(c: Collectible, copy: FlairCopy): string {
  const id = c.entry.title?.id;
  return (id && (copy.titleRules as Record<string, string>)[id]) || copy.ui.title;
}

/** How to get it: the shipped line for items; for titles and medals the rule behind it at this step. `full` adds the badge and tier. */
export function useHow(): (c: Collectible, full?: boolean) => string {
  const { t, locale } = useLocale();
  const { copy } = useFlairCopy();
  return (c: Collectible, full = false) => {
    const p = c.entry.path;
    if (locale !== "en" && p?.source === "season_tier") return t("profileCollection.collection.seasonTier") + " · " + c.stepLabel;
    if (locale !== "en" && p?.source === "event") {
      if (p.event === "season_board") {
        return p.place && p.place !== 1 ? `${t("leaderboard.title")} · #${p.place.toLocaleString(locale)}` : copy.titleRules.board_no_1;
      }
      if (p.event === "weekend_league" || p.event === "wl") {
        const frame = WL_FRAME_PARTS.find((part) => part.place === p.place);
        if (frame) return t(frame.howKey);
        if (c.entry.title?.id === "weekend_podium") return copy.titleRules.weekend_podium;
        return t("profileCollection.collection.eventPodium");
      }
      return c.entry.kind === "title" ? titleHow(c, copy) : howLine(c.entry, t, locale);
    }
    if (p?.source === "event" && p.event === "weekend_league" && PLACE[p.place ?? 0]) return PLACE[p.place!]!;
    if (c.entry.kind === "item") return p?.source === "season_tier" ? `Finish a season at ${c.stepLabel} rank` : howLine(c.entry, t, locale);
    if (p?.source === "event") return p.event === "season_board" ? "Finish No.1 on the season board" : `Weekend League · finish #${p.place ?? "?"}`;
    const b = p?.source === "badge" ? p.badge : c.entry.badge?.badge;
    if (!b) return howLine(c.entry, t, locale);
    // A title-only carrier (the Road's titles) has no badge of its own to name: the title's rule says how.
    if (!Object.hasOwn(copy.badges, b)) return c.entry.kind === "title" ? titleHow(c, copy) : howLine(c.entry, t, locale);
    const name = badgeName({ badge: b, params: {} }, copy, locale);
    const grade = p?.source === "badge" ? p.grade ?? 0 : c.entry.badge?.grade ?? 0;
    const lead = name.toLowerCase() === c.name.toLowerCase() ? null : name;
    const rule = (copy.badgeRules as Record<string, string>)[b];
    const ruleText = rule ? focusRule(fill(rule, displayParams(c.entry.badge?.params ?? {}, copy, locale)), p?.source === "badge" ? p.target : null) : null;
    const badgeWord = locale !== "en" ? name : [lead ? `${lead} badge` : null, GRADE_WORD[grade] || null].filter(Boolean).join(", ");
    if (ruleText) return full && badgeWord ? `${ruleText} · ${badgeWord}` : ruleText;
    return badgeWord || howLine(c.entry, t, locale);
  };
}

/** Item art; a title wears the medal it comes from with its seal on the corner. */
export function Thing({ c, lock = "dim", sealSize = 28 }: { c: Collectible; lock?: LockLook; sealSize?: number }) {
  const p = c.entry.path;
  const medal = useMemo<Collectible | null>(() => {
    if (c.entry.kind !== "title" || p?.source !== "badge" || !p.badge) return null;
    return { ...c, entry: { ...c.entry, kind: "badge", slot: "badge", badge: { ref: "", badge: p.badge, family: "", grade: Math.max(1, p.grade ?? 1), params: {} } } };
  }, [c, p]);
  if (c.entry.kind !== "title") return <Art c={c} lock={lock} />;
  if (!medal) return <span className="flex size-full items-center justify-center"><Seal c={c} size={sealSize} /></span>;
  return (
    <span className="relative block size-full">
      <Art c={medal} lock={lock} />
      <span className="absolute bottom-[4%] right-[4%]"><Seal c={c} size={Math.max(12, Math.round(sealSize * 0.5))} /></span>
    </span>
  );
}

/** Inside the profile the layouts sit in the tab panel (no page padding); on the lab page they bring their own. */
export function Wrap({ children, className }: { children: ReactNode; className?: string }) {
  const { nav } = useLab();
  return <div className={cn(nav ? "w-full pb-24" : "mx-auto w-full max-w-[1240px] px-4 pb-16 pt-6 md:px-8 md:pt-10", className)}>{children}</div>;
}

/** Where "See all" goes: the full page (profile preview), or null on the lab page (opens in place). */
export function useSeeAll(): (group?: Group, view?: "type" | "source", filter?: "locked") => string | null {
  const { nav } = useLab();
  return (group, view, filter) => (nav ? allHref(nav.layout, nav.owner, group, view, filter) : null);
}

/** "See all 14 ›": a link to the full page, or a button on the lab page. */
export function SeeAll({ group, view, filter, label, onClick, className }: { group?: Group; view?: "type" | "source"; filter?: "locked"; label: string; onClick?: () => void; className?: string }) {
  const href = useSeeAll()(group, view, filter);
  const cls = cn("inline-flex min-h-8 max-w-full items-center gap-1 rounded-full px-3 py-1 [overflow-wrap:anywhere] font-poppins text-[12px] font-bold text-white/75 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70", className);
  const body = <>{label}<ChevronRight className="size-3.5 shrink-0 rtl:rotate-180" aria-hidden /></>;
  if (href) return <Link href={href} className={cls} data-see-all={group ?? "all"}>{body}</Link>;
  return <button type="button" onClick={onClick} className={cls} data-see-all={group ?? "all"}>{body}</button>;
}

/** The kind of an honour, so a title and the badge it comes from never read as duplicates. */
export function useKindWord(c: Collectible): string | null {
  const { t } = useLocale();
  return c.entry.kind === "title" ? t("profileCollection.shelf.title") : c.entry.kind === "badge" ? t("profileCollection.shelf.badge") : null;
}

/** The same piece drawn as if held: a goal or a sheet shows what it looks like; "not owned" is said in words. */
export const litUp = (c: Collectible): Collectible => ({ ...c, owned: true, entry: { ...c.entry, owned: true } });
