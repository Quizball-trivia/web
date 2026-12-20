"use client";

import { useEffect, useRef } from "react";
import { skyShotBoardQuery, skyShotStreakQuery } from "../gamePage/skyShotBoardQuery";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChartNoAxesColumnIncreasing, Clock3, Globe, Swords, Trophy, User, UsersRound } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { useRankGames } from "@/features/leaderboard/rankLayerBoards";
import { nextStreakBonus } from "@/features/rewards/MatchdayStreakCard";
import { rewardsQueryKey, useRewardsState } from "@/features/rewards/useRewards";
import { skyShotCopy } from "@/features/sky-shot/skyShot.copy";
import { formatAltitude, heightOfScore, MAX_SCORE, metresAt } from "@/features/sky-shot/skyShot.logic";
import { releaseDay } from "@/features/wordgames/daily/wordDaily.logic";
import { usePlayStats } from "@/features/profile/season3/collection/api";
import { playSlugOf, winRate } from "@/features/profile/season3/collection/playTime";
import { GAME_DURATIONS } from "../gameDurations";
import { useModeRank } from "./useModeRank";
import { extractFriendInviteCode } from "@/lib/friend/inviteCode";
import { useAuthStore } from "@/stores/auth.store";
import { playPopularityKey } from "@/features/play/playCatalog";
import { usePlayOrder } from "../../PlayOrderProvider";
import { orderPlayList } from "../playLayout";
import { useRoomEntry } from "../BandsPlay";
import { type CardEnv, useCardPlay } from "../Season3Card";
import type { Season3Card } from "../season3Cards";
import { library, ranked, type GameArt } from "./art";
import { GameTile, PlayGrid, SkyBanner } from "./PlayGrid";
import { PlayProfile } from "./PlayProfile";
import s from "./Play.module.css";

type Sample = boolean | "new" | "done";
type CardProps = { card: Season3Card; env: CardEnv; preview: Sample };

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
  const { rank, points, layer } = useModeRank(slug, userId, games);
  // Reuse the profile's single account-scoped query for all three games.
  const { data } = usePlayStats(userId, true);
  const record = data?.visible && !data.pending ? data.games?.find(g => playSlugOf(g.game) === slug) : undefined;
  const rate = record ? winRate(record.wins, record.decided) : null;
  return <RankLabel slug={slug} rank={rank} points={points} rate={rate} layer={layer} />;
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
  primary = false,
  description,
  players,
  badge,
  done: dailyDone = false,
}: {
  game: GameArt; games?: readonly string[] | null; primary?: boolean;
  description?: string; players?: string | null; badge?: string | null; done?: boolean;
} & CardProps) {
  const { locale } = useLocale();
  const play = useCardPlay(card, env);
  const userId = useAuthStore((state) => state.user?.id);
  let label;
  if (primary) {
    if (preview === "new") label = <Format slug={card.slug} />;
    else if (preview) label = <SampleRank slug={card.slug} />;
    else if (userId && !env.isGuest) label = <Rank slug={card.slug} games={games ?? null} userId={userId} />;
    else label = <Format slug={card.slug} />;
  } else {
    label = players ?? null;
  }
  return (
    <GameTile
      game={locale === "en" || primary ? game : { ...game, title: card.title }}
      label={label}
      description={description}
      badge={badge}
      done={dailyDone}
      primary={primary}
      onClick={play ?? undefined}
    />
  );
}

/** Board games: played across a board with friends or online, listed under the main list (owner 12-20). */
const BOARD_GAMES = new Set(["football-codenames", "football-horserace", "football-treble", "football-chess"]);

function WaysToPlay() {
  const { t } = useLocale();
  const ways = [
    { Icon: User, color: "#FFE500", title: t("playSeason3.ways.solo"), line: t("playSeason3.ways.soloLine") },
    { Icon: Globe, color: "#3EE07F", title: t("playSeason3.ways.online"), line: t("playSeason3.ways.onlineLine") },
    { Icon: UsersRound, color: "#FF8FB1", title: t("playSeason3.ways.friends"), line: t("playSeason3.ways.friendsLine") },
  ];
  return (
    <div className={s.ways}>
      <h2>{t("playSeason3.ways.title")}</h2>
      <ul>
        {ways.map(({ Icon, color, title, line }) => (
          <li key={title}>
            <b style={{ color }}><Icon size={17} strokeWidth={2.6} aria-hidden />{title}</b>
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MoreGames({
  bySlug,
  env,
  preview,
}: {
  bySlug: Map<string, Season3Card>;
  env: CardEnv;
  preview: Sample;
}) {
  const { t, locale } = useLocale();
  const { weeklyPlayers } = usePlayOrder();
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  // Most played first, nothing pinned ahead of it: everyone sees the same order.
  const items = orderPlayList(library, [], weeklyPlayers).flatMap((game) => {
    const card = bySlug.get(game.slug);
    if (!card) return [];
    const players = weeklyPlayers?.[playPopularityKey(game.slug)] ?? 0;
    return [{ game, card, players }];
  });
  const tiles = (list: typeof items) => list.map(({ game, card, players }) => {
    const daily = card.group === "daily";
    const done = preview === "new" ? false : preview ? ["name-chain", "tenable"].includes(card.slug) : card.dailyDone;
    return (
      <Tile
        key={game.slug}
        game={game}
        card={card}
        env={env}
        preview={preview}
        description={card.description}
        players={players >= 50 ? t("playSeason3.weekly", { n: compact.format(players) }) : null}
        badge={daily ? (done ? t("playSeason3.dailyBadgeDone") : t("playSeason3.dailyBadgeNew")) : null}
        done={daily && done}
      />
    );
  });
  const main = items.filter(({ game }) => !BOARD_GAMES.has(game.slug));
  const boards = items.filter(({ game }) => BOARD_GAMES.has(game.slug));
  return (
    <>
      <WaysToPlay />
      <div className={s.lib}>{tiles(main)}</div>
      {boards.length > 0 && (
        <>
          <h2 className={s.boardHeading}>{t("playSeason3.boardGames")}</h2>
          <p className={s.sub}>{t("playSeason3.boardGamesHint")}</p>
          <div className={s.lib}>{tiles(boards)}</div>
        </>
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
  // No pins on Play any more (no way to unpin): ranked games follow weekly players too.
  const primary = orderPlayList(ranked, [], weeklyPlayers).map((game) => {
    const card = bySlug.get(game.slug);
    return card ? (
      <Tile key={game.slug} game={game} card={card} env={env} primary preview={preview} games={games} />
    ) : null;
  });
  return (
    <section className={s.frame + " " + s.body} data-play-grid>
      <PlayGrid
        profile={!env.isGuest && !preview ? <PlayProfile /> : null}
        sky={sky && <Sky card={sky} env={env} preview={preview} />}
        primary={primary}
        more={<MoreGames bySlug={bySlug} env={env} preview={preview} />}
        copy={{
          ranked: t("playSeason3.rankedGames"),
          friendly: t("play.friendlyMatch"),
          hint: t("playSeason3.unrankedHint"),
          create: t("playSeason3.createRoom"),
          join: t("playSeason3.joinRoom"),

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
