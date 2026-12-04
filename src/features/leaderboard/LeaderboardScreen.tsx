"use client";

import { useOpenOnlineSlugs } from "@/features/online-kit/useOpenOnlineGames";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Trophy } from "lucide-react";

import { profileHandle } from "@/lib/hooks/useProfileNavigation";
import {
  useBoard,
  useBoardRank,
  useLeaderboardSeasons,
  useStandings,
} from "@/lib/queries/leaderboard.queries";
import type {
  BoardKind,
  BoardScope,
  BoardStanding,
  BoardView,
  LeaderboardStanding,
} from "@/lib/domain/leaderboard";
import { normalizeCountryCode } from "@/lib/geo/countryCode";
import { useLocale } from "@/contexts/LocaleContext";
import { useActiveEventMode } from "@/lib/hooks/useActiveEventMode";
import { usePlayer } from "@/contexts/PlayerContext";
import { useAuthStore } from "@/stores/auth.store";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import type { StandingsApiResponse } from "@/lib/repositories/leaderboard.repo";
import { SEASON_3_ENABLED } from "@/lib/config";
import {
  DEFAULT_LEADERBOARD_GAME,
  boardSearch,
  clubOf,
  leaderboardGame,
  parseBoardParams,
  parseGameParam,
  rankLayerBoardOf,
  sameScope,
  type LeaderboardMode,
} from "./boards";
import { useRankGames, useRankLayerBoard, useRankLayerBoardRank } from "./rankLayerBoards";
import { LeaderboardView } from "./LeaderboardView";
import { useLeaderboardGameOrder } from "./useGameOrder";
import type { LeaderboardSelectOption } from "./components/LeaderboardSelect";

// Season 3 only: kept out of the page's bundle while the flag is off.
const GameSelector = dynamic(() => import("./components/GameSelector").then((m) => m.GameSelector));
const GamePlayCta = dynamic(() => import("./components/GameSelector").then((m) => m.GamePlayCta));
const GameName = dynamic(() => import("./components/GameSelector").then((m) => m.GameName));

interface LeaderboardScreenProps {
  currentPlayerId?: string;
}

/** Stands in for `seasonId === null` (the live season) inside the select. */
const CURRENT_SEASON_VALUE = "current";

/** Season 3: the game last picked in the selector, for a visit whose link names none. */
const LAST_GAME_KEY = "quizball:leaderboard-game";

function readLastGame(): string | null {
  try {
    return leaderboardGame(window.localStorage.getItem(LAST_GAME_KEY))?.slug ?? null;
  } catch {
    return null;
  }
}

function writeLastGame(slug: string) {
  try {
    window.localStorage.setItem(LAST_GAME_KEY, slug);
  } catch {
    // Storage refused (private mode): the choice lasts for this visit only.
  }
}

/** Never a real search: forces the next render to read the URL again. */
const POPPED = "\u0000popstate";

/** The browser's current query, in the form `useSearchParams().toString()` gives. */
function browserSearch(): string {
  return typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).toString();
}

function toStandings(data: StandingsApiResponse | undefined): LeaderboardStanding[] {
  return (data?.standings ?? []).map((row) => ({ ...row, isMine: row.key === data?.viewer?.mine }));
}

export function LeaderboardScreen({ currentPlayerId }: LeaderboardScreenProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useLocale();
  const { isEventMode } = useActiveEventMode();
  const authStatus = useAuthStore((state) => state.status);
  const isGuest = authStatus !== "authenticated";
  const authUser = useAuthStore((state) => state.user);
  const openAuthPrompt = useAuthPromptStore((state) => state.open);

  // A shared link opens straight on its board; the URL then follows the screen.
  const [initial] = useState(() => parseBoardParams(new URLSearchParams(searchParams.toString())));
  const [linkedGame] = useState(() => (SEASON_3_ENABLED ? parseGameParam(new URLSearchParams(searchParams.toString())) : null));
  // Season 3: the selected game; its table (if any) is the mode. Null with the flag off.
  const [game, setGame] = useState<string | null>(SEASON_3_ENABLED ? linkedGame ?? DEFAULT_LEADERBOARD_GAME : null);
  const [mode, setMode] = useState<LeaderboardMode>(leaderboardGame(game)?.board ?? initial.mode);
  const [scope, setScope] = useState<BoardScope>(initial.scope ?? { kind: "global" });
  const [view, setView] = useState<BoardView>(initial.view);
  const [seasonId, setSeasonId] = useState<string | null>(null);
  const [pickerKind, setPickerKind] = useState<"country" | "club" | null>(null);
  const [countryPick, setCountryPick] = useState<string | null>(initial.scope?.kind === "country" ? initial.scope.country : null);
  const [clubPick, setClubPick] = useState<string | null>(initial.scope?.kind === "club" ? initial.scope.club : null);

  // Navigation to another board link (a profile badge, back/forward) moves the
  // screen; when the URL is just echoing the screen, nothing changes.
  const search = searchParams.toString();
  const [syncedSearch, setSyncedSearch] = useState(search);
  // Season 3: the screen writes the browser's URL in place and Next hands it back later, perhaps only the last of
  // several. A search that is behind the browser's URL is such a late echo (an external link or back/forward moves the
  // browser's URL first), and so is the screen's own last write: neither moves the screen. Anything else is navigation.
  const [ownWrite] = useState(() => ({ last: null as string | null }));
  const ownEcho = SEASON_3_ENABLED && search !== syncedSearch && (search === ownWrite.last || search !== browserSearch());
  if (ownEcho) setSyncedSearch(search);
  else if (search !== syncedSearch) {
    setSyncedSearch(search);
    const parsed = parseBoardParams(new URLSearchParams(search));
    const nextScope = parsed.scope ?? { kind: "global" as const };
    if (SEASON_3_ENABLED) {
      // A bare /leaderboard link (the nav) opens the game picked last, as on arrival.
      const target = parseGameParam(new URLSearchParams(search)) ?? readLastGame();
      if (target && target !== game) selectGame(target, false);
    } else if (parsed.mode !== mode) setMode(parsed.mode);
    if (!sameScope(nextScope, scope)) setScope(nextScope);
    if (parsed.view !== view) setView(parsed.view);
    if (nextScope.kind === "country") setCountryPick(nextScope.country);
    if (nextScope.kind === "club") setClubPick(nextScope.club);
  }

  // A link that names no game opens the one picked last (read after hydration: the server has no storage).
  // The URL waits for it, so it never flashes the default game and then reads that back.
  const [gameSettled, setGameSettled] = useState(!SEASON_3_ENABLED || !!linkedGame);
  useEffect(() => {
    if (gameSettled) return;
    const last = readLastGame();
    if (last && last !== game) selectGame(last, false);
    setGameSettled(true);
    // Runs once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Season 3 games without a table yet show an empty board under the chosen filter and load no board data.
  // Nothing loads until the remembered game is known, so a remembered table-less game never asks for Quiz Match's board.
  // A rank-layer table (a ranked game of Season 3) exists only while the backend lists that game's ranked queue.
  const openOnline = useOpenOnlineSlugs();
  const selected = leaderboardGame(game);
  const hasBoard = !SEASON_3_ENABLED || (gameSettled && !!selected?.board && (!selected.rankKey || openOnline.has(selected.slug)));
  const isRanked = mode === "ranked";
  const season = isRanked ? seasonId ?? undefined : undefined;
  const groupKind = scope.kind === "global" ? null : scope.kind;
  // Quiz Match and Tic Tac Toe: the rank layer's table replaces the legacy one while the backend lists the game (the live
  // season only). Until the rank state is known neither loads, so the legacy rows never flash first.
  const rankGames = useRankGames();
  const layer = rankLayerBoardOf(selected, rankGames, seasonId !== null);
  const layerKnown = !SEASON_3_ENABLED || !selected?.rankLayer || rankGames !== null;
  const modeBoard = hasBoard && layerKnown && !layer;
  // The rank layer has no nation or club standings: a standings view (or link) on its table is the players view.
  if (layer && view === "standings") setView("players");
  const showStandings = !!groupKind && view === "standings" && !layer;
  // A standings link to a rank-layer table: the screen shows players, and the link must say so even when the screen's
  // own state did not change (the same board was already open).
  const standingsLinkOnLayer = !!layer && new URLSearchParams(search).get("view") === "standings";

  // The URL always follows the screen's board, never the other way round.
  useEffect(() => {
    if (!gameSettled) return;
    const next = boardSearch({ mode, scope, view }, game ?? undefined);
    if (SEASON_3_ENABLED) {
      // Season 3 writes the URL in place (a router round trip per tile could land after a newer pick and undo it), and
      // compares with the browser's URL: `search` may still be the previous pick, not yet published by Next.
      if (next.slice(1) === browserSearch()) return;
      ownWrite.last = next.slice(1);
      window.history.replaceState(null, "", `${pathname}${next}`);
      return;
    }
    if (next.slice(1) === search) return;
    router.replace(`${pathname}${next}`, { scroll: false });
    // Only the screen's own changes (and an invalid incoming link) write the URL; other URL changes arrive through `search` above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, scope, view, game, gameSettled, standingsLinkOnLayer]);

  // Next and the browser agree again: nothing of the screen's is still on its way.
  useEffect(() => {
    if (search === browserSearch()) ownWrite.last = null;
  }, [search, ownWrite]);

  // Back/forward is navigation even when it returns to the search Next last handed over (a write of the screen's
  // that Next never published): the screen re-reads the URL.
  useEffect(() => {
    if (!SEASON_3_ENABLED) return;
    const onPop = () => {
      ownWrite.last = null;
      setSyncedSearch(POPPED);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [ownWrite]);

  // The rank layer has no nation or club standings yet (like the other per-game tables).
  const countryStandings = useStandings(mode, "country", currentPlayerId, modeBoard && (groupKind === "country" || pickerKind === "country"));
  const clubStandings = useStandings(mode, "club", currentPlayerId, modeBoard && (!isGuest || groupKind === "club" || pickerKind === "club"));

  const myCountry = isGuest ? null : normalizeCountryCode(authUser?.country)?.toUpperCase() ?? null;
  // The server's canonical club id wins; the catalogue lookup covers the first paint.
  const localClub = clubOf(authUser?.favorite_club);
  // Hidden catalogue entries ("Lyon" → wl-lyon) are not the server's id, so only public ones stand in.
  const myClub = isGuest ? null : clubStandings.data?.viewer?.mine ?? (localClub && !localClub.hidden ? localClub.id : null);
  const countryChoice = countryPick ?? myCountry;
  const clubChoice = clubPick ?? myClub;

  const gameOrder = useLeaderboardGameOrder(SEASON_3_ENABLED);
  const legacyRows = useBoard(mode, scope, currentPlayerId, season, modeBoard && !showStandings);
  const legacyRank = useBoardRank(mode, scope, currentPlayerId, season, modeBoard && !isGuest);
  const layerRows = useRankLayerBoard(layer, scope, currentPlayerId, hasBoard && !showStandings);
  const layerRank = useRankLayerBoardRank(layer, scope, currentPlayerId, hasBoard && !isGuest);
  const board = layer ? layerRows : legacyRows;
  const rank = layer ? layerRank : legacyRank;

  // Season 3: only Quiz Match's table has seasons.
  const { data: seasonsData, isPending: seasonsPending } = useLeaderboardSeasons(!SEASON_3_ENABLED || (hasBoard && isRanked));
  const archivedSeasons = useMemo(() => seasonsData?.seasons ?? [], [seasonsData]);
  const currentSeasonNumber = seasonsData?.currentSeasonNumber ?? archivedSeasons.length + 1;
  const seasonOptions = useMemo<LeaderboardSelectOption<string>[]>(
    () => [
      { value: CURRENT_SEASON_VALUE, label: t("leaderboard.season", { n: currentSeasonNumber }) },
      ...[...archivedSeasons].reverse().map((item) => ({
        value: item.id,
        label: t("leaderboard.season", { n: item.seasonNumber }),
        icon: Trophy,
      })),
    ],
    [archivedSeasons, currentSeasonNumber, t],
  );

  const entries = hasBoard ? board.data : undefined;
  const userEntry = hasBoard ? entries?.find((entry) => entry.isCurrentUser || entry.id === currentPlayerId) ?? rank.data?.entry ?? null : null;
  // Until the session check ends nobody knows whether this is a member (rank strip) or a visitor (sign-in prompt).
  const viewerPending = authStatus === "loading" || (authStatus === "authenticated" && !!currentPlayerId && rank.isPending);
  const boardStanding: BoardStanding | null = rank.data
    ? { rank: rank.data.entry.rank, total: rank.data.entry.total, nextTarget: rank.data.nextTarget, topTenSlot: null, topTenGap: null }
    : null;

  const activeStandings = groupKind === "club" ? clubStandings : countryStandings;
  const pickerStandings = pickerKind === "club" ? clubStandings : countryStandings;
  const viewer = activeStandings.data?.viewer;
  const groupStanding: BoardStanding | null = viewer
    ? { rank: 0, total: 0, nextTarget: null, topTenSlot: viewer.slot, topTenGap: viewer.gap, livePoints: viewer.points }
    : null;

  const selectKind = (kind: BoardKind) => {
    if (kind === "global") {
      setScope({ kind: "global" });
      setView("players");
    } else if (kind === "country" && countryChoice) {
      setScope({ kind: "country", country: countryChoice });
    } else if (kind === "club" && clubChoice) {
      setScope({ kind: "club", club: clubChoice });
    }
  };

  const selectGroup = (kind: "country" | "club", value: string) => {
    if (kind === "country") setCountryPick(value);
    else setClubPick(value);
    setScope(kind === "country" ? { kind, country: value } : { kind, club: value });
    setView("players");
    setPickerKind(null);
  };

  function selectGame(slug: string, remember = true) {
    const board = leaderboardGame(slug)?.board;
    setGame(slug);
    if (board) setMode(board);
    // Archived seasons belong to Quiz Match's table.
    if (board !== "ranked") setSeasonId(null);
    setPickerKind(null);
    if (remember) writeLastGame(slug);
  }

  const handleEntryClick = (userId: string) => {
    if (isGuest) {
      openAuthPrompt();
      return;
    }
    // Prefer the unique nickname for a shareable URL; ids keep working.
    const nickname = entries?.find((entry) => entry.id === userId)?.username;
    router.push(`/profile/${profileHandle(userId, nickname)}`);
  };

  return (
    <LeaderboardView
      mode={mode}
      rankLayer={!!layer}
      onModeChange={setMode}
      seasonOptions={seasonOptions}
      seasonValue={seasonId ?? CURRENT_SEASON_VALUE}
      onSeasonChange={(value) => setSeasonId(value === CURRENT_SEASON_VALUE ? null : value)}
      isArchivedView={isRanked && seasonId !== null}
      seasonsPending={seasonsPending}
      scope={scope}
      view={view}
      countryChoice={countryChoice}
      clubChoice={clubChoice}
      myCountry={myCountry}
      myClub={myClub}
      onSelectKind={selectKind}
      onSelectGroup={selectGroup}
      onViewChange={setView}
      pickerKind={pickerKind}
      onOpenPicker={setPickerKind}
      onClosePicker={() => setPickerKind(null)}
      // A game without a table has no standings; the cache may still hold the previous game's.
      pickerStandings={modeBoard ? toStandings(pickerStandings.data) : []}
      standings={modeBoard ? toStandings(activeStandings.data) : []}
      standingsLoading={modeBoard && activeStandings.isLoading}
      entries={entries}
      isError={board.isError}
      userEntry={userEntry}
      viewerPending={viewerPending}
      boardStanding={boardStanding}
      groupStanding={groupStanding}
      currentPlayerId={currentPlayerId}
      onEntryClick={handleEntryClick}
      onSignIn={authStatus === "anonymous" ? openAuthPrompt : undefined}
      isEventMode={isEventMode}
      modeTabs={game ? <GameSelector value={game} onChange={selectGame} games={gameOrder} /> : undefined}
      subtitle={game ? <GameName slug={game} /> : undefined}
      noBoard={!!game && gameSettled && !hasBoard}
      // On a table, only once the viewer's rank lookup has come back empty (not failed), and not on a finished season.
      playCta={game && gameSettled && (!hasBoard || (!rank.isError && seasonId === null)) ? <GamePlayCta slug={game} soon={!hasBoard} /> : undefined}
    />
  );
}

/** The leaderboard route: the signed-in player's board view, or a visitor's. */
export function LeaderboardPageScreen() {
  const { player } = usePlayer();
  // Signed-out visitors browse the same board; only a member has a rank of their own.
  const isAuthenticated = useAuthStore((state) => state.status) === "authenticated";
  return <LeaderboardScreen currentPlayerId={isAuthenticated ? player.id : undefined} />;
}
