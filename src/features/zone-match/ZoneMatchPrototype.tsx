'use client';

/**
 * Zone match prototype — the whole ranked flow against a scripted opponent, no backend:
 *
 *   search → showdown → category draft (two bans each, five dealt to each side) → coin toss
 *   → 10 rounds, one continuous match (5 attacks each, in turn; the attacker picks one of their categories per
 *     attack)
 *   → full time
 *
 * No cards, as in a live match. Rules: `zoneMatch.rules.ts` (zones), `zoneMatch.machine.ts` (flow). The screens are the
 * live ranked match's: ShowdownScreen, NumericDraftView, KickoffCountdownOverlay, the possession viewport/HUD/pitch/
 * question panel (ZoneMatchStage) and the results hero. Multiple-choice questions come from the
 * drafted categories via the questions API, with the training/demo questions as a fallback.
 */

import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { FastForward, Goal, RefreshCw, Settings2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/contexts/LocaleContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { useAllCategoriesList } from '@/lib/queries/categories.queries';
import { getQuestionsListQuery } from '@/lib/queries/questions.queries';
import { playBgm, playSfx, preloadBgm, stopBgm, toggleMute } from '@/lib/sounds/gameSounds';
import { useMuted } from '@/lib/sounds/useGameSounds';
import type { GameQuestion } from '@/lib/domain';
import type { Locale } from '@/lib/i18n/locale-config';
import type { AvatarCustomization } from '@/types/game';
import { tierFromRp } from '@/utils/rankedTier';
import { TRAINING_PENALTY_QUESTIONS, TRAINING_QUESTIONS, localizeTrainingQuestion } from '@/features/training/data/trainingQuestions';
import { getDemoGameQuestions } from '@/features/demos/data/demoQuestions';
import { ShowdownScreen, type RenderCharacter } from '@/components/ShowdownScreen';
import { AvatarFullBody } from './AvatarFullBody';
import { SearchStadium3D } from './search/SearchStadium3D';
import { CoinToss } from './ZoneMatchCoinToss';
import { ResultsHero } from '@/features/game/results/ResultsHero';
import { SEASON_3_ENABLED } from '@/lib/config';
import { FullTimeCards } from './ZoneMatchFullTimeHero';
import { FullTimeActions, FullTimeHighlights, keyMomentOf, type BestCategory } from './ZoneMatchFullTimeExtras';
import type { GoalMoment } from './zoneMatch.replay';
import { GoalReplayGate, useGoalLog, winningGoal } from './ZoneMatchGoalReplay';
import { WinSceneGate } from './ZoneMatchWinScene';
import { useDevMoments } from './dark-arts/devMoments';
import { DARK_ART_GOALS } from './dark-arts/moments';
import { ZoneLoadoutsContext, ZoneMatchSeedContext, type ZoneSeatLoadouts } from './zoneMatch.loadouts';
import { MatchStatsDropdown } from '@/features/game/results/ResultsStatsPanel';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import type { SampleNumericQuestion } from '@/features/numeric-question/sampleNumericQuestions';
import {
  MCQ_MS,
  DRAFT_BANS,
  IDLE,
  draftBans,
  hasSkipped,
  reducer,
  skippable,
  type Category,
  type Content,
  type DraftStat,
  type MatchState,
  type Mcq,
  unusedCategories,
} from './zoneMatch.machine';
import { ZoneMatchDraft } from './ZoneMatchDraft';
import { CategoriesReveal } from './ZoneMatchCategories';
import { ZoneMatchStage, type ZoneMatchSeat } from './ZoneMatchStage';
import { ZoneMatchShootout } from './ZoneMatchShootout';
import { SAMPLE_NUMERIC_QUESTIONS } from '@/features/numeric-question/sampleNumericQuestions';
import { shootoutGoals } from './zoneMatch.shootout';
import { fill } from './zoneMatch.copy';
import { useZoneCopy } from './useZoneCopy';

const MCQ_FETCH_LIMIT = 30;
/** A category reaches the draft board only with this many playable ranked MCQs (a round can take several duels). */
const MIN_CATEGORY_MCQS = 6;
/** Stop checking once this many categories qualify — plenty for two different 12-card boards. */
const CHECKED_POOL_TARGET = 36;
const CHECK_BATCH = 8;
/** How long the scripted search takes to find someone, then the live "match found" hold before the showdown. */
const SEARCH_MS: [number, number] = [3500, 6000];
const MATCH_FOUND_HOLD_MS = 4200;
/** As in a live room: the silhouette turns into the rival, then the versus screen takes over. */
const REVEAL_MS = 1500;
/** The profile has no country; the prototype flags the player as Georgian. */
const PLAYER_COUNTRY = 'ge';

// ── Scripted opponent ────────────────────────────────────────────────────────

type Skill = 'sharp' | 'average' | 'wild';

const SKILLS: Record<Skill, { label: string; mcq: number; error: [number, number]; delayMs: [number, number]; noAnswer: number }> = {
  sharp: { label: 'Sharp', mcq: 0.85, error: [0, 0.08], delayMs: [1500, 4500], noAnswer: 0 },
  average: { label: 'Average', mcq: 0.65, error: [0.05, 0.3], delayMs: [2500, 7000], noAnswer: 0.05 },
  wild: { label: 'Wild', mcq: 0.45, error: [0.2, 0.7], delayMs: [3500, 10000], noAnswer: 0.15 },
};

const OPPONENT_CUSTOMIZATION: AvatarCustomization = { skin: 'skin_male_dark', jersey: 'jersey_red', hair: 'hair_boy_basic' };
const OPPONENT_NAME = 'rustaveli99';
const FALLBACK_PLAYER_CUSTOMIZATION: AvatarCustomization = { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' };

const between = ([lo, hi]: [number, number]) => lo + Math.random() * (hi - lo);
const pickOne = <T,>(items: readonly T[]): T | undefined => items[Math.floor(Math.random() * items.length)];

function scriptedGuess(question: SampleNumericQuestion, skill: Skill): { value: number | null; delayMs: number } {
  const profile = SKILLS[skill];
  const delayMs = between(profile.delayMs);
  if (Math.random() < profile.noAnswer) return { value: null, delayMs };
  const off = question.value * between(profile.error) * (Math.random() < 0.5 ? -1 : 1);
  return { value: Math.max(0, Math.round((question.value + off) / question.step) * question.step), delayMs };
}

/** The scripted opponent's answer. */
function scriptedAnswer(mcq: Mcq, skill: Skill): number {
  const { correctIndex, options } = mcq.question;
  if (Math.random() < SKILLS[skill].mcq) return correctIndex;
  return pickOne(options.map((_, i) => i).filter((i) => i !== correctIndex)) ?? correctIndex;
}

interface Tally { key: number | null; rows: BestCategory[] }
function tallied({ rows }: Tally, mcq: Mcq, category: Category): Tally {
  const row = rows.find((r) => r.category.id === category.id) ?? { category, answered: 0, correct: 0 };
  const right = mcq.answers.player === mcq.question.correctIndex ? 1 : 0;
  return { key: mcq.key, rows: [...rows.filter((r) => r !== row), { category, answered: row.answered + (mcq.answers.player === null ? 0 : 1), correct: row.correct + right }] };
}
/** As the server picks it: most right, then fewest answered. */
const bestOf = ({ rows }: Tally): BestCategory | null => rows.filter((r) => r.correct > 0).sort((a, b) => b.correct - a.correct || a.answered - b.answered)[0] ?? null;

/** As many categories as a live draft lays out. */
const DRAFT_POOL = 14;

/** Invented records, so the draft shows each side's percentages as it does live. */
function demoStats(pool: readonly Category[]): Record<string, DraftStat> {
  return Object.fromEntries(pool.map((c) => {
    const answered = 8 + Math.floor(Math.random() * 40);
    return [c.id, [answered, Math.round(answered * (0.3 + Math.random() * 0.55))] as DraftStat];
  }));
}

// ── Component ────────────────────────────────────────────────────────────────

const DEMO_CATEGORY = 'demo-';
const FALLBACK_CATEGORIES: Category[] = [
  ['Premier League', '🦁'], ['La Liga', '🇪🇸'], ['Serie A', '🇮🇹'], ['Bundesliga', '🇩🇪'], ['Ligue 1', '🇫🇷'],
  ['Champions League', '🏆'], ['World Cup', '🌍'], ['Euros', '🇪🇺'], ['Transfers', '💸'], ['Legends', '👑'],
  ['Goalkeepers', '🧤'], ['Stadiums', '🏟️'], ['Managers', '📋'], ['Derbies', '⚔️'], ['Ballon d’Or', '🥇'],
  ['Kits', '👕'], ['Records', '📈'], ['Copa América', '🌎'], ['Wonderkids', '⭐'], ['Finals', '🎯'],
  ['Strikers', '⚽'], ['Defenders', '🛡️'], ['Captains', '©️'], ['Nicknames', '🏷️'],
].map(([name, icon], i) => ({ id: `${DEMO_CATEGORY}${i}`, name, icon, imageUrl: null }));

/** `asPlayed`: from the search on, as a player gets it: no page before it, no tools beside it. `versus`: the live match's own versus screen. */
export function ZoneMatchPrototype({ asPlayed = false, versus }: { asPlayed?: boolean; versus?: (you: string, rival: string) => ReactNode }) {
  const { locale } = useLocale();
  const { player: profile } = usePlayer();
  // min_questions drops non-quiz and campaign-only categories; ranked question pools are checked below.
  const { data: categoriesData, isPending } = useAllCategoriesList({ min_questions: 1, is_active: 'true' });
  const [skill, setSkill] = useState<Skill>('average');
  // Playtesting: with timers off nothing moves on by itself; the Next button (or both sides acting) does.
  // Kept in localStorage so it survives a reload; the server render always has timers on.
  const timersOff = useSyncExternalStore(subscribeTimersOff, readTimersOff, () => false);
  const [screen, setScreen] = useState<'start' | 'search' | 'match'>(asPlayed ? 'search' : 'start');
  const [search, setSearch] = useState<{ startedAt: number; found: boolean } | null>(() => (asPlayed ? { startedAt: Date.now(), found: false } : null));
  const muted = useMuted();
  const [state, dispatch] = useReducer(reducer, IDLE);
  const goals = useGoalLog(state);
  // Your answers by category, as each question is revealed.
  const [tally, setTally] = useState<Tally>({ key: null, rows: [] });
  if (state.battleStep === 'mcqReveal' && state.mcq && state.roundCategory && tally.key !== state.mcq.key) setTally(tallied(tally, state.mcq, state.roundCategory));
  // One seed per match, as a live room has (its match id): the stage and the full-time replay of a goal then pick
  // the same shot and celebration for it.
  const [matchSeed, setMatchSeed] = useState(1);
  const [now, setNow] = useState(() => Date.now());
  // Dev: `?art=doormat,nottoday` gives both sides those celebrations (and the goal one, if it names one).
  const moments = useDevMoments();
  const devLoadouts = useMemo<ZoneSeatLoadouts | null>(() => {
    if (!moments) return null;
    const seat = { celebration: DARK_ART_GOALS.find((id) => moments.gridWon?.includes(id)) ?? 'knee', tifo: 'hoops', moments };
    return { you: seat, them: seat };
  }, [moments]);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const playerRp = profile.rankPoints ?? 1200;
  const playerSeat: ZoneMatchSeat = useMemo(
    () => ({ name: profile.username || 'You', avatarCustomization: profile.avatarCustomization ?? FALLBACK_PLAYER_CUSTOMIZATION, rankPoints: playerRp }),
    [profile.avatarCustomization, profile.username, playerRp],
  );
  const opponentSeat: ZoneMatchSeat = useMemo(
    () => ({ name: OPPONENT_NAME, avatarCustomization: OPPONENT_CUSTOMIZATION, rankPoints: Math.max(0, playerRp - 40) }),
    [playerRp],
  );

  const queryClient = useQueryClient();
  const candidates = useMemo<Category[]>(
    () =>
      (categoriesData?.items ?? [])
        .filter((c) => c.imageUrl)
        .map((c) => ({ id: c.id, name: c.name, imageUrl: c.imageUrl ?? null, icon: c.icon ?? null })),
    [categoriesData],
  );

  // Only categories that really have ranked questions reach the board: a drafted category with an empty pool used to
  // serve general questions under its name. Checked in the background; the fetched pools stay cached for the match.
  const [checked, setChecked] = useState<{ pool: Category[] } | null>(null);
  useEffect(() => {
    if (candidates.length === 0) return;
    let cancelled = false;
    void (async () => {
      const order = [...candidates].sort(() => Math.random() - 0.5);
      const pool: Category[] = [];
      for (let i = 0; i < order.length && pool.length < CHECKED_POOL_TARGET; i += CHECK_BATCH) {
        const batch = order.slice(i, i + CHECK_BATCH);
        const counts = await Promise.all(
          batch.map((category) =>
            queryClient
              .fetchQuery({ ...categoryQuestionsQuery(category.id, locale), staleTime: Infinity, retry: false })
              .then((data) => data.items.filter(isPlayableMcq).length, () => 0),
          ),
        );
        if (cancelled) return;
        batch.forEach((category, j) => {
          if (counts[j] >= MIN_CATEGORY_MCQS) pool.push(category);
        });
      }
      if (!cancelled) setChecked({ pool });
    })();
    return () => {
      cancelled = true;
    };
  }, [candidates, locale, queryClient]);

  /** null while the check runs; the sample categories when the API has nothing usable (e.g. signed out). */
  const categoryPool = useMemo<Category[] | null>(() => {
    if (!checked) return candidates.length === 0 && !isPending ? FALLBACK_CATEGORIES : null;
    return checked.pool.length >= DRAFT_POOL ? checked.pool : FALLBACK_CATEGORIES;
  }, [candidates.length, checked, isPending]);

  const findMatch = useCallback(() => {
    setMatchSeed(1 + Math.floor(Math.random() * 1_000_000));
    setTally({ key: null, rows: [] });
    dispatch({ type: 'RESET' });
    setSearch({ startedAt: Date.now(), found: false });
    setScreen('search');
  }, []);

  const startMatch = useCallback(() => {
    // The search music carries on into the showdown (the coin toss hands it to the kick-off track).
    setScreen('match');
    const all = categoryPool ?? FALLBACK_CATEGORIES;
    const pool = [...all].sort(() => Math.random() - 0.5).slice(0, DRAFT_POOL);
    dispatch({
      type: 'RESTART',
      categoryPool: all,
      decks: null,
      windowMode: 'question',
      draft: { pool: pool.map((c) => c.id), stats: { player: demoStats(pool), opponent: demoStats(pool) } },
      now: Date.now(),
    });
  }, [categoryPool]);

  const toStart = useCallback(() => {
    stopBgm(300);
    dispatch({ type: 'RESET' });
    setSearch(null);
    setScreen('start');
  }, []);

  // The scripted queue: someone turns up after a few seconds (and once the category check is done), then the live
  // "match found" hold.
  const searchFound = search?.found ?? null;
  const searchStartedAt = search?.startedAt ?? null;
  const poolReady = categoryPool !== null;
  useEffect(() => {
    if (screen !== 'search' || searchFound === null || searchStartedAt === null) return;
    if (searchFound) {
      const id = window.setTimeout(startMatch, asPlayed ? REVEAL_MS : MATCH_FOUND_HOLD_MS);
      return () => window.clearTimeout(id);
    }
    if (!poolReady) return;
    const wait = Math.max(0, searchStartedAt + between(SEARCH_MS) - Date.now());
    const id = window.setTimeout(() => setSearch((s) => (s ? { ...s, found: true } : s)), wait);
    return () => window.clearTimeout(id);
  }, [screen, searchFound, searchStartedAt, poolReady, startMatch, asPlayed]);

  const onToggleMute = useCallback(() => void toggleMute(), []);

  // Questions for both sides' categories (already cached by the pool check).
  const matchCategories = useMemo(() => [...state.categories.player, ...state.categories.opponent], [state.categories]);
  const questionQueries = useQueries({
    queries: matchCategories.map((category) => ({ ...categoryQuestionsQuery(category.id, locale), staleTime: Infinity, retry: false })),
  });
  const content = useMemo<Content>(() => {
    const fallbackMcqs = [
      ...[...TRAINING_QUESTIONS, ...TRAINING_PENALTY_QUESTIONS].map((q) => localizeTrainingQuestion(q, locale)),
      ...getDemoGameQuestions(locale as Locale),
    ].filter(isPlayableMcq);
    const mcqByCategory: Record<string, GameQuestion[]> = {};
    matchCategories.forEach((category, i) => {
      // A sample category has no questions of its own: it draws from the sample questions.
      mcqByCategory[category.id] = category.id.startsWith(DEMO_CATEGORY)
        ? fallbackMcqs
        : (questionQueries[i]?.data?.items ?? []).filter(isPlayableMcq);
    });
    return { mcqByCategory, fallbackMcqs, numerics: SAMPLE_NUMERIC_QUESTIONS };
  }, [locale, questionQueries, matchCategories]);
  const contentRef = useRef(content);
  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  // The clock that drives every timed transition (dev "timers off" holds everything).
  useEffect(() => {
    if (state.advanceAt === null || (timersOff && !asPlayed)) return;
    const id = window.setTimeout(
      () => dispatch({ type: 'ADVANCE', content: contentRef.current, now: Date.now() }),
      Math.max(0, state.advanceAt - Date.now()),
    );
    return () => window.clearTimeout(id);
  }, [state.advanceAt, state.seq, timersOff, asPlayed]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  // ── Sounds (the live match's cues) ──

  const stageKey = screen === 'match' ? state.stage : screen;
  useEffect(() => {
    // Ranked 1.0's music: the search loop from the search through the showdown, reveals and categories; the kick-off
    // track over the coin toss.
    if (stageKey === 'search') {
      preloadBgm('search');
      playBgm('search');
    } else if (stageKey === 'showdown' || stageKey === 'draft' || stageKey === 'categories') {
      playBgm('search');
    } else if (stageKey === 'lineup') {
      playBgm('match');
    } else if (stageKey === 'play') {
      // The kickoff countdown's music hands over to the whistle.
      stopBgm(300);
      playSfx('whistle');
    } else if (stageKey === 'fulltime') {
      playSfx('whistle');
      stopBgm(300);
    }
  }, [stageKey]);
  useEffect(() => () => stopBgm(0), []);

  // Your answer's right / wrong sound plays as it locks (McqPanel); the ball, the rival and the crowd are the stage's.

  // ── Scripted opponent (decisions read the latest state when their timer fires) ──

  const [rivalTyping, setRivalTyping] = useState<number | null>(null);
  const [rivalTouch, setRivalTouch] = useState<string | null>(null);
  const openNumericKey = state.numeric && !state.numeric.result && state.numeric.guesses.opponent.value === null ? state.numeric.key : null;
  useEffect(() => {
    if (openNumericKey === null) return;
    const s = stateRef.current;
    const question = s.numeric?.question;
    if (!question) return;
    const { value, delayMs } = scriptedGuess(question, skill);
    if (value === null) return;
    // From when the question can be answered, seen typing on the way.
    const from = Math.max(0, (s.numeric?.startedAt ?? 0) - Date.now());
    const typing = window.setTimeout(() => setRivalTyping(openNumericKey), from + delayMs * 0.4);
    const id = window.setTimeout(() => dispatch({ type: 'GUESS', side: 'opponent', value, now: Date.now() }), from + delayMs);
    return () => { window.clearTimeout(typing); window.clearTimeout(id); };
  }, [openNumericKey, skill]);

  const openMcqKey = state.battleStep === 'mcq' && state.mcq && state.mcq.answers.opponent === null
    ? state.mcq.key
    : null;
  useEffect(() => {
    if (openMcqKey === null) return;
    const s = stateRef.current;
    // From when the answers show, and in time.
    const wanted = Math.max(0, (s.mcq?.startedAt ?? 0) - Date.now()) + Math.min(between(SKILLS[skill].delayMs) * 0.75, MCQ_MS - 300);
    const delay = Math.min(wanted, Math.max(300, (s.mcq?.deadline ?? Infinity) - Date.now() - 300));
    const id = window.setTimeout(() => {
      const latest = stateRef.current;
      if (!latest.mcq || latest.battleStep !== 'mcq') return;
      dispatch({ type: 'ANSWER', side: 'opponent', index: scriptedAnswer(latest.mcq, skill), now: Date.now() });
    }, delay);
    return () => window.clearTimeout(id);
  }, [openMcqKey, skill]);

  // Their attack: they pick one of their categories after a moment.
  const opponentCategoryKey = state.stage === 'play' && state.battleStep === 'category' && state.possession.attacker === 'opponent' ? state.round : null;
  useEffect(() => {
    if (opponentCategoryKey === null) return;
    const pickAt = 1200 + Math.random() * 1200;
    const choice = pickOne(unusedCategories(stateRef.current, 'opponent'));
    // A finger over one or two of them first.
    const looks = [pickOne(unusedCategories(stateRef.current, 'opponent')), choice].map((c, i) => window.setTimeout(() => setRivalTouch(c?.id ?? null), pickAt * (0.3 + i * 0.35)));
    const id = window.setTimeout(() => {
      setRivalTouch(null);
      if (choice) dispatch({ type: 'PICK_CATEGORY', side: 'opponent', categoryId: choice.id, content: contentRef.current, now: Date.now() });
    }, pickAt);
    return () => { looks.forEach((t) => window.clearTimeout(t)); window.clearTimeout(id); setRivalTouch(null); };
  }, [opponentCategoryKey]);

  // Their bans: two categories, a few seconds apart.
  const opponentBans = state.stage === 'draft' && state.draft?.step === 'ban' ? draftBans(state.draft, 'opponent').length : DRAFT_BANS;
  useEffect(() => {
    if (opponentBans >= DRAFT_BANS) return;
    const id = window.setTimeout(() => {
      const draft = stateRef.current.draft;
      const choice = draft && pickOne(draft.pool.filter((category) => !draftBans(draft, 'opponent').includes(category)));
      if (choice) dispatch({ type: 'DRAFT_BAN', side: 'opponent', categoryId: choice, now: Date.now() });
    }, 2500 + Math.random() * 2500);
    return () => window.clearTimeout(id);
  }, [opponentBans]);

  // Seen enough: you may ask to move on; they do too, now and then by themselves and mostly once you have.
  const skipSeq = skippable(state) && !hasSkipped(state, 'opponent') ? state.seq : null;
  const youSkipped = hasSkipped(state, 'player');
  useEffect(() => {
    if (skipSeq === null || (!youSkipped && Math.random() < 0.7)) return;
    const id = window.setTimeout(() => dispatch({ type: 'SKIP', side: 'opponent', seq: skipSeq, content: contentRef.current, now: Date.now() }), youSkipped ? 250 + Math.random() * 600 : 900 + Math.random() * 900);
    return () => window.clearTimeout(id);
  }, [skipSeq, youSkipped]);
  const onSkip = useCallback(() => {
    const s = stateRef.current;
    if (skippable(s)) dispatch({ type: 'SKIP', side: 'player', seq: s.seq, content: contentRef.current, now: Date.now() });
  }, []);

  const startPenalties = useCallback(() => {
    stopBgm(300);
    setSearch(null);
    setScreen('match');
    dispatch({ type: 'LAB_SHOOTOUT', categoryPool: categoryPool ?? FALLBACK_CATEGORIES, opener: Math.random() < 0.5 ? 'player' : 'opponent', now: Date.now() });
  }, [categoryPool]);
  // ── Render ──

  const timeLeft = state.advanceAt === null ? null : Math.max(0, Math.ceil((state.advanceAt - now) / 1000));
  const noop = useCallback(() => {}, []);

  let body: ReactNode = null;
  if (screen === 'start') {
    body = (
      <ScreenFrame>
        <div className="flex min-h-[calc(100dvh-5rem)] flex-col items-center justify-center gap-6 font-poppins">
          <h1 className="text-3xl font-bold md:text-5xl">Kick Off</h1>
          <button
            type="button"
            onClick={findMatch}
            className="h-14 w-full max-w-sm rounded-xl bg-brand-yellow text-xl font-bold text-play-ink transition-colors hover:bg-brand-yellow-deep"
          >
            Find match
          </button>
        </div>
      </ScreenFrame>
    );
  } else if (screen === 'search' && search) {
    body = (
      <SearchStadium3D self={playerSeat} deck={[]} startedAt={search.startedAt} opponent={search.found ? opponentSeat : null} reveal={asPlayed && search.found} onCancel={toStart} />
    );
  } else if (state.stage === 'showdown' && versus) {
    body = versus(playerSeat.name, opponentSeat.name);
  } else if (state.stage === 'showdown') {
    body = (
      <ShowdownScreen
        // Both cards side by side on a phone too: stacked, your own card fell off the bottom.
        variant="horizontal"
        playerUsername={playerSeat.name}
        playerAvatar=""
        opponentUsername={opponentSeat.name}
        opponentAvatar=""
        matchType="ranked"
        onComplete={noop}
        renderCharacter={showdownFullBody}
        playerInfo={{
          username: playerSeat.name,
          avatar: '',
          avatarCustomization: playerSeat.avatarCustomization,
          rankPoints: playerSeat.rankPoints ?? undefined,
          tier: tierFromRp(playerSeat.rankPoints ?? 0),
          countryCode: PLAYER_COUNTRY,
        }}
        opponentInfo={{
          username: opponentSeat.name,
          avatar: '',
          avatarCustomization: opponentSeat.avatarCustomization,
          rankPoints: opponentSeat.rankPoints ?? undefined,
          tier: tierFromRp(opponentSeat.rankPoints ?? 0),
          countryCode: 'us',
          recentForm: ['W', 'L', 'W'],
          isAi: true,
        }}
      />
    );
  } else if (state.stage === 'draft' && state.draft) {
    body = (
      <ScreenFrame wide="full">
        <ZoneMatchDraft
          draft={state.draft}
          deadline={state.advanceAt}
          now={now}
          categories={state.categoryPool}
          seats={{ player: playerSeat, opponent: opponentSeat }}
          onBan={(categoryId) => dispatch({ type: 'DRAFT_BAN', side: 'player', categoryId, now: Date.now() })}
          skip={skippable(state) ? { you: youSkipped, them: hasSkipped(state, 'opponent'), onSkip } : null}
        />
      </ScreenFrame>
    );
  } else if (state.stage === 'categories') {
    body = (
      <ScreenFrame wide>
        <CategoriesReveal
          categories={state.categories}
          seats={{ player: playerSeat, opponent: opponentSeat }}
          timeLeft={timeLeft}
        />
      </ScreenFrame>
    );
  } else if (state.stage === 'lineup') {
    // The coin toss (with its own countdown to kick-off at the end).
    body = (
      <ScreenFrame wide>
        <CoinToss kickoff={state.kickoff} seats={{ player: playerSeat, opponent: opponentSeat }} timeLeft={timeLeft} />
      </ScreenFrame>
    );
  } else if (state.stage === 'shootout') {
    body = (
      <ZoneMatchShootout
        state={state}
        now={now}
        onSkip={onSkip}
        player={playerSeat}
        opponent={opponentSeat}
        onQuit={toStart}
        onAnswer={(index, questionId) => dispatch({ type: 'ANSWER', side: 'player', index, questionId, now: Date.now() })}
      />
    );
  } else if (state.stage === 'play') {
    body = (
      <ZoneMatchStage
        state={state}
        now={now}
        opponentTyping={rivalTyping !== null && rivalTyping === state.numeric?.key}
        opponentTouch={rivalTouch}
        onSkip={onSkip}
        player={playerSeat}
        opponent={opponentSeat}
        muted={muted}
        onToggleMute={onToggleMute}
        onQuit={toStart}
        onAnswer={(index, questionId) => dispatch({ type: 'ANSWER', side: 'player', index, questionId, now: Date.now() })}
        onGuess={(value) => dispatch({ type: 'GUESS', side: 'player', value, now: Date.now() })}
        onChooseCard={(card) => dispatch({ type: 'CHOOSE_CARD', side: 'player', card, now: Date.now() })}
        onLiveCard={(card) => dispatch({ type: 'PLAY_LIVE', side: 'player', card, content: contentRef.current, now: Date.now() })}
        onReaction={(card) => dispatch({ type: 'PLAY_REACTION', side: 'player', card, now: Date.now() })}
        onHomeCategory={(categoryId) => dispatch({ type: 'CHOOSE_HOME_CATEGORY', categoryId })}
        onPickCategory={(categoryId) => dispatch({ type: 'PICK_CATEGORY', side: 'player', categoryId, content: contentRef.current, now: Date.now() })}
      />
    );
  } else if (state.stage === 'fulltime') {
    const { player: mine, opponent: theirs } = state.score;
    const winner = mine === theirs ? null : mine > theirs ? 'player' : 'opponent';
    body = (
      <GoalReplayGate moment={SEASON_3_ENABLED ? winningGoal(goals, state, winner) : null} player={playerSeat} opponent={opponentSeat}>
        <WinSceneGate winner={fullTimeWinner(state)} player={playerSeat} opponent={opponentSeat}>
          <FullTime state={state} player={playerSeat} opponent={opponentSeat} goals={goals} best={bestOf(tally)} onPlayAgain={findMatch} />
        </WinSceneGate>
      </GoalReplayGate>
    );
  }

  return (
    <div className="min-h-dvh bg-surface-page text-white" data-zm-stage={screen === 'match' ? state.stage : screen} data-zm-step={state.battleStep}>
      <ZoneLoadoutsContext.Provider value={devLoadouts}>
        <ZoneMatchSeedContext.Provider value={matchSeed}>{body}</ZoneMatchSeedContext.Provider>
      </ZoneLoadoutsContext.Provider>
      {!asPlayed && <DevPanel
        skill={skill}
        onSkill={setSkill}
        feed={screen === 'match' ? state.feed : []}
        onNewMatch={toStart}
        onSkip={screen === 'match' && state.advanceAt !== null ? () => dispatch({ type: 'ADVANCE', content: contentRef.current, now: Date.now() }) : null}
        timersOff={timersOff}
        onTimersOff={writeTimersOff}
        onPenalties={startPenalties}
      />}
    </div>
  );
}

/** Full-screen page frame on the live match background, for the card screens. */
/** The showdown cards show the whole player: legs, shorts, socks and boots. */
export const showdownFullBody: RenderCharacter = (customization, width) => <AvatarFullBody customization={customization} style={{ width }} />;

/** `wide`: a two-column screen; `'full'`: one that fills a desktop (the draft's pool of big cards). */
export function ScreenFrame({ children, wide = false }: { children: ReactNode; wide?: boolean | 'full' }) {
  return (
    <div className="min-h-dvh bg-surface-page-alt pb-12 text-white">
      <div className={cn('mx-auto w-full px-4 pt-6', wide === 'full' ? 'max-w-[1624px] md:px-8' : wide ? 'max-w-5xl' : 'max-w-2xl')}>{children}</div>
    </div>
  );
}

/** The ranked MCQs of one category, as the player question list returns them (one cache entry per category). */
function categoryQuestionsQuery(categoryId: string, locale: string) {
  return getQuestionsListQuery({ category_id: categoryId, status: 'published', type: 'mcq_single', page: 1, limit: MCQ_FETCH_LIMIT }, locale);
}

/** Kick Off has no picture questions. */
function isPlayableMcq(question: GameQuestion): boolean {
  return !question.image && question.options.length === 4 && question.correctIndex >= 0 && question.correctIndex < 4;
}

/** Who won a match that ran its course: on the score, or on penalties after a level one. */
export function fullTimeWinner({ score, shootout }: Pick<MatchState, 'score' | 'shootout'>): DuelSide | null {
  if (shootout?.winner) return shootout.winner;
  return score.player === score.opponent ? null : score.player > score.opponent ? 'player' : 'opponent';
}

/** The live results hero + match stats, as the training match uses them. */
export function FullTime({
  rankResult,
  shirt,
  offer,
  emotes,
  state,
  player,
  opponent,
  onPlayAgain,
  playAgainLabel = 'findNew',
  nextLabel,
  onExit,
  verdict,
  goals,
  best = null,
  rematchOf = null,
}: {
  state: MatchState;
  player: ZoneMatchSeat;
  opponent: ZoneMatchSeat;
  onPlayAgain: () => void;
  rankResult?: React.ReactNode;
  /** The shirt this player saves for, right under the two players: on screen without scrolling. */
  shirt?: React.ReactNode;
  /** What the Store has for this player, under the buttons. */
  offer?: React.ReactNode;
  /** Season 3: over each player's head, what he says. */
  emotes?: (side: 'me' | 'rival') => React.ReactNode;
  /** What "Play again" does: a new search, or back to the friends room for a rematch. */
  playAgainLabel?: 'findNew' | 'rematch';
  /** Other words on that button (a partner's page, where it leads back to the games). */
  nextLabel?: string;
  onExit?: () => void;
  /** The server's result, when it decided the match (a side that leaves loses whatever the score). */
  verdict?: { winner: DuelSide | null; reason: 'score' | 'left' | 'idle' };
  /** The goals seen here, for the key moment. */
  goals?: GoalMoment[];
  /** This player's best category in the match. */
  best?: BestCategory | null;
  /** A queue match whose rival may be asked for another one. */
  rematchOf?: string | null;
}) {
  const { c } = useZoneCopy();
  const { t } = useLocale();
  const { player: mine, opponent: theirs } = state.score;
  // A drawn match was settled on penalties.
  const pens = state.shootout?.winner ? shootoutGoals(state.shootout.kicks) : null;
  const playerWon = verdict ? verdict.winner === 'player' : pens ? state.shootout!.winner === 'player' : mine > theirs;
  const isDraw = verdict ? verdict.winner === null : !pens && mine === theirs;
  const left = verdict?.reason === 'left';
  const idle = verdict?.reason === 'idle';
  const results = (side: DuelSide) => state.answerLog[side];
  const correct = (side: DuelSide) => results(side).filter((r) => r === 'correct').length;
  const total = Math.max(1, results('player').length);
  const heading = playerWon ? c.fullTime.victory : isDraw ? c.fullTime.draw : c.fullTime.defeat;
  const endLabel =
    idle
      ? playerWon ? fill(c.fullTime.idleThem, { name: opponent.name }) : c.fullTime.idleYou
      : left
        ? playerWon ? fill(c.fullTime.leftThem, { name: opponent.name }) : c.fullTime.leftYou
        : pens
          ? `${fill(playerWon ? c.fullTime.wonPens : c.fullTime.lostPens, { a: pens.player, b: pens.opponent })}${state.shootout?.decidedBy ? ` · ${state.shootout.decidedBy === 'coin' ? c.fullTime.byCoin : c.fullTime.byFaster}` : ''}`
          : c.common.fullTime;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overflow-x-hidden bg-surface-page-alt p-3 md:p-6">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-surface-page-alt" />
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative z-10 my-auto w-full max-w-[1280px] space-y-4 font-poppins md:space-y-6">
        {SEASON_3_ENABLED ? (
          <FullTimeCards
            player={player}
            opponent={opponent}
            winner={isDraw ? null : playerWon ? 'player' : 'opponent'}
            heading={heading}
            label={endLabel}
            playerScore={mine}
            opponentScore={theirs}
            pens={left || idle ? null : pens}
            countsForm={playAgainLabel !== 'rematch'}
            friendId={opponent.friendId}
            emotes={emotes}
          />
        ) : (
          <ResultsHero
            playerWon={playerWon}
            isDraw={isDraw}
            isCancelledNoContest={false}
            resultHeading={heading}
            playerUsername={player.name}
            playerAvatar=""
            playerAvatarCustomization={player.avatarCustomization}
            opponentUsername={opponent.name}
            opponentAvatar=""
            opponentAvatarCustomization={opponent.avatarCustomization}
            opponentId="zone-match-bot"
            playerScore={mine}
            opponentScore={theirs}
            totalGamesLabel={endLabel}
            preMatchRankedProfile={null}
            playerTier={tierFromRp(player.rankPoints ?? 0)}
            playerDisplayRp={player.rankPoints}
            opponentTier={tierFromRp(opponent.rankPoints ?? 0)}
            opponentDisplayRp={opponent.rankPoints}
          />
        )}
        {/* Phones hide the names in the hero: the rank badge alone does not say who is who. */}
        {!SEASON_3_ENABLED && (
          <div className="mx-auto -mt-2 flex w-full max-w-[498px] items-start justify-between gap-3 px-1 text-sm font-semibold sm:hidden" data-zm-ft-names>
            <span className="min-w-0 truncate text-left">{c.common.you} · {player.name}</span>
            <span className="min-w-0 truncate text-right text-white/70">{opponent.name}</span>
          </div>
        )}
        {shirt}
        {rankResult}
        <FullTimeHighlights moment={left || idle ? null : keyMomentOf(goals ?? [], state, playerWon ? 'player' : isDraw ? null : 'opponent')} best={best} opponentName={opponent.name} />
        <div className="mx-auto flex w-full max-w-[498px] flex-col items-center gap-1 text-center" data-zm-ft-summary>
          <div className="text-sm font-semibold text-white/70">
            {c.fullTime.answersRight} <span className="text-white">{c.common.you} {correct('player')}</span>
            <span> · </span>
            <span className="text-white">{opponent.name} {correct('opponent')}</span>
            <span className="text-white/70"> ({fill(c.fullTime.ofQuestions, { n: results('player').length })})</span>
          </div>
          {/* Season 3 awards no rank points from Kick Off yet: no line either way rather than a stale one. */}
          {!SEASON_3_ENABLED && <div className="text-xs text-white/70">{c.fullTime.betaNoRp}</div>}
        </div>
        <div className="mx-auto flex w-full max-w-[498px] flex-col items-stretch gap-3 md:gap-4">
          <MatchStatsDropdown
            accuracy={Math.round((correct('player') / total) * 100)}
            playerCorrect={correct('player')}
            opponentCorrect={correct('opponent')}
            totalQuestions={results('player').length}
            playerScore={mine}
            opponentScore={theirs}
            playerQuestionResults={results('player')}
            opponentQuestionResults={results('opponent')}
            t={t}
          />
        </div>
        <FullTimeActions rematchOf={rematchOf} opponentName={opponent.name} label={nextLabel ?? (playAgainLabel === 'rematch' ? c.fullTime.rematch : c.fullTime.findNew)} onPlayAgain={onPlayAgain} />
        <div className="mx-auto flex w-full max-w-[498px] flex-col items-stretch gap-3 md:gap-4">
          {/* Under the button: the next match always comes before a purchase. */}
          {offer}
          {onExit && (
            <button onClick={onExit} className="mx-auto h-11 px-6 text-sm font-semibold text-white/70 transition-colors hover:text-white">
              {c.fullTime.exit}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

const TIMERS_OFF_KEY = 'zm-dev-timers-off';

let timersOffFallback = false;
const timersOffListeners = new Set<() => void>();

function readTimersOff(): boolean {
  try {
    return window.localStorage.getItem(TIMERS_OFF_KEY) === '1';
  } catch {
    return timersOffFallback;
  }
}

function writeTimersOff(off: boolean) {
  timersOffFallback = off;
  try {
    window.localStorage.setItem(TIMERS_OFF_KEY, off ? '1' : '0');
  } catch {
    // Storage unavailable: the in-memory value lasts for this visit.
  }
  timersOffListeners.forEach((listener) => listener());
}

function subscribeTimersOff(listener: () => void) {
  timersOffListeners.add(listener);
  return () => {
    timersOffListeners.delete(listener);
  };
}

/** Dev controls, folded into one button so they never cover the game. */
function DevPanel({
  skill,
  onSkill,
  feed,
  onNewMatch,
  onSkip,
  onPenalties,
  timersOff,
  onTimersOff,
}: {
  skill: Skill;
  onSkill: (skill: Skill) => void;
  feed: string[];
  onNewMatch: () => void;
  /** Ends the current timed step now (playtesting); null when nothing is on a timer. */
  onSkip: (() => void) | null;
  /** Straight to a penalty shootout at a level score. */
  onPenalties: () => void;
  timersOff: boolean;
  onTimersOff: (off: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    // Parked over the pitch's left edge: clear of the HUD, the answer grid and the docked hand.
    <div className="fixed left-1 top-[200px] z-[95] flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Dev controls"
        className="inline-flex size-7 items-center justify-center rounded-full bg-black/60 text-white/70 backdrop-blur hover:text-white"
      >
        <Settings2 className={cn('size-3.5 transition', open && 'rotate-90')} />
      </button>
      {/* Timers off: a small Next beside the gear, so it never covers the screen being reviewed. */}
      {timersOff && (
        <button
          type="button"
          onClick={onSkip ?? undefined}
          disabled={!onSkip}
          aria-label="Next step (timers off)"
          title="Timers off — next step"
          className="inline-flex size-7 items-center justify-center rounded-full bg-brand-yellow text-surface-page shadow-lg ring-2 ring-black/40 disabled:opacity-40"
        >
          <FastForward className="size-3.5" />
        </button>
      )}
      {open && (
        <div className="w-72 rounded-2xl bg-black/85 p-3 text-white shadow-2xl backdrop-blur">
          <div className="mb-1 text-xs font-black text-white/70">Opponent</div>
          <div className="mb-3 flex gap-1.5">
            {(Object.keys(SKILLS) as Skill[]).map((value) => (
              <DevChip key={value} active={skill === value} onClick={() => onSkill(value)}>
                {SKILLS[value].label}
              </DevChip>
            ))}
          </div>
          <div className="mb-1 text-xs font-black text-white/70">Timers</div>
          <div className="mb-3 flex gap-1.5">
            <DevChip active={!timersOff} onClick={() => onTimersOff(false)}>On</DevChip>
            <DevChip active={timersOff} onClick={() => onTimersOff(true)}>Off — I press Next</DevChip>
          </div>
          {feed.length > 0 && (
            <>
              <div className="mb-1 text-xs font-black text-white/70">Match log</div>
              <ul className="mb-3 max-h-56 space-y-0.5 overflow-y-auto text-xs text-white/70">
                {feed.map((line, i) => (
                  <li key={`${i}-${line}`} className={i === 0 ? 'text-white' : undefined}>
                    {line}
                  </li>
                ))}
              </ul>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onPenalties();
            }}
            className="mb-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-line/50 px-3 py-2 text-xs font-black text-white hover:bg-line/80"
            data-zm-penalties
          >
            <Goal className="size-3.5" /> Penalties
          </button>
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="mb-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-line/50 px-3 py-2 text-xs font-black text-white hover:bg-line/80"
            >
              <FastForward className="size-3.5" /> Skip step
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onNewMatch();
            }}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-yellow px-3 py-2 text-xs font-black text-play-ink hover:bg-brand-yellow-deep"
          >
            <RefreshCw className="size-3.5" /> New match
          </button>
        </div>
      )}
    </div>
  );
}

function DevChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full px-3 py-1.5 text-xs font-black transition-colors',
        active ? 'bg-white text-black' : 'bg-line/50 text-white/70 hover:bg-line/80',
      )}
    >
      {children}
    </button>
  );
}
