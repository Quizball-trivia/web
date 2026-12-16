import { createContext, useContext, useEffect, useRef, useState, type Dispatch, type HTMLAttributes, type SetStateAction, type MouseEventHandler, type ReactNode } from "react";
import Image from "next/image";
import { Check, Star } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { GameplayPreview } from "../GameplayPreview";
import { ART, type GameArt } from "./art";
import s from "./Play.module.css";

export function Coin() {
  return <Image unoptimized className={s.coin} width={19} height={19} src={ART + "coin.png"} alt="" />;
}
function Art({ game }: { game: GameArt }) {
  return <Image unoptimized src={ART + game.image} width={260} height={260} loading="eager" alt="" />;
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
function Flame({ size = 17 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      <path d="M12 2c1 5 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z" />
    </svg>
  );
}
function Days({ count }: { count: number }) {
  return (
    <span className={s.days} aria-hidden>
      {Array.from({ length: 7 }, (_, i) => (
        <i key={i} className={i < count ? undefined : s.now}>
          {i < count && <Check size={10} strokeWidth={2.4} />}
        </i>
      ))}
    </span>
  );
}

const PreviewContext = createContext<{
  active: string | null;
  select: Dispatch<SetStateAction<string | null>>;
} | null>(null);

function usePreview(slug: string) {
  const { active, select } = useContext(PreviewContext)!;
  const hold = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const start = useRef({ x: 0, y: 0 });
  const stop = () => {
    window.clearTimeout(hold.current);
    hold.current = undefined;
    select(current => current === slug ? null : current);
  };
  useEffect(() => () => {
    window.clearTimeout(hold.current);
    select(current => current === slug ? null : current);
  }, [select, slug]);

  const handlers: HTMLAttributes<HTMLButtonElement> = {
    onPointerMove: (event) => {
      // Enter can fire under a stationary pointer when the grid sorts or resizes.
      if (event.pointerType === "mouse") {
        if (active !== slug) select(slug);
      } else if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 10) {
        stop();
      }
    },
    onPointerDown: (event) => {
      held.current = false;
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      select(null);
      start.current = { x: event.clientX, y: event.clientY };
      window.clearTimeout(hold.current);
      hold.current = window.setTimeout(() => {
        held.current = true;
        select(slug);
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
    onFocus: event => { if (event.currentTarget.matches(":focus-visible")) select(slug); },
    onBlur: stop,
  };
  return { show: active === slug, handlers };
}

type Action = { onClick?: MouseEventHandler<HTMLButtonElement> };
export function SkyBanner({
  onClick,
  streak,
  played,
  caption,
  reset,
  cta,
  streakLabel,
}: { streak: number; played: boolean; caption: string; reset: string; cta: string; streakLabel: string } & Action) {
  return (
    <button type="button" className={s.skyc} data-play-card="sky-shot" onClick={onClick} disabled={!onClick}>
      <span className={s.sky} />
      <span className={s.sc}>
        <span className={s.sh}>
          <b>Sky Shot</b>
          {streakLabel && (
            <em>
              <Flame />
              {streakLabel}
            </em>
          )}
        </span>
        <span className={s.sl}>{caption}</span>
        <Days count={Math.min(played ? 7 : 6, streak)} />
        <small>{reset}</small>
      </span>
      <u>{cta}</u>
    </button>
  );
}

export function GameTile({
  game,
  primary,
  favourite,
  onFavourite,
  label,
  onClick,
}: { game: GameArt; primary?: boolean; favourite?: boolean; onFavourite: () => void; label: ReactNode } & Action) {
  const { t } = useLocale();
  const { show, handlers } = usePreview(game.slug);
  if (primary)
    return (
      <div className={s.rankSlot}>
        <button
          {...handlers}
          type="button"
          disabled={!onClick}
          onClick={onClick}
          data-play-card={game.slug}
          className={s.rk + " " + (game.slug === "match" ? "" : s.dk)}
          style={{ backgroundColor: game.color }}
        >
          {show ? (
            <span className={s.rankClip}>
              <GameplayPreview slug={game.slug} glow={game.color} />
            </span>
          ) : (
            <Art game={game} />
          )}
          <span>
            <b>{game.title}</b>
            {label}
          </span>
        </button>
      </div>
    );
  const starLabel = t(favourite ? "playSeason3.unpin" : "playSeason3.pin", { title: game.title });
  const star = (
    <button
      className={s.star}
      type="button"
      aria-pressed={favourite}
      title={starLabel}
      aria-label={starLabel}
      onClick={onFavourite}
    >
      <Star size={18} aria-hidden fill={favourite ? "currentColor" : "none"} />
    </button>
  );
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
          {show && (
            <span className={s.clip}>
              <GameplayPreview slug={game.slug} glow={game.color} />
            </span>
          )}
        </span>
        <b>{game.title}</b>
        <small>{label}</small>
      </button>
      {star}
    </div>
  );
}

export interface PlayCopy {
  ranked: string;
  friendly: string;
  hint: string;
  create: string;
  join: string;
  more: string;
  subtitle: string;
}
export function PlayGrid({
  sky,
  primary,
  more,
  onCreate,
  onJoin,
  copy,
  pending = false,
}: {
  sky: ReactNode;
  primary: ReactNode;
  more: ReactNode;
  onCreate: () => void;
  onJoin: () => void;
  copy: PlayCopy;
  pending?: boolean;
}) {
  const [active, select] = useState<string | null>(null);
  return (
    <PreviewContext.Provider value={{ active, select }}>
      {sky}
      <h2>{copy.ranked}</h2>
      <div className={s.main4}>
        {primary}
        <div className={s.rk + " " + s.fr}>
          <span>
            <b>{copy.friendly}</b>
            <em>{copy.hint}</em>
          </span>
          <div>
            <button type="button" className={s.y} onClick={onCreate} disabled={pending}>
              {copy.create}
            </button>
            <button type="button" className={s.w} onClick={onJoin} disabled={pending}>
              {copy.join}
            </button>
          </div>
        </div>
      </div>
      <h2>{copy.more}</h2>
      {copy.subtitle && <p className={s.sub}>{copy.subtitle}</p>}
      {more}
    </PreviewContext.Provider>
  );
}
