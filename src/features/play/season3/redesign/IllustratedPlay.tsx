"use client";

import { useRef, useState } from "react";
import { skyShotBoardQuery, skyShotStreakQuery } from "../gamePage/skyShotBoardQuery";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Search, Star, Wifi, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { leaderboardGame, rankLayerBoardOf } from "@/features/leaderboard/boards";
import { useRankDiscovery, useRankLayerBoardRank } from "@/features/leaderboard/rankLayerBoards";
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

type CardProps = { card: Season3Card; env: CardEnv; preview: boolean };
const world = { kind: "global" } as const;

function Rank({ slug, userId, games }: { slug: string; userId: string; games: readonly string[] | null }) {
  const { t } = useLocale();
  const mode = slug === "match" ? "ranked" : slug === "mini-football-grid" ? "ticTacToe" : "auction";
  const layer = rankLayerBoardOf(leaderboardGame(slug), games);
  const legacy = useBoardRank(mode, world, userId, undefined, !layer && (games !== null || mode === "auction"));
  const current = useRankLayerBoardRank(layer, world, userId, !!layer);
  if (games === null && mode !== "auction") return null;
  const rank = (layer ? current : legacy).data?.entry.rank;
  return rank ? <em>{t("playSeason3.position", { rank })}</em> : null;
}

function Sky({ card, env, preview }: CardProps) {
  const { t, locale } = useLocale();
  const play = useCardPlay(card, env);
  const client = useQueryClient();
  const id = useAuthStore((state) => state.user?.id);
  const { data } = useQuery({
    ...skyShotStreakQuery(id, locale),
    enabled: !preview && !env.isGuest && !!id,
  });
  const played = !preview && (card.dailyDone || !!data?.playedToday);
  const streak = preview ? 6 : env.isGuest ? 0 : (data?.current ?? 0);
  const reset = preview ? t("profileCollection.playStats.hoursMinutes", { h: 9, m: 14 }) : env.unlockLabel(card.slug);
  return (
    <SkyBanner
      onClick={play ? (event) => {
        // Start the board alongside navigation, before the game page bundle mounts.
        if (!preview) void client.prefetchQuery(skyShotBoardQuery(id, locale));
        play(event);
      } : undefined}
      streak={streak}
      played={played}
      streakLabel={preview || (!env.isGuest && data) ? t("playSeason3.streak", { count: streak }) : ""}
      caption={played ? t("playSeason3.dailyDone") : t("playSeason3.questionsToday")}
      reset={reset ? (played ? t("playSeason3.newIn") + " " + reset : t("playSeason3.endsIn", { time: reset })) : ""}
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
  const done = preview ? ["name-chain", "tenable"].includes(card.slug) : card.dailyDone;
  let label;
  if (primary) {
    if (preview)
      label = <em>{t("playSeason3.position", { rank: card.slug === "match" ? 128 : card.slug === "auction" ? 206 : 41 })}</em>;
    else if (userId && !env.isGuest) label = <Rank slug={card.slug} games={games ?? null} userId={userId} />;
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
  preview: boolean;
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

export function IllustratedPlay({ cards, env, preview }: { cards: Season3Card[]; env: CardEnv; preview: boolean }) {
  const { t } = useLocale();
  const { pending, code, setCode, enterRoom, join } = useRoomEntry(env.isGuest);
  const dialog = useRef<HTMLDialogElement>(null);
  const discovery = useRankDiscovery();
  const games = discovery.retry ? null : discovery.games;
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
