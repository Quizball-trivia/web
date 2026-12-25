"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { GUEST_LOBBIES_ENABLED } from "@/lib/config";
import { trackPlayCardClicked } from "@/lib/analytics/game-events";
import { useGridPack, withGridPack } from "@/features/football-grid/gridPacks";
import { STORAGE_KEYS, storage } from "@/utils/storage";
import { rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { getAccessToken, getRefreshToken } from "@/lib/auth/tokenStorage";
import { compactNumber } from "@/lib/i18n/compactNumber";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { skyShotBoardQuery } from "../gamePage/skyShotBoardQuery";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChartNoAxesColumnIncreasing, Clock3, Globe, Swords, Trophy, User, UsersRound } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { useRankGames } from "@/features/leaderboard/rankLayerBoards";
import type { StreakPay } from "@/features/rewards/rewards.api";
import { usePlayerStreak } from "@/features/streaks/usePlayerStreak";
import { skyShotCopy } from "@/features/sky-shot/skyShot.copy";
import { formatAltitude, heightOfScore, MAX_SCORE, metresAt } from "@/features/sky-shot/skyShot.logic";
import { usePlayStats } from "@/features/profile/season3/collection/api";
import { playSlugOf, winRate } from "@/features/profile/season3/collection/playTime";
import { useOwnStandings } from "@/features/profile/season3/useOwnBestRank";
import { GAME_DURATIONS } from "../gameDurations";
import { gameActions } from "../gamePage/gameActions";
import { useModeRank } from "./useModeRank";
import { useAuthStore } from "@/stores/auth.store";
import { playPopularityKey } from "@/features/play/playCatalog";
import { usePlayOrder } from "../../PlayOrderProvider";
import { formatUnlockIn } from "../../playCards";
import { hrefFor, playCardGroup } from "../../playCards";
import { orderPlayList } from "../playLayout";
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

type Placement = { played: number; needed: number };

/** Along the bottom of the card: placement games played and how many are left until the rank shows. */
function PlacementStrip({ placement }: { placement: Placement }) {
  const { t } = useLocale();
  const left = Math.max(1, placement.needed - placement.played);
  return (
    <small className={s.strip} data-placement={placement.played}>
      <span className={s.bars} aria-hidden>
        {Array.from({ length: placement.needed }, (_, i) => <i key={i} data-on={i < placement.played || undefined} />)}
      </span>
      <strong>{t("play.rankedPlacement", { played: placement.played, required: placement.needed })}</strong>
      <span>{t(left === 1 ? "play.matchesLeft" : "play.matchesLeftPlural", { count: left })}</span>
    </small>
  );
}

/** Players and match length in one plain line, while the placement strip is on the card. */
function PlainFormat({ slug }: { slug: string }) {
  const { t } = useLocale();
  return (
    <span className={s.plainFormat}>
      {slug === "auction" ? t("playSeason3.auctionFormat") : <bdi dir="ltr">1v1</bdi>}
      <span aria-hidden> · </span>
      {t("profileCollection.playStats.minutes", { m: Math.round(GAME_DURATIONS[slug].medianSec / 60) })}
    </span>
  );
}

function RankLabel({ slug, rank, points, rate, layer }: {
  slug: string; rank?: number; points?: number; rate: number | null; layer?: boolean;
}) {
  const { t, locale } = useLocale();
  const unit = slug === "auction" && !layer ? t("leaderboard.colAP") : slug === "mini-football-grid" && !layer ? t("leaderboard.colTP") : t("leaderboard.colRP");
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

type RankProps = { slug: string; userId: string; games: readonly string[] | null };

/** `known`: false until it is clear whether the player is still in placement. */
function useCardRank({ slug, userId, games }: RankProps) {
  const board = useModeRank(slug, userId, games);
  // The standing is read again as soon as a rated match settles; the table's own row can lag behind it.
  const standings = useOwnStandings();
  const standing = board.layer ? standings?.[slug] : null;
  if (!standing) return { ...board, placement: null, known: games !== null && (!board.layer || !!standings) };
  return { rank: standing.rank ?? undefined, points: standing.rp, layer: board.layer, placement: standing.placed ? null : standing.placement, known: true };
}

function OwnPlacement(props: RankProps) {
  const { placement } = useCardRank(props);
  return placement && <PlacementStrip placement={placement} />;
}

function Rank(props: RankProps) {
  const { slug, userId } = props;
  const { rank, points, layer, placement, known } = useCardRank(props);
  // Reuse the profile's single account-scoped query for all three games.
  const { data } = usePlayStats(userId, true);
  const record = data?.visible && !data.pending ? data.games?.find(g => playSlugOf(g.game) === slug) : undefined;
  const rate = record ? winRate(record.wins, record.decided) : null;
  // A win rate over one or two games says nothing: it comes with the rank.
  if (placement) return <PlainFormat slug={slug} />;
  if (!known && !rank) return <Format slug={slug} />;
  return <RankLabel slug={slug} rank={rank} points={points} rate={rate} layer={layer} />;
}

function SampleRank({ slug }: { slug: string }) {
  const sample = slug === "match" ? { rank: 128, points: 1840, rate: 68 }
    : slug === "auction" ? { rank: 206, points: 1260, rate: 42 }
    : { rank: 41, points: 2125, rate: 74 };
  return <RankLabel slug={slug} {...sample} layer />;
}

const SAMPLE_TIERS = [{ from: 1, coins: 300 }, { from: 3, coins: 400 }, { from: 7, coins: 500 }, { from: 14, coins: 650 }, { from: 30, coins: 800 }, { from: 60, coins: 1000 }];
const samplePay = (todayDays: number): StreakPay => {
  const next = SAMPLE_TIERS.find((tier) => tier.from > todayDays);
  return { today: coinsOnDay(SAMPLE_TIERS, todayDays), todayDays, next: next ? { days: next.from, coins: next.coins, inDays: next.from - todayDays } : null, tiers: SAMPLE_TIERS };
};
/** What the streak day that makes the streak `days` long pays, read off the ladder. */
function coinsOnDay(tiers: StreakPay["tiers"], days: number): number {
  return tiers.reduce((coins, tier) => (days >= tier.from ? tier.coins : coins), tiers[0]?.coins ?? 0);
}

// Illustrative player states for development previews only.
const dailySamples = {
  new: { streak: 0, pay: samplePay(1), score: null },
  returning: { streak: 6, pay: samplePay(7), score: null },
  done: { streak: 7, pay: samplePay(7), score: 500 },
};

function Sky({ card, env, preview, lead = false }: CardProps & { lead?: boolean }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const cardPlay = useCardPlay(card, env);
  const client = useQueryClient();
  const id = useAuthStore((state) => state.user?.id);
  const { day, member: memberStreak, days, known, playedToday } = usePlayerStreak(!preview && !env.isGuest);
  const sample = preview ? dailySamples[preview === true ? "returning" : preview] : null;
  const played = sample ? sample.score !== null : card.dailyDone || playedToday;
  // A visitor's Play starts the game itself (it needs no account). Once played, the card opens the game's page as before.
  const direct = env.isGuest && !preview && !played && card.mode ? hrefFor(card.mode) : null;
  const play = direct
    ? () => {
        trackPlayCardClicked({ slug: card.slug, group: "daily", destination: "quick_play" });
        storage.set(STORAGE_KEYS.LOCALE, locale);
        router.push(direct);
      }
    : cardPlay;
  const streak = sample?.streak ?? days;
  // What Longshot pays this player: today's coins (by the streak length today makes), then the next step.
  const pay: StreakPay | null = sample ? sample.pay : memberStreak?.pay ?? null;
  const coins = (n: number) => n.toLocaleString(locale);
  const top = pay ? Math.max(...pay.tiers.map((tier) => tier.coins)) : 0;
  const nextLine = pay?.next ? t("streak.payNext", { days: pay.next.days, coins: coins(pay.next.coins) }) : pay ? t("streak.payTop", { coins: coins(top) }) : null;
  const { data: board } = useQuery({
    ...skyShotBoardQuery(id, locale),
    enabled: played && !preview && !env.isGuest && !!id,
  });
  const today = id && !env.isGuest && board?.day === day && board.me?.userId === id ? board.me : null;
  const score = sample ? sample.score : today?.score;
  const copy = skyShotCopy(locale);
  const result = score == null ? null : formatAltitude(metresAt(heightOfScore(score)), locale) + " · " + score + "/" + MAX_SCORE + " " + copy.points;
  const unlock = preview ? formatUnlockIn((9 * 60 + 14) * 60_000, locale) : env.unlockLabel(card.slug);
  const reset = locale === "en" ? unlock.replace("h ", " h ").replace(/m$/, " min") : unlock;
  return (
    <SkyBanner
      onClick={play ? (event) => {
        // Start the board alongside navigation, before the game page bundle mounts.
        if (!preview) void client.prefetchQuery(skyShotBoardQuery(id, locale));
        play(event);
      } : undefined}
      title={card.title}
      guest={env.isGuest && !preview && !played}
      hero={lead}
      rankedLink={lead}
      played={played}
      pay={!pay ? null : played ? { label: t("streak.payTomorrow"), coins: coinsOnDay(pay.tiers, pay.todayDays + 1) } : { label: t("rewards.calendarToday"), coins: pay.today }}
      // No streak yet: say that this is the streak game and its pay grows. With one: the next step up.
      payNote={!pay ? null : !played && streak === 0 ? t("streak.payGrows", { coins: coins(top) }) : nextLine}
      subtitle={played ? result : copy.tag}
      streakLabel={!preview && !known ? null : streak ? t("playSeason3.streak", { count: streak }) : played ? t("playSeason3.dailyDone") : t("playSeason3.startStreak")}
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
  const gridPack = useGridPack();
  // Members: "Play" on a ranked card goes where the game page's "Play online" goes, one step sooner.
  const online = primary && !preview && userId && !env.isGuest ? gameActions(card, { openOnline: NO_ONLINE }).find((action) => action.kind === "online")?.href : null;
  const playHref = !online || online.startsWith("/play?") ? null : card.online === "grid" ? withGridPack(online, gridPack) : online;
  let label;
  let footer;
  if (primary) {
    if (preview === "new") {
      label = <PlainFormat slug={card.slug} />;
      footer = <PlacementStrip placement={{ played: 0, needed: 3 }} />;
    } else if (preview) label = <SampleRank slug={card.slug} />;
    else if (userId && !env.isGuest) {
      const own = { slug: card.slug, games: games ?? null, userId };
      label = <Rank {...own} />;
      footer = <OwnPlacement {...own} />;
    } else label = <Format slug={card.slug} />;
  } else {
    label = players ?? null;
  }
  return (
    <GameTile
      game={locale === "en" || primary ? game : { ...game, title: card.title }}
      label={label}
      footer={footer}
      description={description}
      badge={badge}
      done={dailyDone}
      primary={primary}
      onClick={play ?? undefined}
      playHref={playHref}
      onPlayNow={() => {
        trackPlayCardClicked({ slug: card.slug, group: playCardGroup(card.slug), destination: "quick_play" });
        // App routes read the stored language: the game opens in the language the player is reading.
        storage.set(STORAGE_KEYS.LOCALE, locale);
      }}
    />
  );
}

const NO_ONLINE: ReadonlySet<string> = new Set();

/** Board games: played across a board with friends or online, listed under the main list (owner 12-20). */
const BOARD_GAMES = new Set(["football-codenames", "football-horserace", "football-treble"]);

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
        players={players >= 50 ? t("playSeason3.weekly", { n: compactNumber(players, locale) }) : null}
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

const subscribeNever = () => () => {};
const holdsSession = () => getAccessToken() !== null || getRefreshToken() !== null;

/**
 * A browser that holds a session whose account is still being read: laid out as a member's from the first frame, so the
 * visitor's page (Longshot on top, the account card under the games) never appears and jumps away under a returning
 * player's thumb. The server and the first client render know nothing of the browser's storage and say no.
 */
function useReturningMember(): boolean {
  const loading = useAuthStore((state) => state.status === "loading");
  const held = useSyncExternalStore(subscribeNever, holdsSession, () => false);
  return loading && held;
}

export function IllustratedPlay({ cards, env, preview }: { cards: Season3Card[]; env: CardEnv; preview: Sample }) {
  const { t } = useLocale();
  const openAuth = useAuthPromptStore((state) => state.open);
  const returning = useReturningMember();
  // The visitor's page: Longshot first, the account card after the games.
  const visitor = env.isGuest && !preview && !returning;
  const games = useRankGames();
  const bySlug = new Map(cards.map((card) => [card.slug, card]));
  const sky = bySlug.get("sky-shot");
  // Always the same three places (Kick Off, Tic Tac Toe, Auction): a card a player has learned to find does not move.
  const primary = ranked.map((game) => {
    const card = bySlug.get(game.slug);
    return card ? (
      <Tile key={game.slug} game={game} card={card} env={env} primary preview={preview} games={games} />
    ) : null;
  });
  return (
    <section className={s.frame + " " + s.body} data-play-grid>
      <PlayGrid
        profile={!preview && !visitor ? <PlayProfile /> : null}
        lead={visitor && sky ? <Sky card={sky} env={env} preview={preview} lead /> : null}
        join={visitor ? <PlayProfile /> : null}
        sky={sky && !visitor ? <Sky card={sky} env={env} preview={preview} /> : null}
        primary={primary}
        more={<MoreGames bySlug={bySlug} env={env} preview={preview} />}
        copy={{
          ranked: t("playSeason3.rankedGames"),
          friendly: t("play.friendlyMatch"),
          hint: t("playSeason3.unrankedHint"),
          create: t("playSeason3.createRoom"),
          join: t("friendHub.joinByCode"),
        }}
        onFriendly={(event) => {
          if (!env.isGuest || GUEST_LOBBIES_ENABLED) return;
          event.preventDefault();
          // Back to the tab they asked for (Create room or Join by code) once signed in.
          const href = event.currentTarget.getAttribute("href");
          rememberPostAuthRedirect(href?.startsWith("/play/friend") ? href : "/play/friend");
          openAuth("social");
        }}
      />
    </section>
  );
}
