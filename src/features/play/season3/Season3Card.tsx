"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { guestCardHref } from "@/lib/seo/public-game-links";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Bot, CalendarDays, Check, Clock3, Hourglass, Play, Star, User, Users, Wifi, X, type LucideIcon } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { onlineGameBySlug } from "@/features/online-kit/onlineGames";
import { trackPlayCardClicked } from "@/lib/analytics/game-events";
import { rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { SnippetStage } from "@/features/play-redesign/v2/LazySnippetStage";
import { hasSnippet } from "@/features/play-redesign/v2/snippetSlugs";
import { DailyDevResetButton } from "@/features/play/DailyDevResetButton";
import { MODAL_SLUGS, MODAL_WHEN_COMPLETED, playCardGroup, playCardHref, usePlayCardClick } from "@/features/play/playCards";
import { gamePagePath } from "./gamePage/gameActions";
import { KIND_COLOR, KIND_LABEL_COLOR, KIND_LABEL_KEY } from "./gameKinds";
import type { OnlineModeId, Season3Card as CardData } from "./season3Cards";
import { cardBadges, type CardBadge } from "./playLayout";
import { type CardArt } from "./cardArt";

export const PREVIEW_W = 320;
type PlayAction = (event: MouseEvent) => void;
const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;

export interface CardEnv {
  isGuest: boolean;
  favs: readonly string[];
  onToggleFav: (slug: string) => void;
  /** Opens an online mode's dialog. */
  onOpenOnline: (id: OnlineModeId) => void;
  /** Opens a catalog mode's own dialog (Missing XI, Stat Sniper, an online game's ranked dialog). */
  onOpenMode: (slug: string) => void;
  /** Games whose ranked queue is open: their card opens the online dialog (members; empty otherwise). */
  onlineDialogSlugs?: ReadonlySet<string>;
  /** Time left to a game's own daily reset, by its slug. */
  unlockLabel: (slug: string) => string;
  showDevReset: boolean;
  /** The card picture: a still frame of the game's preview (default) or the generated icon art. */
  art?: CardArt;
}

/** True when the card shows a still of its preview instead of the art (a game with no preview keeps its art). */
export const showsSnapshot = (card: CardData, env: CardEnv) => env.art === "snapshot" && hasSnippet(card.slug);

/** One line of status under the title: daily state, coins, or online. */
function Status({ card }: { card: CardData }) {
  const { t } = useLocale();
  if (card.dailyDone) {
    return <span className="inline-flex items-center gap-1 text-brand-green-light"><Check className="size-3.5" strokeWidth={3} />{t("playSeason3.dailyDone")}</span>;
  }
  if (card.dailyCoins != null) {
    return <span className="inline-flex items-center gap-1 text-white"><CoinIcon size={13} />{t("playSeason3.dailyReward", { count: card.dailyCoins })}</span>;
  }
  if (card.group === "coins") {
    return <span className="inline-flex items-center gap-1 text-white"><CoinIcon size={13} />{t("play.coinsBadge")}</span>;
  }
  if (card.group === "online" || (!card.soon && onlineGameBySlug(card.slug)?.table)) {
    return <span className="inline-flex items-center gap-1 text-white/80"><Wifi className="size-3.5" />{t("playSeason3.online")}</span>;
  }
  if (card.soon) {
    return <span className="inline-flex items-center gap-1 text-brand-yellow"><Hourglass className="size-3.5" />{t("playSeason3.comingSoon")}</span>;
  }
  if (card.group === "page") {
    return <span className="inline-flex items-center gap-1 text-white/80"><Bot className="size-3.5" />{t("playSeason3.vsComputer")}</span>;
  }
  return <span className="text-white/60">{t("playSeason3.daily")}</span>;
}

const BADGE: Record<CardBadge, { icon: LucideIcon; label: "playSeason3.online" | "playSeason3.badge.friends" | "playSeason3.badge.solo" | "playSeason3.daily" }> = {
  online: { icon: Wifi, label: "playSeason3.online" },
  friends: { icon: Users, label: "playSeason3.badge.friends" },
  solo: { icon: User, label: "playSeason3.badge.solo" },
  daily: { icon: CalendarDays, label: "playSeason3.daily" },
};

/** How the game can be played (online, with friends, solo, daily), as small badges. */
export function CardBadges({ card, env, className, tone = "light" }: { card: CardData; env: CardEnv; className?: string; tone?: "light" | "dark" }) {
  const { t } = useLocale();
  const badges = cardBadges(card, env.onlineDialogSlugs);
  if (badges.length === 0) return null;
  return (
    <span className={cn("flex flex-wrap gap-1", className)} data-play-badges={card.slug}>
      {badges.map((id) => {
        const { icon: Icon, label } = BADGE[id];
        return (
          <span key={id} data-play-badge={id}
            className={cn("inline-flex h-5 items-center gap-1 rounded-full px-1.5 font-poppins text-[9px] font-bold uppercase tracking-wide md:text-[10px]",
              tone === "dark" ? "bg-black/15 text-black" : "bg-black/25 text-white")}>
            <Icon className="size-3" aria-hidden />{t(label)}
          </span>
        );
      })}
    </span>
  );
}

/** True when the status line says more than the badges already do (daily done, coins to earn, coming soon). */
const hasStatus = (card: CardData) => card.dailyDone || card.dailyCoins != null || card.group === "coins" || Boolean(card.soon);

function FavStar({ card, env, className }: { card: CardData; env: CardEnv; className?: string }) {
  const { t } = useLocale();
  const on = env.favs.includes(card.slug);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={t(on ? "playSeason3.unpin" : "playSeason3.pin", { title: card.title })}
      data-play-fav={card.slug}
      onClick={() => env.onToggleFav(card.slug)}
      className={cn(
        "absolute right-1.5 top-1.5 z-10 flex size-8 items-center justify-center rounded-full bg-black/30 backdrop-blur-sm transition-colors",
        on ? "text-brand-yellow" : "text-white/80 hover:text-white",
        className,
      )}
    >
      <Star className={cn("size-[18px]", on && "fill-current")} strokeWidth={2} />
    </button>
  );
}

/** Preview body shared by the hover card and the sheet: the looping snippet, kind, title, description, action. */
function PreviewBody({ card, onPlay, unlockLabel, titleSize, children }: { card: CardData; onPlay: PlayAction | null; unlockLabel: string; titleSize: string; children?: ReactNode }) {
  const { t } = useLocale();
  const color = KIND_LABEL_COLOR;
  return (
    <>
      {children}
      <div className="p-3">
        <span className="font-poppins text-[9px] font-black uppercase tracking-[0.14em]" style={{ color }}>{t(KIND_LABEL_KEY[card.kind])}</span>
        <h3 className={cn("uppercase leading-tight text-white", titleSize)} style={poppins}>{card.title}</h3>
        <p className="mt-1 line-clamp-3 font-poppins text-[12px] leading-snug text-white/60">{card.description}</p>
        <div className="mt-2.5 flex items-center justify-between gap-2 font-poppins text-[11px] font-bold uppercase tracking-wide">
          <Status card={card} />
          {card.dailyDone && unlockLabel && (
            <span className="inline-flex items-center gap-1 text-brand-yellow"><Clock3 className="size-3" />{t("play.unlocksIn", { time: unlockLabel })}</span>
          )}
        </div>
        {onPlay && (
          <button type="button" onClick={onPlay} data-play-preview-play
            className="mt-2.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] bg-brand-green text-[13px] uppercase tracking-wide text-white transition-colors hover:bg-brand-green-deep"
            style={poppins}>
            {card.soon ? <><Hourglass className="size-4" />{t("playSeason3.preview")}</> : <><Play className="size-4 fill-current" />{t("common.play")}</>}
          </button>
        )}
      </div>
    </>
  );
}

/** Desktop: the enlarged card shown over a game card while the mouse rests on it. `dx` keeps it inside the window. */
function HoverPreview({ card, dx, onPlay, unlockLabel, resume }: { card: CardData; dx: number; onPlay: PlayAction | null; unlockLabel: string; resume: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      style={{ left: dx, width: PREVIEW_W }}
      data-play-preview={card.slug}
      className="absolute top-[-14px] z-50 overflow-hidden rounded-[16px] bg-surface-deep shadow-[0_24px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/10"
    >
      <PreviewBody card={card} onPlay={onPlay} unlockLabel={unlockLabel} titleSize="text-[16px]">
        <SnippetStage slug={card.slug} glow={KIND_COLOR[card.kind]} frame={resume ? "resume" : undefined} />
      </PreviewBody>
    </motion.div>
  );
}

/** Phones and tablets: ▶ on a card opens the same preview in a bottom sheet. */
export function PreviewSheet({ card, onPlay, onClose, unlockLabel, resume = false }: { card: CardData; onPlay: PlayAction | null; onClose: () => void; unlockLabel: string; resume?: boolean }) {
  const { t } = useLocale();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = previous; };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true"
      aria-label={t("playSeason3.previewOf", { title: card.title })} data-play-preview={card.slug}>
      <motion.button type="button" aria-label={t("common.close")} onClick={onClose} className="absolute inset-0 bg-black/65"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 36 }}
        className="relative w-full max-w-md overflow-hidden rounded-t-[22px] bg-surface-deep pb-[max(12px,env(safe-area-inset-bottom))] sm:rounded-[22px]">
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
        <div className="flex justify-end px-3 pt-2">
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="flex size-9 items-center justify-center rounded-full bg-white/[0.08] text-white/80">
            <X className="size-4" />
          </button>
        </div>
        <PreviewBody card={card} onPlay={onPlay} unlockLabel={unlockLabel} titleSize="text-[20px]">
          <div className="mx-3 mt-2 overflow-hidden rounded-[14px]">
            <SnippetStage slug={card.slug} glow={KIND_COLOR[card.kind]} frame={resume ? "resume" : undefined} />
          </div>
        </PreviewBody>
      </motion.div>
    </div>,
    document.body,
  );
}

const SURFACE = "flex h-full w-full flex-col overflow-hidden rounded-[16px] bg-surface-deep text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60";

/** What tapping a card (or its preview's Play) does: open the online dialog, the game, its own dialog, or nothing (done daily). */
export function useCardPlay(card: CardData, env: CardEnv): PlayAction | null {
  const { locale } = useLocale();
  const onCardClick = usePlayCardClick();
  const onPageClick = usePageCardClick();
  const router = useRouter();
  const { mode } = card;
  const completedModal = card.dailyDone && !env.isGuest && Boolean(mode && (MODAL_WHEN_COMPLETED.has(card.slug) || env.onlineDialogSlugs?.has(card.slug)));
  const href = mode ? playCardHref(mode, env.isGuest, locale) : null;
  // Season 3 games with their own landing page: a guest lands there (rules, Play now, ranked, top 10) instead of a
  // dialog or the sign-in prompt.
  const detailPage = detailPagePath(card, env);
  if (detailPage) {
    return () => {
      trackPlayCardClicked({ slug: card.slug, group: playCardGroup(card.slug), destination: "route" });
      router.push(detailPage);
    };
  }
  const guestPage = env.isGuest && GUEST_PAGE_SLUGS.has(card.slug) ? guestCardHref({ slug: card.slug }, locale) : null;
  if (guestPage) {
    return () => {
      trackPlayCardClicked({ slug: card.slug, group: "other", destination: "public_page" });
      router.push(guestPage);
    };
  }
  const online = card.online;
  if (online) return () => env.onOpenOnline(online);
  const page = card.href;
  if (page) {
    return (event) => {
      onPageClick(event, card.slug, page);
      if (!event.defaultPrevented) router.push(page);
    };
  }
  if (card.dailyDone) {
    return completedModal ? () => { trackPlayCardClicked({ slug: card.slug, group: "daily", destination: "modal" }); env.onOpenMode(card.slug); } : null;
  }
  if (!mode || !href) return null;
  return (event) => {
    // Same handler as the card's link; it cancels the navigation when sign-in or a dialog comes first.
    onCardClick(event, mode, MODAL_SLUGS.has(mode.slug) || env.onlineDialogSlugs?.has(mode.slug) ? env.onOpenMode : undefined);
    if (!event.defaultPrevented) router.push(href);
  };
}

const GUEST_PAGE_SLUGS = new Set(["match", "football-treble", "football-chess", "auction", "mini-football-grid", "football-codenames"]);

/** Sky Shot and Career Path have no dedicated public game landing page. */
const detailPagePath = (card: CardData, env: CardEnv): string | null =>
  card.soon || (env.isGuest && card.slug !== "sky-shot" && card.slug !== "daily-careerPath") ? null : gamePagePath(card.slug);

/** A page card's link: guests sign in first (the page needs an account), members go straight to the page. */
function usePageCardClick() {
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  const isGuest = useIsGuest();
  return (event: MouseEvent, slug: string, href: string) => {
    if (!isGuest) {
      trackPlayCardClicked({ slug, group: "other", destination: "route" });
      return;
    }
    event.preventDefault();
    trackPlayCardClicked({ slug, group: "other", destination: "auth" });
    rememberPostAuthRedirect(href);
    openAuthPrompt();
  };
}

export function Season3GameCard({ card, env }: { card: CardData; env: CardEnv }) {
  const { t, locale } = useLocale();
  const onCardClick = usePlayCardClick();
  const onPageClick = usePageCardClick();
  const [dx, setDx] = useState<number | null>(null);
  const [sheet, setSheet] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const { mode } = card;
  const completed = card.dailyDone;
  const completedModal = completed && !env.isGuest && Boolean(mode && (MODAL_WHEN_COMPLETED.has(card.slug) || env.onlineDialogSlugs?.has(card.slug)));
  const href = mode ? playCardHref(mode, env.isGuest, locale) : null;
  // What "Play" does from the preview: the same as tapping the card (a done daily has no play).
  const play = useCardPlay(card, env);

  // Mouse: rest on a card to see it played. Touch: the ▶ button opens the same preview in a sheet.
  const enter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const el = event.currentTarget;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const rect = el.getBoundingClientRect();
      const ideal = rect.left + rect.width / 2 - PREVIEW_W / 2;
      const left = Math.min(Math.max(ideal, 12), window.innerWidth - PREVIEW_W - 12);
      setDx(left - rect.left);
    }, 380);
  };
  const leave = () => { window.clearTimeout(timer.current); setDx(null); };

  // Brand-blue cards (owner 12-08), so the kind label is light on blue.
  const color = "rgba(255,255,255,0.78)";
  const snapshot = showsSnapshot(card, env);
  const tone = "bg-brand-blue hover:bg-brand-blue-soft/90";
  // Over a game snapshot the badge, the star and the touch ▶ would hide the game: they move to the card's text.
  const badgeTone = card.soon ? "bg-brand-yellow text-black" : "bg-brand-red text-white";
  const badgeText = card.soon ? t("playSeason3.soonBadge") : card.isNew ? t("play.newBadge") : null;
  const badge = badgeText && (
    <span className={cn("rounded px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase tracking-normal", badgeTone, !snapshot && "absolute left-2.5 top-2.5")}>{badgeText}</span>
  );
  const inner = (
    <>
      <div className="relative">
        {snapshot
          ? <SnippetStage slug={card.slug} glow={KIND_COLOR[card.kind]} frame="still" className={cn("aspect-[16/10]", completed && "opacity-40")} />
          : <ArtPanel slug={card.slug} className={cn("aspect-[16/10]", completed && "opacity-40")}
            artClassName="size-[70%] transition-transform duration-300 group-hover:scale-[1.06]" sizes="(min-width: 768px) 200px, 130px" />}
        {completed && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-brand-green-light">
              <Check className="size-3.5" strokeWidth={3} />{t("playSeason3.dailyDone")}
            </span>
          </span>
        )}
        {!snapshot && badge}
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5 md:px-4 md:pb-4">
        <span className={cn("flex items-center gap-1.5 font-poppins text-[9px] font-bold uppercase tracking-[0.14em] md:text-[10px]", snapshot && "pr-8")} style={{ color }}>
          {t(KIND_LABEL_KEY[card.kind])}{snapshot && badge}
        </span>
        <h3 className={cn("mt-0.5 line-clamp-2 min-h-[2.2em] text-[16px] uppercase leading-[1.08] [overflow-wrap:anywhere] md:text-[20px]", completed ? "text-white/60" : "text-white", snapshot && "pr-6")}
          style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700 }}>{card.title}</h3>
        <p className={cn("mt-1 line-clamp-2 min-h-[2.6em] font-poppins text-[11px] leading-snug md:text-[12px]", "text-white/85")}>{card.description}</p>
        <CardBadges card={card} env={env} className="mt-2" />
        <div className={cn("mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-2 font-poppins text-[10px] font-bold uppercase tracking-wide md:text-[11px]", snapshot && "[@media(hover:none)]:pr-8")}>
          {hasStatus(card) && <Status card={card} />}
          {completed && env.unlockLabel(card.slug) && (
            <span className="inline-flex items-center gap-1 text-brand-yellow"><Clock3 className="size-3" />{t("play.unlocksIn", { time: env.unlockLabel(card.slug) })}</span>
          )}
        </div>
      </div>
    </>
  );

  let surface: ReactNode;
  const detailPage = detailPagePath(card, env);
  const guestPage = env.isGuest && GUEST_PAGE_SLUGS.has(card.slug) ? guestCardHref({ slug: card.slug }, locale) : null;
  if (detailPage) {
    surface = (
      <Link href={detailPage} data-play-card={card.slug} onClick={() => trackPlayCardClicked({ slug: card.slug, group: playCardGroup(card.slug), destination: "route" })}
        className={cn(SURFACE, tone)}>
        {inner}
      </Link>
    );
  } else if (guestPage) {
    // A real link for guests: the game's landing page (see useCardPlay).
    surface = (
      <Link href={guestPage} data-play-card={card.slug} onClick={() => trackPlayCardClicked({ slug: card.slug, group: "other", destination: "public_page" })}
        className={cn(SURFACE, tone)}>
        {inner}
      </Link>
    );
  } else if (card.online) {
    surface = <button type="button" onClick={play ?? undefined} className={cn(SURFACE, tone)} data-play-card={card.slug}>{inner}</button>;
  } else if (card.href) {
    const page = card.href;
    surface = (
      <Link href={page} data-play-card={card.slug} onClick={(event) => onPageClick(event, card.slug, page)} className={cn(SURFACE, tone)}>
        {inner}
      </Link>
    );
  } else if (completed || !mode) {
    // A done daily is not tappable; its own dialog (Stat Sniper: play with friends) is the exception.
    surface = completedModal
      ? <button type="button" onClick={play ?? undefined} aria-haspopup="dialog" aria-label={`${card.title} — ${t("play.completed")}`} className={cn(SURFACE, "bg-brand-blue")} data-play-card={card.slug}>{inner}</button>
      : <div className={cn(SURFACE, "bg-brand-blue")} aria-label={`${card.title} — ${t("play.completed")}`} data-play-card={card.slug}>{inner}</div>;
  } else {
    surface = (
      <Link href={href ?? playCardHref(mode, env.isGuest, locale)} data-play-card={card.slug}
        onClick={(event) => onCardClick(event, mode, MODAL_SLUGS.has(mode.slug) || env.onlineDialogSlugs?.has(mode.slug) ? env.onOpenMode : undefined)}
        className={cn(SURFACE, tone)}>
        {inner}
      </Link>
    );
  }

  return (
    <div className="group relative min-w-0" onPointerEnter={enter} onPointerLeave={leave}>
      {surface}
      {snapshot
        ? <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[16/10]"><FavStar card={card} env={env} className="pointer-events-auto top-[calc(100%+4px)] size-7 [&_svg]:size-4" /></div>
        : <FavStar card={card} env={env} />}
      {env.showDevReset && completed && mode?.dailyType && (
        <div className="absolute right-10 top-0 h-10 w-24">
          <DailyDevResetButton challengeType={mode.dailyType} title={card.title} />
        </div>
      )}
      {/* Touch-only ▶ Preview: on the art's bottom-left corner, or the card's bottom-right under a snapshot. */}
      <div className={cn("pointer-events-none absolute", snapshot ? "bottom-2 right-2 md:bottom-3 md:right-3" : "inset-x-0 top-0 aspect-[16/10]")}>
        <button type="button" aria-label={t("playSeason3.previewOf", { title: card.title })} onClick={() => setSheet(true)} data-play-preview-open={card.slug}
          className={cn("pointer-events-auto z-10 hidden h-7 items-center gap-1 rounded-full font-poppins text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm [@media(hover:none)]:inline-flex",
            snapshot ? "relative w-7 justify-center bg-white/[0.1]" : "absolute bottom-1.5 left-1.5 bg-black/60 pl-2 pr-2.5")}>
          <Play className="size-3 fill-current" />{!snapshot && t("playSeason3.preview")}
        </button>
      </div>
      <AnimatePresence>{dx !== null && <HoverPreview card={card} dx={dx} onPlay={play} unlockLabel={env.unlockLabel(card.slug)} resume={snapshot} />}</AnimatePresence>
      <AnimatePresence>{sheet && <PreviewSheet card={card} onPlay={play && ((event) => { setSheet(false); play(event); })} onClose={() => setSheet(false)} unlockLabel={env.unlockLabel(card.slug)} resume={snapshot} />}</AnimatePresence>
    </div>
  );
}
