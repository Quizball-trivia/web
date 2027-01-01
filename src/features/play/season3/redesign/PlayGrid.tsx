import { createContext, useCallback, useContext, useEffect, useRef, useState, type HTMLAttributes, type MouseEventHandler, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, Check, Clock3, Flame, Play, Star } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { GAME_DURATIONS } from "../gameDurations";
import { GameplayPreview } from "../GameplayPreview";
import { ART, type GameArt } from "./art";
import s from "./Play.module.css";

export function Coin() {
  return <Image unoptimized className={s.coin} width={19} height={19} src={ART + "coin.png"} alt="" />;
}
function Art({ game }: { game: GameArt }) {
  return <Image unoptimized src={`/assets/play-redesign/matchday/flat/${game.image}`} width={480} height={320} loading="eager" alt="" />;
}

// Native lazy loading can fetch the entire library several screens ahead.
function LibraryArt({ game }: { game: GameArt }) {
  const marker = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!marker.current) return;
    if (!window.IntersectionObserver) {
      const frame = requestAnimationFrame(() => setNear(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setNear(true);
      }
    }, { rootMargin: "240px 0px" });
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, []);
  return near ? <Art game={game} /> : <span ref={marker} aria-hidden className="size-full" />;
}

const HOVER_DELAY = 550;
const HOVER_TOLERANCE = 8;

function useGridPreview() {
  const [active, select] = useState<string | null>(null);
  const pending = useRef<{ slug: string; x: number; y: number; timer: number } | null>(null);

  const cancelHover = useCallback((slug?: string) => {
    if (!pending.current || (slug && pending.current.slug !== slug)) return;
    window.clearTimeout(pending.current.timer);
    pending.current = null;
  }, []);

  const dismiss = useCallback((slug?: string) => {
    cancelHover(slug);
    select(current => !slug || current === slug ? null : current);
  }, [cancelHover]);

  useEffect(() => {
    const stop = () => dismiss();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") stop(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", stop);
    window.addEventListener("scroll", stop, true);
    return () => {
      cancelHover();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", stop);
      window.removeEventListener("scroll", stop, true);
    };
  }, [cancelHover, dismiss]);

  function showNow(slug: string) {
    cancelHover();
    select(slug);
  }

  function hover(slug: string, x: number, y: number) {
    if (active === slug) return;
    // Ignore tiny hand movements, but wait again if someone is still browsing.
    const last = pending.current;
    if (last?.slug === slug && Math.hypot(x - last.x, y - last.y) <= HOVER_TOLERANCE) return;
    cancelHover();
    if (active) select(null);
    const timer = window.setTimeout(() => showNow(slug), HOVER_DELAY);
    pending.current = { slug, x, y, timer };
  }

  return { active, hover, showNow, dismiss, cancelHover };
}

const PreviewContext = createContext<ReturnType<typeof useGridPreview> | null>(null);

function usePreview(slug: string) {
  const { active, hover, showNow, dismiss, cancelHover } = useContext(PreviewContext)!;
  const hold = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const start = useRef({ x: 0, y: 0 });
  const stop = () => {
    window.clearTimeout(hold.current);
    hold.current = undefined;
    dismiss(slug);
  };
  useEffect(() => () => {
    window.clearTimeout(hold.current);
    dismiss(slug);
  }, [dismiss, slug]);

  const handlers: HTMLAttributes<HTMLButtonElement> = {
    onPointerMove: (event) => {
      // Enter can fire under a stationary pointer when the grid sorts or resizes.
      if (event.pointerType === "mouse") {
        if (!event.buttons) hover(slug, event.clientX, event.clientY);
      } else if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 10) {
        stop();
      }
    },
    onPointerDown: (event) => {
      held.current = false;
      cancelHover();
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      dismiss();
      start.current = { x: event.clientX, y: event.clientY };
      window.clearTimeout(hold.current);
      hold.current = window.setTimeout(() => {
        held.current = true;
        showNow(slug);
      }, 350);
    },
    onPointerUp: event => { if (event.pointerType === "touch") stop(); },
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: event => { if (held.current) event.preventDefault(); },
    onClickCapture: event => {
      if (held.current && event.detail !== 0) {
        event.preventDefault();
        event.stopPropagation();
      }
      held.current = false;
    },
    onFocus: event => { if (event.currentTarget.matches(":focus-visible")) showNow(slug); },
    onBlur: stop,
  };
  return { show: active === slug, handlers };
}

type Action = { onClick?: MouseEventHandler<HTMLButtonElement> };
export function SkyBanner({
  onClick,
  played,
  title,
  subtitle,
  caption,
  reset,
  cta,
  streakLabel,
  pay,
  payNote,
  guest,
  hero = false,
  rankedLink = true,
}: {
  played: boolean;
  title: string;
  subtitle: string | null;
  caption: string;
  reset: string;
  cta: string;
  /** Null while the streak is still unknown, so it never asks a player with a streak to start one. */
  streakLabel: string | null;
  /** What Longshot pays: today's coins before it is played, tomorrow's after (`label` says which). */
  pay: { label: string; coins: number } | null;
  /** One line on how the pay grows with the streak (the next step, or that it grows at all for a streak not started). */
  payNote: string | null;
  guest: boolean;
  /** A visitor's first screen: the one game they can start right now, as a large card with its own Play button. */
  hero?: boolean;
  /** "See ranked" after a finished round: only where the banner sits above the ranked games. */
  rankedLink?: boolean;
} & Action) {
  const { t, locale } = useLocale();
  if (hero && !played) {
    return (
      <div className={s.lead} data-play-lead>
        <span className={s.leadArt} aria-hidden />
        <span className={s.leadTag}>{t("playSeason3.dailyChallenge")}</span>
        <b>{t("playSeason3.longshotTitle", { title })}</b>
        {subtitle && <p>{subtitle}</p>}
        <button type="button" className={s.leadPlay} data-play-card="sky-shot" onClick={onClick} disabled={!onClick}
          aria-label={`${t("playSeason3.longshotTitle", { title })}: ${t("weekendLeague.playNow")}`}>
          <Play size={16} fill="currentColor" aria-hidden />{t("weekendLeague.playNow")}
        </button>
        <small>{t("playSeason3.gamePage.freePlay")}</small>
      </div>
    );
  }
  const summary = (
    <>
      <span className={s.sky} aria-hidden />
      <span className={s.dailyCopy}>
        <b>{t("playSeason3.longshotTitle", { title })}</b>
        <span className={s.dailyMeta}>
          {played && <Check size={15} aria-hidden />}
          {played && subtitle ? subtitle : caption}
          {!played && <span><Clock3 size={13} aria-hidden />{t("profileCollection.playStats.minutes", { m: Math.round(GAME_DURATIONS["sky-shot"].medianSec / 60) })}</span>}
          {played && reset && <span>{reset}</span>}
        </span>
        {!played && <span className="sr-only">{subtitle}</span>}
      </span>
      <span className={s.skyBadges}>
        {(guest || streakLabel) && (
          <em><Flame size={17} fill="currentColor" aria-hidden />{guest ? <><Coin />{t("playSeason3.memberPerks")}</> : streakLabel}</em>
        )}
        {pay && pay.coins > 0 && (
          <span className={s.bonus} data-sky-pay={pay.coins}>
            {pay.label}
            <Coin />
            <strong aria-hidden>+{pay.coins.toLocaleString(locale)}</strong>
            <span className="sr-only">{t("rewards.guestTrayCoins", { count: pay.coins })}</span>
          </span>
        )}
        {payNote && <span className={s.payNote} data-sky-pay-note>{payNote}</span>}
      </span>
    </>
  );
  if (played) {
    return (
      <div className={s.skyc} data-complete>
        {summary}
        <div className={s.skyActions}>
          <button type="button" data-play-card="sky-shot" onClick={onClick} disabled={!onClick}>{cta}</button>
          {rankedLink && <a href="#ranked-games" className={s.dailyPlay}>{t("playSeason3.seeRanked")} <ArrowDown size={15} strokeWidth={3} aria-hidden /></a>}
        </div>
      </div>
    );
  }
  return (
    <button type="button" className={s.skyc} data-play-card="sky-shot" onClick={onClick} disabled={!onClick}>
      {summary}
      <span className={s.dailyPlay}><Play size={14} fill="currentColor" aria-hidden /><span>{cta}</span></span>
    </button>
  );
}

export function GameTile({
  game,
  primary,
  label,
  footer,
  description,
  badge,
  done,
  favourite = false,
  onFavourite,
  favouriteReady = true,
  onClick,
}: {
  game: GameArt; primary?: boolean; label: ReactNode; footer?: ReactNode; description?: string; badge?: string | null; done?: boolean;
  favourite?: boolean; onFavourite?: () => void;
  /** Whether the player's list is here: a star pressed before would be lost. */
  favouriteReady?: boolean;
} & Action) {
  const { t } = useLocale();
  // A ranked game can be in the search results as well as in its own card: each has its own preview.
  const { show, handlers } = usePreview(primary ? game.slug : `list:${game.slug}`);
  if (primary) {
    return (
      <div className={s.rankSlot}>
        <button
          {...handlers}
          type="button"
          disabled={!onClick}
          onClick={onClick}
          data-play-card={game.slug}
          className={s.rk}
        >
          {show && (
            <span className={s.rankClip}>
              <GameplayPreview slug={game.slug} glow={game.color} />
            </span>
          )}
          <span>
            <b>{game.title}</b>
            {label}
          </span>
          {footer}
        </button>
      </div>
    );
  }
  return (
    <div className={s.tile}>
      <button
        type="button"
        disabled={!onClick}
        onClick={onClick}
        data-play-card={game.slug}
        className={s.gc}
        {...handlers}
      >
        <span className={s.pic}>
          <LibraryArt game={game} />
          {badge && (
            <span className={s.dailyBadge} data-done={done || undefined}>
              {done && <Check size={11} strokeWidth={3.4} aria-hidden />}
              <span className={s.badgeText}>{badge}</span>
            </span>
          )}
          {show && (
            <span className={s.clip}>
              <GameplayPreview slug={game.slug} glow={game.color} />
            </span>
          )}
        </span>
        <b>{game.title}</b>
        {description && <span className={s.desc}>{description}</span>}
        {label && <small>{label}</small>}
      </button>
      {onFavourite && (
        <button
          type="button"
          className={s.star}
          data-star={game.slug}
          disabled={!favouriteReady}
          aria-pressed={favourite}
          aria-label={t("playSeason3.pin", { title: game.title })}
          title={t(favourite ? "playSeason3.unpin" : "playSeason3.pin", { title: game.title })}
          onClick={onFavourite}
        >
          <span><Star size={17} strokeWidth={2.4} aria-hidden fill={favourite ? "currentColor" : "none"} /></span>
        </button>
      )}
    </div>
  );
}

export interface PlayCopy {
  ranked: string;
  friendly: string;
  hint: string;
}
export function PlayGrid({
  profile,
  lead,
  join,
  sky,
  primary,
  more,
  onFriendly,
  copy,
}: {
  /** Members: their own strip (avatar, name, Customise, Store) above the games. */
  profile?: ReactNode;
  /** Visitors: the game they can start right now, above the ranked games. */
  lead?: ReactNode;
  /** Visitors: the account prompt, after the games they have just seen. */
  join?: ReactNode;
  sky: ReactNode;
  primary: ReactNode;
  more: ReactNode;
  /** Guests without friend rooms sign in first instead (the click is cancelled). */
  onFriendly?: MouseEventHandler<HTMLAnchorElement>;
  copy: PlayCopy;
}) {
  const preview = useGridPreview();
  return (
    <PreviewContext.Provider value={preview}>
      {profile}
      {lead}
      <h2 id="ranked-games" tabIndex={-1} className={s.rankedHeading}>{copy.ranked}</h2>
      <div className={s.main4}>
        {primary}
        {/* One tap to the rooms page (owner 12-20): a new room and joining by code are both there. */}
        <div className={s.rk + " " + s.fr}>
          <Link href="/play/friend" className={s.frMain} data-play-card="friendly" onClick={onFriendly}>
            <span>
              <b>{copy.friendly}</b>
              <em>{copy.hint}</em>
            </span>
          </Link>
        </div>
      </div>
      {join}
      {sky && <div className={s.dailyRow}>{sky}</div>}
      {more}
    </PreviewContext.Provider>
  );
}
