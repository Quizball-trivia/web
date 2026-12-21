"use client";

import { useMemo, useSyncExternalStore, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Flame, LogIn, Pause, Play, Shirt, ShoppingBag, UserPlus } from "lucide-react";
import { usePlayer } from "@/contexts/PlayerContext";
import { useLocale } from "@/contexts/LocaleContext";
import { CountryFlag } from "@/components/CountryFlag";
import { CardFigure, usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { useCardAnimationLocker } from "@/features/card-animations/api";
import { CARD_ANIMATION_FREE_DEFAULT, isCardMoveId, type CardMoveId } from "@/features/card-animations/catalog";
import { useRankGames } from "@/features/leaderboard/rankLayerBoards";
import { useRoad } from "@/features/season-road/useRoad";
import { useHomeStadium } from "@/features/stadiums/ProfileStadiumBackdrop";
import { StadiumPicture } from "@/features/stadiums/StadiumPicture";
import type { HomeStadiumId } from "@/features/stadiums/catalog";
import { localStadiumName, useStadiumCatalogue } from "@/features/stadiums/stadiumNames";
import { useMatchTimeOfDay } from "@/features/stadium/timeOfDay";
import { usePlayerStreak } from "@/features/streaks/usePlayerStreak";
import { useOwnedBall } from "@/features/zone-match/api/zoneItems";
import { useTierLabel } from "@/hooks/useTierLabel";
import { useRankedProfile } from "@/lib/queries/ranked.queries";
import { usePublicProfile } from "@/lib/queries/users.queries";
import { useAuthStore } from "@/stores/auth.store";
import { rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { DEFAULT_AVATAR_PRIMARY } from "@/lib/avatars";
import type { MessageKey } from "@/lib/i18n/messages";
import type { AvatarCustomization } from "@/types/game";
import { ranked } from "./art";
import { useModeRank } from "./useModeRank";
import s from "./PlayProfile.module.css";

/** The Play screen's own flat illustrations for the ranked games. */
const GAME_ICON: Record<string, string> = {
  match: "/assets/play-redesign/matchday/flat/kick-off.webp",
  "mini-football-grid": "/assets/play-redesign/matchday/flat/tic-tac-toe.webp",
  auction: "/assets/play-redesign/matchday/flat/auction.webp",
};

const MOTION_KEY = "qb-profile-motion";
const motionListeners = new Set<() => void>();
// Only where storage is blocked: the choice still holds for this visit.
let motionThisVisit: boolean | null = null;

function readMotion(): boolean {
  if (motionThisVisit !== null) return motionThisVisit;
  try {
    return localStorage.getItem(MOTION_KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribeMotion(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== MOTION_KEY) return;
    motionThisVisit = null;
    listener();
  };
  motionListeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    motionListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The viewer's own choice to stop the hero moving, kept on this device. */
function useHeroMotion(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribeMotion, readMotion, () => true);
  const set = (next: boolean) => {
    try {
      localStorage.setItem(MOTION_KEY, next ? "on" : "off");
      motionThisVisit = null;
    } catch {
      motionThisVisit = next;
    }
    motionListeners.forEach((listener) => listener());
  };
  return [on, set];
}

/** The ranked games' names in the viewer's language. */
const GAME_TITLE_KEY = {
  match: "playSeason3.quizMatch",
  "mini-football-grid": "leaderboard.tabTicTacToe",
  auction: "auction2.title",
} as const satisfies Record<string, MessageKey>;

function RankTile({ slug, userId, games }: { slug: keyof typeof GAME_TITLE_KEY; userId: string; games: readonly string[] | null }) {
  const { t, locale } = useLocale();
  const { rank, points, layer } = useModeRank(slug, userId, games);
  const unit = slug === "auction" ? t("leaderboard.colAP") : slug === "mini-football-grid" && !layer ? t("leaderboard.colTP") : t("leaderboard.colRP");
  const rankText = rank ? "#" + (rank >= 10_000 ? new Intl.NumberFormat(locale, { notation: "compact" }).format(rank) : rank.toLocaleString(locale)) : "–";
  return (
    <Link href={`/leaderboard?game=${slug}`} className={s.rank} data-profile-rank={slug}>
      <span className={s.gameIcon} aria-hidden>
        <Image unoptimized width={48} height={48} src={GAME_ICON[slug]} alt="" />
      </span>
      <span className={s.rankText}>
        <b>{rankText}</b>
        <small>{t(GAME_TITLE_KEY[slug])}</small>
        {points != null && <em>{points.toLocaleString(locale)} {unit}</em>}
      </span>
    </Link>
  );
}

/** Guests: the ranked games they could climb, and why an account matters. Opens sign-up. */
/** Sign-in from the hero stays on Play, replacing any page an earlier, dismissed prompt remembered. */
function useOpenAuth() {
  const open = useAuthPromptStore((state) => state.open);
  return (intent: "signin" | "signup") => {
    rememberPostAuthRedirect("/play");
    open(intent);
  };
}

function GuestPitch() {
  const { t } = useLocale();
  const open = useOpenAuth();
  return (
    <button type="button" className={s.guestPitch} onClick={() => open("signup")}>
      <span className={s.guestIcons} aria-hidden>
        {ranked.map((game) => (
          <span key={game.slug} style={{ "--c": game.color } as CSSProperties}>
            <Image unoptimized width={48} height={48} src={GAME_ICON[game.slug]} alt="" />
          </span>
        ))}
      </span>
      <span className={s.guestText}>{t("welcome.loginDescription")}</span>
    </button>
  );
}

/**
 * The player's own hero at the top of Play (owner 12-21, design "A2 home ground, blue"): the avatar juggling on their
 * home stadium, then name, the one streak, level, ranked places, Customise and Store. Guests see the default player
 * with an account prompt in place of the ranks.
 */
export function PlayProfile() {
  const { t, locale } = useLocale();
  const userId = useAuthStore((state) => state.user?.id);
  const country = useAuthStore((state) => state.user?.country);
  const openAuth = useOpenAuth();
  const { player } = usePlayer();
  const { data: rankedProfile } = useRankedProfile();
  const { data: profile } = usePublicProfile(userId);
  const ballId = useOwnedBall();
  const { road, progress } = useRoad();
  const { days: streak, known: streakKnown } = usePlayerStreak(!!userId);
  const games = useRankGames();
  const tierLabel = useTierLabel();
  const ownStadium = useHomeStadium(true, profile?.flair);
  const catalogue = useStadiumCatalogue();
  const time = useMatchTimeOfDay();
  const { locker } = useCardAnimationLocker(!!userId);
  const reduce = usePrefersReducedMotion();
  const [motionOn, setMotion] = useHeroMotion();
  const motion = motionOn && !reduce;
  const guest = !userId;
  const avatar = player.avatarCustomization;
  const base = player.avatar;
  // Guests all get the same default player, whatever an earlier guest session saved.
  const customization = useMemo<AvatarCustomization>(
    () => (guest ? ({ base: DEFAULT_AVATAR_PRIMARY } as AvatarCustomization) : avatar || ({ base } as AvatarCustomization)),
    [guest, avatar, base],
  );

  const tier = (!guest && rankedProfile?.tier) || "Academy";
  const own = guest ? undefined : profile?.cardAnimation;
  // The hero's own pause button is its only switch ("Animate my card" starts off for everyone and governs the card).
  // It plays the move the player picked, else keepy-ups.
  const picked = locker?.enabled ? locker.equipped : own && isCardMoveId(own) ? own : null;
  const move: CardMoveId = picked && picked !== CARD_ANIMATION_FREE_DEFAULT ? picked : "keepy-ups";
  const stadium: HomeStadiumId = (!guest && ownStadium) || "local";
  // A guest's ground is the default one, not theirs. Untranslated names stay off rather than show English.
  const ground = guest ? null : localStadiumName(stadium, locale, catalogue[stadium]);
  const level = guest ? 1 : road?.level ?? player.level;
  // Max level: a full bar; no Road data yet: an empty one.
  const fraction = guest || !progress ? 0 : progress.nextLevel ? Math.max(0, Math.min(1, progress.nextLevel.fraction)) : 1;
  const name = guest ? t("settings.guest") : player.username;
  const motionLabel = motion ? t("friend.gridPause") : t("friend.gridPlay");
  const figure = (
    <>
      <span className={s.shadow} aria-hidden />
      <CardFigure customization={customization} ballId={guest ? null : ballId} animation={motion ? move : null} gap={[3.5, 5.5]} style={{ width: "100%" }} />
    </>
  );

  return (
    <section className={s.hero} aria-label={t("playProfile.label")} data-play-profile={guest ? "guest" : "member"}>
      <div className={s.card}>
        <div className={s.scene}>
          <span className={s.stadium}>
            <StadiumPicture id={stadium} night={time !== "day"} animate={motion} align="xMidYMax" />
          </span>
          <span className={s.scrim} aria-hidden />
          {guest ? (
            <button type="button" className={s.figure} onClick={() => openAuth("signup")} aria-label={t("welcome.createAccount")}>
              {figure}
            </button>
          ) : (
            <Link href="/profile" className={s.figure} aria-label={t("playProfile.openProfile", { name })}>
              {figure}
            </Link>
          )}
          {!reduce && (
            <button type="button" className={s.motionBtn} onClick={() => setMotion(!motion)} aria-label={motionLabel} title={motionLabel}>
              {motion ? <Pause size={14} fill="currentColor" aria-hidden /> : <Play size={14} fill="currentColor" aria-hidden />}
            </button>
          )}
        </div>

        <div className={s.info}>
          <div className={s.head}>
            <div className={s.id}>
              <span className={s.name}>
                {!guest && country && <CountryFlag code={country} className={s.flag} />}
                <span className={s.nameText}>{name}</span>
              </span>
              <span className={s.sub}>{tierLabel(tier)}{ground ? " · " + ground : ""}</span>
            </div>
            {!guest && streakKnown && (
              <span className={s.streak + (streak ? "" : " " + s.streakOff)} data-profile-streak={streak}>
                <Flame size={18} fill={streak ? "currentColor" : "none"} aria-hidden />
                <b>{streak ? t("playSeason3.streak", { count: streak }) : t("playSeason3.startStreak")}</b>
              </span>
            )}
          </div>

          {guest ? (
          <div className={s.level} data-profile-level={level}>
              <span className={s.levelNum}>
                <small>{t("playProfile.level")}</small>
                <b>{level}</b>
              </span>
              <span className={s.levelTrack}>
                <span style={{ width: `${Math.round(fraction * 100)}%` }} />
              </span>
              {!guest && progress?.nextLevel && <em>{t("playProfile.xpLeft", { n: progress.nextLevel.xpLeft.toLocaleString(locale) })}</em>}

          </div>
        ) : (
          <Link href="/store/road" className={s.level} data-profile-level={level}>
              <span className={s.levelNum}>
                <small>{t("playProfile.level")}</small>
                <b>{level}</b>
              </span>
              <span className={s.levelTrack}>
                <span style={{ width: `${Math.round(fraction * 100)}%` }} />
              </span>
              {!guest && progress?.nextLevel && <em>{t("playProfile.xpLeft", { n: progress.nextLevel.xpLeft.toLocaleString(locale) })}</em>}

          </Link>
        )}

          {guest ? (
            <GuestPitch />
          ) : (
            <div className={s.ranks}>
              {ranked.map((game) => (
                <RankTile key={game.slug} slug={game.slug as keyof typeof GAME_TITLE_KEY} userId={userId} games={games} />
              ))}
            </div>
          )}

          <div className={s.actions}>
            {guest ? (
              <>
                <button type="button" className={s.btnGreen} onClick={() => openAuth("signup")}>
                  <UserPlus size={16} aria-hidden />
                  <span>{t("welcome.createAccount")}</span>
                </button>
                <button type="button" className={s.btnYellow} onClick={() => openAuth("signin")}>
                  <LogIn size={16} aria-hidden />
                  <span>{t("welcome.signInTab")}</span>
                </button>
              </>
            ) : (
              <>
                <Link href="/profile" className={s.btnGreen}>
                  <Shirt size={16} aria-hidden />
                  <span>{t("playProfile.customise")}</span>
                </Link>
                <Link href="/store" className={s.btnYellow}>
                  <ShoppingBag size={16} aria-hidden />
                  <span>{t("playProfile.store")}</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
