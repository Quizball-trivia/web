"use client";

import { trackCustomiseOpened } from "@/lib/analytics/game-events";
import { markStoreSource } from "@/lib/analytics/storeSource";
import { DressArrows, DressPanel, useDressUp } from "@/features/store/shirts/DressUp";
import { useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { LogIn, Pause, Play, Shirt, ShoppingBag, UserPlus } from "lucide-react";
import { usePlayer } from "@/contexts/PlayerContext";
import { useLocale } from "@/contexts/LocaleContext";
import { CountryFlag } from "@/components/CountryFlag";
import { CardFigure, usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { useCardAnimationLocker } from "@/features/card-animations/api";
import { CARD_ANIMATION_FREE_DEFAULT, isCardMoveId, type CardMoveId } from "@/features/card-animations/catalog";
import { useRankGames } from "@/features/leaderboard/rankLayerBoards";
import { SEASON_ROAD_ENABLED, SEASON_ROAD_ROUTE } from "@/features/season-road/flag";
import { EMBLEM } from "@/features/showdown/emblems";
import { useRoad } from "@/features/season-road/useRoad";
import { useHomeStadium } from "@/features/stadiums/ProfileStadiumBackdrop";
import { StadiumPicture } from "@/features/stadiums/StadiumPicture";
import type { HomeStadiumId } from "@/features/stadiums/catalog";
import { localStadiumName, useStadiumCatalogue } from "@/features/stadiums/stadiumNames";
import { useMatchTimeOfDay } from "@/features/stadium/timeOfDay";
import { useOwnedBall } from "@/features/zone-match/api/zoneItems";
import { useSaveAvatar } from "@/features/profile/useSaveAvatar";
import { useClubNames } from "@/hooks/useClubNames";
import { useClub } from "@/hooks/useClub";
import { useTierLabel } from "@/hooks/useTierLabel";
import { useRankedProfile } from "@/lib/queries/ranked.queries";
import { usePublicProfile } from "@/lib/queries/users.queries";
import { useAuthStore } from "@/stores/auth.store";
import { rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { DEFAULT_AVATAR_PRIMARY, resolveAvatarCustomization } from "@/lib/avatars";
import type { AvatarCustomization } from "@/types/game";
import { GAME_TITLE_KEY, ranked } from "./art";
import { useModeRank } from "./useModeRank";
import { HeroName } from "./PlayProfileAccount";
import s from "./PlayProfile.module.css";

/** The Play screen's own flat illustrations for the ranked games. */
const GAME_ICON: Record<string, string> = {
  match: "/assets/play-redesign/matchday/flat/kick-off.webp",
  "mini-football-grid": "/assets/play-redesign/matchday/flat/tic-tac-toe.webp",
  auction: "/assets/play-redesign/matchday/flat/auction.webp",
};

// The profile's own avatar picker, loaded only once a player opens it from Play.
const AvatarPicker = dynamic(() => import("@/features/profile/components/AvatarPicker").then((m) => m.AvatarPicker));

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

function RankTile({ slug, userId, games }: { slug: keyof typeof GAME_TITLE_KEY; userId: string; games: readonly string[] | null }) {
  const { t, locale } = useLocale();
  const tierLabel = useTierLabel();
  const { rank, points, tier, layer } = useModeRank(slug, userId, games);
  const ranked = tier && Object.hasOwn(EMBLEM, tier) ? (tier as keyof typeof EMBLEM) : null;
  const badgeLabel = ranked ? tierLabel(ranked) : t("profileScreen.unranked");
  const unit = layer ? t("leaderboard.colRP") : slug === "auction" ? t("leaderboard.colAP") : slug === "mini-football-grid" ? t("leaderboard.colTP") : t("leaderboard.colRP");
  const rankText = rank ? "#" + (rank >= 10_000 ? new Intl.NumberFormat(locale, { notation: "compact" }).format(rank) : rank.toLocaleString(locale)) : "–";
  return (
    <Link href={`/leaderboard?game=${slug}`} prefetch={false} className={s.rank} data-profile-rank={slug}>
      {/* The game's rank badge (owner 12-21); no rank yet: the first badge, faded. */}
      <Image
        unoptimized
        width={64}
        height={64}
        src={`/dev-emblems/patch/${EMBLEM[ranked ?? "Academy"]}.webp`}
        alt={badgeLabel}
        title={badgeLabel}
        className={s.emblem + (ranked ? "" : " " + s.emblemOff)}
        data-profile-emblem={ranked ?? "unranked"}
      />
      <span className={s.rankText}>
        <b>{rankText}</b>
        <small>{t(GAME_TITLE_KEY[slug])}</small>
        {points != null && <em>{points.toLocaleString(locale)} {unit}</em>}
      </span>
    </Link>
  );
}

/** The player's favourite club as its crest; nothing when they have none or it has no crest. */
function ClubCrest({ club }: { club: string | null | undefined }) {
  const c = useClub(club);
  const nameOf = useClubNames(club);
  const [failed, setFailed] = useState<string>();
  if (!club || !c?.logo || failed === c.logo) return null;
  return (
    <span className={s.crest} title={nameOf(club)} data-profile-club={c.label}>
      {/* eslint-disable-next-line @next/next/no-img-element -- remote club crest, small and fixed size */}
      <img src={c.logo} onError={() => setFailed(c.logo)} alt={nameOf(club)} width={40} height={40} loading="lazy" />
    </span>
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
 * home stadium, then name (with a quick rename), favourite club crest, level, ranked places, Customise
 * (the avatar picker) and Store. Guests see the default player with an account prompt in place of the ranks.
 */
export function PlayProfile() {
  const userId = useAuthStore((state) => state.user?.id);
  // A fresh hero per account: nothing (an open picker, a draft) carries over to the next one.
  return <AccountHero key={userId ?? "guest"} />;
}

function AccountHero() {
  const { t, locale } = useLocale();
  const userId = useAuthStore((state) => state.user?.id);
  const country = useAuthStore((state) => state.user?.country);
  const club = useAuthStore((state) => state.user?.favorite_club);
  const openAuth = useOpenAuth();
  const { player } = usePlayer();
  const { data: rankedProfile } = useRankedProfile();
  const { data: profile } = usePublicProfile(userId);
  const ballId = useOwnedBall();
  const { road, progress } = useRoad();
  const games = useRankGames();
  const tierLabel = useTierLabel();
  const ownStadium = useHomeStadium(true, profile?.flair);
  const catalogue = useStadiumCatalogue();
  const time = useMatchTimeOfDay();
  const { locker } = useCardAnimationLocker(!!userId);
  const reduce = usePrefersReducedMotion();
  const [motionOn, setMotion] = useHeroMotion();
  const saveAvatar = useSaveAvatar();
  const [pickerOpen, setPickerOpen] = useState(false);
  // The account the picker was opened for: it is never shown to another one (a switch closes it).
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const openRef = useRef(false);
  const customiseRef = useRef<HTMLButtonElement>(null);
  const showPicker = (open: boolean) => {
    openRef.current = open;
    setPickerOpen(open);
  };
  const openPicker = () => {
    trackCustomiseOpened("play");
    setPickerFor(userId ?? null);
    showPicker(true);
  };
  const closePicker = () => {
    showPicker(false);
    // The picker is not a Radix trigger's dialog, so focus is handed back to Customise by hand.
    requestAnimationFrame(() => customiseRef.current?.focus());
  };
  const motion = motionOn && !reduce;
  const guest = !userId;
  const avatar = player.avatarCustomization;
  const base = player.avatar;
  // Guests all get the same default player, whatever an earlier guest session saved.
  const customization = useMemo<AvatarCustomization>(
    () => (guest ? ({ base: DEFAULT_AVATAR_PRIMARY } as AvatarCustomization) : avatar || ({ base } as AvatarCustomization)),
    [guest, avatar, base],
  );

  const dress = useDressUp(userId);
  const tried = dress?.on?.part.id;
  const shown = useMemo<AvatarCustomization>(
    () => (tried ? { ...resolveAvatarCustomization(customization), jersey: tried } : customization),
    [tried, customization],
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
  // Season Road off (lib/config): the bar is the player's own level, as before the Road, and opens nothing.
  const ownLevel = !SEASON_ROAD_ENABLED && !guest && player.xpToNextLevel > 0;
  // Max level: a full bar; no Road data yet: an empty one.
  const fraction = ownLevel ? Math.max(0, Math.min(1, player.xp / player.xpToNextLevel))
    : guest || !progress ? 0 : progress.nextLevel ? Math.max(0, Math.min(1, progress.nextLevel.fraction)) : 1;
  const xpLeft = ownLevel ? Math.max(0, Math.ceil(player.xpToNextLevel - player.xp)) : guest ? null : progress?.nextLevel?.xpLeft ?? null;
  // No "XP to next" line: the bar sits level with the badge's middle.
  const levelClass = s.level + (xpLeft === null ? " " + s.levelBare : "");
  const levelBar = (
    <>
      <span className={s.levelNum}>
        <small>{t("playProfile.level")}</small>
        <b>{level}</b>
      </span>
      <span className={s.levelTrack}>
        <span style={{ width: `${Math.round(fraction * 100)}%` }} />
      </span>
      {xpLeft !== null && <em>{t("playProfile.xpLeft", { n: xpLeft.toLocaleString(locale) })}</em>}
    </>
  );
  const name = guest ? t("settings.guest") : player.username;
  const sub = tierLabel(tier) + (ground ? " · " + ground : "");
  const motionLabel = motion ? t("friend.gridPause") : t("friend.gridPlay");
  const figure = (
    <>
      <span className={s.shadow} aria-hidden />
      <CardFigure customization={shown} ballId={guest ? null : ballId} animation={motion ? move : null} gap={[3.5, 5.5]} style={{ width: "100%" }} />
    </>
  );

  return (
    <section className={s.hero} aria-label={t("playProfile.label")} data-play-profile={guest ? "guest" : "member"} data-dress={dress ? "" : undefined}>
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
            <Link href="/profile" prefetch={false} className={s.figure} {...dress?.swipe} aria-label={t("playProfile.openProfile", { name })}>
              {figure}
            </Link>
          )}
          {dress && <DressArrows dress={dress} />}
          {!reduce && (
            <button type="button" className={s.motionBtn} onClick={() => setMotion(!motion)} aria-label={motionLabel} title={motionLabel}>
              {motion ? <Pause size={14} fill="currentColor" aria-hidden /> : <Play size={14} fill="currentColor" aria-hidden />}
            </button>
          )}
        </div>

        <div className={s.info}>
          <div className={s.head}>
            {guest ? (
              <div className={s.id}>
                <span className={s.name}>
                  <span className={s.nameText}>{name}</span>
                </span>
                <span className={s.sub}>{sub}</span>
              </div>
            ) : (
              <HeroName name={name} sub={sub} flag={country ? <CountryFlag code={country} className={s.flag} /> : null} />
            )}
            {!guest && (
              <span className={s.headEnd}>
                <ClubCrest club={club} />
              </span>
            )}
          </div>

          {guest || !SEASON_ROAD_ENABLED
            ? <div className={levelClass} data-profile-level={level}>{levelBar}</div>
            : <Link href={SEASON_ROAD_ROUTE} prefetch={false} className={levelClass} data-profile-level={level}>{levelBar}</Link>}

          {guest ? (
            <GuestPitch />
          ) : (
            <div className={s.ranks}>
              {ranked.map((game) => (
                <RankTile key={game.slug} slug={game.slug as keyof typeof GAME_TITLE_KEY} userId={userId} games={games} />
              ))}
            </div>
          )}

          {dress && <DressPanel dress={dress} />}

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
                {/* Not reopened mid-save: a picker seeded before the save lands would offer to undo it. */}
                <button ref={customiseRef} type="button" className={s.btnGreen} onClick={openPicker} disabled={savingAvatar} aria-haspopup="dialog" data-profile-customise>
                  <Shirt size={16} aria-hidden />
                  <span>{t("playProfile.customise")}</span>
                </button>
                <Link href="/store" prefetch={false} className={s.btnYellow} onClick={() => markStoreSource("play_profile")}>
                  <ShoppingBag size={16} aria-hidden />
                  <span>{t("playProfile.store")}</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
      {!guest && pickerFor === userId && (
        <AvatarPicker
          open={pickerOpen}
          onOpenChange={(next) => (next ? showPicker(true) : closePicker())}
          currentCustomization={avatar ?? null}
          isSaving={savingAvatar}
          initialTab="animation"
          card={{ tier, tierLabel: tierLabel(tier) }}
          onSelect={async (url) => {
            setSavingAvatar(true);
            const saved = await saveAvatar(url);
            setSavingAvatar(false);
            // Dismissed meanwhile: already closed, and focus stays wherever the player has moved it.
            if (saved && openRef.current) closePicker();
          }}
        />
      )}
    </section>
  );
}
