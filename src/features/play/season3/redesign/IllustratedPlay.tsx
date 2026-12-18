"use client";

import { useEffect, useRef, useState } from "react";
import { skyShotBoardQuery, skyShotStreakQuery } from "../gamePage/skyShotBoardQuery";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChartNoAxesColumnIncreasing, Check, Clock3, Search, Star, Swords, Trophy, UsersRound, Wifi, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { leaderboardGame, rankLayerBoardOf } from "@/features/leaderboard/boards";
import { useRankGames, useRankLayerBoardRank } from "@/features/leaderboard/rankLayerBoards";
import { nextStreakBonus } from "@/features/rewards/MatchdayStreakCard";
import { rewardsQueryKey, useRewardsState } from "@/features/rewards/useRewards";
import { skyShotCopy } from "@/features/sky-shot/skyShot.copy";
import { formatAltitude, heightOfScore, MAX_SCORE, metresAt } from "@/features/sky-shot/skyShot.logic";
import { releaseDay } from "@/features/wordgames/daily/wordDaily.logic";
import { usePlayStats } from "@/features/profile/season3/collection/api";
import { playSlugOf, winRate } from "@/features/profile/season3/collection/playTime";
import { GAME_DURATIONS } from "../gameDurations";
import { useBoardRank } from "@/lib/queries/leaderboard.queries";
import { extractFriendInviteCode } from "@/lib/friend/inviteCode";
import { useAuthStore } from "@/stores/auth.store";
import { gameActions } from "../gamePage/gameActions";
import { ONLINE_GAMES } from "@/features/online-kit/onlineGames";
import { matchesSearch } from "@/features/play/playCards";
import { usePlayOrder } from "../../PlayOrderProvider";
import { orderPlayList } from "../playLayout";
import { useRoomEntry } from "../BandsPlay";
import { type CardEnv, useCardPlay } from "../Season3Card";
import type { Season3Card } from "../season3Cards";
import { library, ranked, type GameArt } from "./art";
import { GameTile, PlayGrid, SkyBanner } from "./PlayGrid";
import s from "./Play.module.css";

type Sample = boolean | "new" | "done";
type CardProps = { card: Season3Card; env: CardEnv; preview: Sample };
const world = { kind: "global" } as const;

function Players({ slug }: { slug: string }) {
  const { t } = useLocale();
  if (slug === "auction") {
    return (
      <span className={s.players}>
        <UsersRound size={15} strokeWidth={2.5} aria-hidden />
        <span aria-hidden>4</span>
        <span className="sr-only">{t("playSeason3.auctionFormat")}</span>
      </span>
    );
  }
  return <span className={s.players}><Swords size={14} strokeWidth={2.5} aria-hidden /><bdi dir="ltr">1v1</bdi></span>;
}

function Format({ slug }: { slug: string }) {
  const { t } = useLocale();
  const minutes = Math.round(GAME_DURATIONS[slug].medianSec / 60);
  return (
    <span className={s.format}>
      <Players slug={slug} />
      <span><Clock3 size={13} aria-hidden />{t("profileCollection.playStats.minutes", { m: minutes })}</span>
    </span>
  );
}

function RankLabel({ slug, rank, points, rate, layer }: {
  slug: string; rank?: number; points?: number; rate: number | null; layer?: boolean;
}) {
  const { t, locale } = useLocale();
  const unit = slug === "auction" ? t("leaderboard.colAP") : slug === "mini-football-grid" && !layer ? t("leaderboard.colTP") : t("leaderboard.colRP");
  if (!rank && rate === null) return <Format slug={slug} />;
  return (
    <>
      {rank ? (
        <em>
          <Trophy size={14} strokeWidth={2.5} aria-hidden />
          <span className="sr-only">{t("playSeason3.position", { rank })}</span>
          <span aria-hidden>#{rank.toLocaleString(locale)}</span>
          {points != null && <span className={s.points}>{points.toLocaleString(locale)} {unit}</span>}
          <Players slug={slug} />
        </em>
      ) : <span className={s.format}><Players slug={slug} /></span>}
      {rate !== null && (
        <span className={s.rate}>
          <ChartNoAxesColumnIncreasing size={16} strokeWidth={3} aria-hidden />
          <strong>{rate}%</strong> {t("playSeason3.gamePage.record.winRate")}
        </span>
      )}
    </>
  );
}

function Rank({ slug, userId, games }: { slug: string; userId: string; games: readonly string[] | null }) {
  const mode = slug === "match" ? "ranked" : slug === "mini-football-grid" ? "ticTacToe" : "auction";
  const layer = rankLayerBoardOf(leaderboardGame(slug), games);
  const legacy = useBoardRank(mode, world, userId, undefined, !layer && (games !== null || mode === "auction"));
  const current = useRankLayerBoardRank(layer, world, userId, !!layer);
  const entry = (layer ? current : legacy).data?.entry;
  // Reuse the profile's single account-scoped query for all three games.
  const { data } = usePlayStats(userId, true);
  const record = data?.visible && !data.pending ? data.games?.find(g => playSlugOf(g.game) === slug) : undefined;
  const rate = record ? winRate(record.wins, record.decided) : null;
  return <RankLabel slug={slug} rank={entry?.rank} points={entry?.rankPoints} rate={rate} layer={!!layer} />;
}

function SampleRank({ slug }: { slug: string }) {
  const sample = slug === "match" ? { rank: 128, points: 1840, rate: 68 }
    : slug === "auction" ? { rank: 206, points: 1260, rate: 42 }
    : { rank: 41, points: 2125, rate: 74 };
  return <RankLabel slug={slug} {...sample} layer />;
}

// Illustrative player states for development previews only.
const dailySamples = {
  new: { streak: 0, bonus: { days: 3, coins: 100 }, score: null },
  returning: { streak: 6, bonus: { days: 7, coins: 300 }, score: null },
  done: { streak: 7, bonus: null, score: 500 },
};

function Sky({ card, env, preview }: CardProps) {
  const { t, locale } = useLocale();
  const play = useCardPlay(card, env);
  const client = useQueryClient();
  const id = useAuthStore((state) => state.user?.id);
  const { data } = useQuery({
    ...skyShotStreakQuery(id, locale),
    enabled: !preview && !env.isGuest && !!id,
  });
  const rewards = useRewardsState();
  const day = releaseDay();
  // Rewards are cached by account, while the daily challenge resets at midnight in Buenos Aires.
  const cachedStreak = !preview && !env.isGuest && rewards?.streak.rule === "sky_shot" ? rewards.streak : null;
  const staleDay = !!cachedStreak?.today && cachedStreak.today !== day;
  useEffect(() => {
    if (staleDay && id) void client.invalidateQueries({ queryKey: rewardsQueryKey(id) });
  }, [client, day, id, staleDay]);
  const memberStreak = staleDay ? null : cachedStreak;
  const sample = preview ? dailySamples[preview === true ? "returning" : preview] : null;
  const played = sample ? sample.score !== null : card.dailyDone || !!data?.playedToday || (memberStreak?.today === day && memberStreak.countedToday);
  const streak = sample?.streak ?? (env.isGuest ? 0 : memberStreak?.days ?? data?.current ?? 0);
  const bonus = sample ? sample.bonus : memberStreak ? nextStreakBonus(memberStreak) : null;
  const { data: board } = useQuery({
    ...skyShotBoardQuery(id, locale),
    enabled: played && !preview && !env.isGuest && !!id,
  });
  const today = id && !env.isGuest && board?.day === day && board.me?.userId === id ? board.me : null;
  const score = sample ? sample.score : today?.score;
  const copy = skyShotCopy(locale);
  const result = score == null ? null : formatAltitude(metresAt(heightOfScore(score))) + " · " + score + "/" + MAX_SCORE + " " + copy.points;
  const reset = preview ? "9 h 14 min" : env.unlockLabel(card.slug).replace("h ", " h ").replace(/m$/, " min");
  return (
    <SkyBanner
      onClick={play ? (event) => {
        // Start the board alongside navigation, before the game page bundle mounts.
        if (!preview) void client.prefetchQuery(skyShotBoardQuery(id, locale));
        play(event);
      } : undefined}
      title={card.title}
      guest={env.isGuest && !preview && !played}
      played={played}
      bonus={played ? null : bonus}
      subtitle={played ? result : copy.tag}
      streakLabel={streak ? t("playSeason3.streak", { count: streak }) : played ? t("playSeason3.dailyDone") : t("playSeason3.startStreak")}
      caption={played ? t("playSeason3.dailyDone") : t("playSeason3.questionsToday")}
      reset={played && reset ? t("playSeason3.newIn") + " " + reset : ""}
      cta={played ? t("playSeason3.table") : t("playSeason3.play")}
    />
  );
}

function Tile({
  game,
  card,
  env,
  preview,
  games,
  modes,
  primary = false,
}: { game: GameArt; modes?: string; games?: readonly string[] | null; primary?: boolean } & CardProps) {
  const { t, locale } = useLocale();
  const play = useCardPlay(card, env);
  const userId = useAuthStore((state) => state.user?.id);
  const done = preview === "new" ? false : preview ? ["name-chain", "tenable"].includes(card.slug) : card.dailyDone;
  let label;
  if (primary) {
    if (preview === "new") label = <Format slug={card.slug} />;
    else if (preview) label = <SampleRank slug={card.slug} />;
    else if (userId && !env.isGuest) label = <Rank slug={card.slug} games={games ?? null} userId={userId} />;
    else label = <Format slug={card.slug} />;
  } else {
    label = <>{done && <Check aria-label={t("playSeason3.dailyDone")} size={13} />}{modes}</>;
  }
  return (
    <GameTile
      game={locale === "en" || primary ? game : { ...game, title: card.title }}
      favourite={env.favs.includes(card.slug)}
      onFavourite={() => env.onToggleFav(card.slug)}
      label={label}
      primary={primary}
      onClick={play ?? undefined}
    />
  );
}

function MoreGames({
  bySlug,
  env,
  preview,
  games,
}: {
  bySlug: Map<string, Season3Card>;
  env: CardEnv;
  preview: Sample;
  games: readonly string[] | null;
}) {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const [favourites, setFavourites] = useState(false);
  const [onlineOnly, setOnlineOnly] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { weeklyPlayers } = usePlayOrder();
  const openOnline = new Set(ONLINE_GAMES.filter(g => preview || games?.includes(g.id)).map(g => g.slug));
  const items = orderPlayList(library, env.favs, weeklyPlayers).flatMap((game) => {
    const card = bySlug.get(game.slug);
    if (!card) return [];
    const actions = gameActions(card, { openOnline });
    const hasQueue = actions.some(action => action.kind === "online");
    const hasFriends = actions.some(action => action.kind === "friends");
    // "Online" is a match against an opponent found for you; a friends room alone is not it.
    const isOnline = hasQueue;
    const modes = [
      actions.some(action => action.kind === "play") && t("playSeason3.badge.solo"),
      hasFriends && t("playSeason3.badge.friends"),
      hasQueue && t("playSeason3.online"),
    ].filter(Boolean).join(" · ");
    return [{ game, card, modes, isOnline, saved: env.favs.includes(game.slug) }];
  });
  const shown = items.filter(
    ({ game, card, isOnline, saved }) =>
      (!favourites || saved) && (!onlineOnly || isOnline) && matchesSearch([game.title, ...card.searchTexts], query),
  );
  const filters = [
    {
      label: t("playSeason3.favourites"),
      Icon: Star,
      active: favourites,
      toggle: setFavourites,
      count: items.filter((item) => item.saved).length,
    },
    {
      label: t("playSeason3.online"),
      Icon: Wifi,
      active: onlineOnly,
      toggle: setOnlineOnly,
      count: items.filter((item) => item.isOnline).length,
    },
  ];
  return (
    <>
      <div className={s.filters}>
        <div className={s.search}>
          <Search aria-hidden size={18} />
          <input
            ref={input}
            type="search"
            value={query}
            placeholder={t("playSeason3.searchPlaceholder")}
            aria-label={t("playSeason3.searchPlaceholder")}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label={t("store.search.clear")}
              onClick={() => {
                setQuery("");
                input.current?.focus();
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>
        {filters.map(({ label, Icon, active, toggle, count }) => (
          <button
            type="button"
            key={label}
            aria-pressed={active}
            title={label}
            className={s.filter}
            onClick={() => toggle(!active)}
          >
            <Icon size={17} aria-hidden fill={Icon === Star ? "currentColor" : "none"} />
            <span>{label}</span>
            {count}
          </button>
        ))}
      </div>
      {shown.length ? (
        <div className={s.lib}>
          {shown.map(({ game, card, modes }) => (
            <Tile key={game.slug} modes={modes} game={game} card={card} env={env} preview={preview} />
          ))}
        </div>
      ) : (
        <p role="status" className={s.empty}>
          {query.trim()
            ? t("playSeason3.noMatches", { query: query.trim() })
            : favourites && !onlineOnly
              ? t("playSeason3.noFavourites")
              : t("play.finderNoMatches")}
        </p>
      )}
    </>
  );
}

export function IllustratedPlay({ cards, env, preview }: { cards: Season3Card[]; env: CardEnv; preview: Sample }) {
  const { t } = useLocale();
  const { pending, code, setCode, enterRoom, join } = useRoomEntry(env.isGuest);
  const dialog = useRef<HTMLDialogElement>(null);
  const games = useRankGames();
  const bySlug = new Map(cards.map((card) => [card.slug, card]));
  const sky = bySlug.get("sky-shot");
  const { weeklyPlayers } = usePlayOrder();
  const primary = orderPlayList(ranked, env.favs, weeklyPlayers).map((game) => {
    const card = bySlug.get(game.slug);
    return card ? (
      <Tile key={game.slug} game={game} card={card} env={env} primary preview={preview} games={games} />
    ) : null;
  });
  return (
    <section className={s.frame + " " + s.body} data-play-grid>
      <PlayGrid
        sky={sky && <Sky card={sky} env={env} preview={preview} />}
        primary={primary}
        more={<MoreGames bySlug={bySlug} games={games} env={env} preview={preview} />}
        copy={{
          ranked: t("playSeason3.rankedGames"),
          friendly: t("play.friendlyMatch"),
          hint: t("playSeason3.unrankedHint"),
          create: t("playSeason3.createRoom"),
          join: t("playSeason3.joinRoom"),
          more: t("playSeason3.moreGames"),
          subtitle: t("playSeason3.explore"),
        }}
        pending={pending}
        onCreate={() => enterRoom()}
        onJoin={() => dialog.current?.showModal()}
      />
      <dialog ref={dialog} className={s.joinDialog} aria-labelledby="join-room-title">
        <form onSubmit={join}>
          <label id="join-room-title" htmlFor="join-code">
            {t("playSeason3.joinRoom")}
          </label>
          <input
            id="join-code"
            required
            value={code}
            onChange={(e) => {
              const value = e.currentTarget.value;
              const invite = extractFriendInviteCode(value);
              e.currentTarget.setCustomValidity(
                value && (!invite || invite === "NEW") ? t("friend.enterValidCode") : "",
              );
              setCode(value);
            }}
            autoCapitalize="characters"
            placeholder={t("friend.roomCodePlaceholder")}
          />
          <div>
            <button type="button" className={s.w} onClick={() => dialog.current?.close()}>
              {t("common.cancel")}
            </button>
            <button type="submit" className={s.y} disabled={pending || !code.trim()}>
              {t("friendPlay.join")}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
