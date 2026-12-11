/**
 * Quiz Match storyboard fixtures: INVENTED questions on the playground's invented universe (the repository is public —
 * no real question, answer or category content here), the two seats, and a builder that plays the real engine
 * (zoneMatch.machine reducer) step by step with fixed clocks and seeded chance, so every frame is a state the live
 * match can really reach.
 */

import type { GameQuestion } from '@/lib/domain';
import type { AvatarCustomization } from '@/types/game';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import { CLUB, PLAYERS } from '@/features/playground/fixtures/universe';
import { HELPLINES, type CardId } from '../zoneMatch.cards';
import {
  CATEGORY_REVEAL_MS,
  DRAFT_BAN_REVEAL_MS,
  DRAFT_DONE_MS,
  DRAFT_LEAD_MS,
  DRAFT_ORDER,
  DRAFT_TURN_MS,
  IDLE,
  draftAvailable,
  draftTurnSide,
  LINEUP_MS,
  MCQ_REVEAL_MS,
  SHOWDOWN_MS,
  reducer,
  unusedCategories,
  type Action,
  type Category,
  type Content,
  type DraftStat,
  type MatchState,
  type NumericItem,
} from '../zoneMatch.machine';
import { withRandom } from '../zoneMatch.random';

/** A category as the pool list serves it (GET /api/v1/guest/zone-match/categories): names per language, art. */
export interface ZoneCategoryEntry {
  id: string;
  name: Record<string, string>;
  imageUrl: string | null;
  icon: string | null;
}

export const categoryName = (c: ZoneCategoryEntry, locale: string) => c.name[locale] ?? c.name.en ?? Object.values(c.name)[0] ?? c.id;

export interface StorySeat {
  name: string;
  avatarCustomization: AvatarCustomization;
  rankPoints: number | null;
}

export const SEATS: Record<DuelSide, StorySeat> = {
  player: { name: 'Tano Nube', avatarCustomization: { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' }, rankPoints: 1240 },
  opponent: { name: 'Rival Inventado', avatarCustomization: { skin: 'skin_male_dark', jersey: 'jersey_red', hair: 'hair_boy_basic' }, rankPoints: 1180 },
};

const CATEGORY_NAMES: [string, string][] = [
  ['Liga Aurora', '🌅'], ['Copa Inventada', '🏆'], ['Brisa Legends', '👑'], ['Nube Transfers', '💸'], ['Faro Derbies', '⚔️'],
  ['Keepers of Ficticia', '🧤'], ['Final Falsa', '🎯'], ['Ejemplo Strikers', '⚽'], ['Villa Imaginaria', '🏟️'], ['Northern League', '🧭'],
  ['Brisa Captains', '©️'], ['Aurora Kits', '👕'], ['Nube Academy', '🎓'], ['Faro Records', '📊'],
];

export const CATEGORIES: Category[] = CATEGORY_NAMES.map(([name, icon], i) => ({ id: `story-cat-${i}`, name, icon, imageUrl: null }));

/** The same invented categories as the category picker's list entries (icon, no image). */
export const CATEGORY_ENTRIES: ZoneCategoryEntry[] = CATEGORIES.map((c) => ({ id: c.id, name: { en: c.name }, icon: c.icon, imageUrl: null }));


const CLUBS = [CLUB.aurora, CLUB.brisa, CLUB.nube, 'Racing Faro'];

/** Three invented multiple-choice questions per category; the right option moves around. */
function questionsFor(category: Category, c: number): GameQuestion[] {
  const p = (k: number) => PLAYERS[(c * 3 + k) % PLAYERS.length];
  return [
    { id: `${category.id}-q0`, prompt: `Which club did ${p(0)} join in the summer of 2031?`, options: CLUBS, correctIndex: c % 4 },
    { id: `${category.id}-q1`, prompt: `Who captained ${CLUBS[c % 4]} in the ${category.name} final?`, options: [p(1), p(2), p(3), p(4)], correctIndex: (c + 1) % 4 },
    { id: `${category.id}-q2`, prompt: `How many ${category.name} titles has ${CLUBS[(c + 1) % 4]} won?`, options: ['2', '4', '7', '9'], correctIndex: (c + 2) % 4 },
  ];
}

const NUMERICS: NumericItem[] = [
  { id: 'story-n1', prompt: { en: `How many goals did ${PLAYERS[1]} score for ${CLUB.brisa}?`, es: `¿Cuántos goles marcó ${PLAYERS[1]} con el ${CLUB.brisa}?` }, unit: { en: 'goals', es: 'goles' }, value: 87, step: 1, precision: 0 },
  { id: 'story-n2', prompt: { en: `How big was the crowd at the ${CLUB.aurora} – ${CLUB.nube} final?`, es: `¿Cuánto público hubo en la final ${CLUB.aurora} – ${CLUB.nube}?` }, unit: { en: 'fans', es: 'espectadores' }, value: 61500, step: 500, precision: 0 },
  { id: 'story-n3', prompt: { en: `How old was ${PLAYERS[5]} on his debut?`, es: `¿A qué edad debutó ${PLAYERS[5]}?` }, unit: { en: 'years', es: 'años' }, value: 17, step: 1, precision: 0 },
];

export const CONTENT: Content = {
  mcqByCategory: Object.fromEntries(CATEGORIES.map((category, c) => [category.id, questionsFor(category, c)])),
  fallbackMcqs: questionsFor({ id: 'story-fallback', name: 'Ficticia Cup', icon: null, imageUrl: null }, 7),
  numerics: NUMERICS,
};

/** The room's deck: every seat holds the same three paid helplines (the engine's HELPLINES). */
export const ROOM_DECK: CardId[] = [...HELPLINES];

export interface Frame {
  /** ms after the scene starts. */
  at: number;
  state: MatchState;
}

/**
 * Plays the engine with a fixed clock. Everything before `start()` is setup (not shown); every `snap()` after it is a
 * frame `at` ms into the scene. Chance is seeded per action, so a scene builds the same states every time.
 */
export class MatchBuilder {
  state: MatchState = IDLE;
  t = 0;
  origin = 0;
  readonly frames: Frame[] = [];
  private n = 0;
  private content: Content = CONTENT;

  /** `pool`: the categories the match is played from (the storyboard passes the local pool's when it can read it). */
  constructor(readonly base: number, private readonly seed = 7, readonly pool: Category[] = CATEGORIES) {}

  private run(make: (now: number) => Action): this {
    const now = this.base + this.t;
    const n = this.n++;
    this.state = withRandom(this.seed * 997 + n, () => reducer(this.state, make(now)));
    return this;
  }

  get now() {
    return this.base + this.t;
  }

  wait(ms: number): this {
    this.t += ms;
    return this;
  }

  patch(p: Partial<MatchState> | ((s: MatchState) => Partial<MatchState>)): this {
    this.state = { ...this.state, ...(typeof p === 'function' ? p(this.state) : p) };
    return this;
  }

  start(): this {
    this.origin = this.t;
    return this.snap();
  }

  snap(): this {
    this.frames.push({ at: this.t - this.origin, state: this.state });
    return this;
  }

  restart(kickoff: DuelSide): this {
    this.run((now) => ({ type: 'RESTART', categoryPool: this.pool, decks: { player: ROOM_DECK, opponent: ROOM_DECK }, windowMode: 'question', now }));
    return this.patch({ kickoff });
  }

  advance(): this {
    return this.run((now) => ({ type: 'ADVANCE', content: this.content, now }));
  }

  /**
   * A drafting match (engine v4) up to the ban: the pool's first 14 categories with invented records (a few too thin
   * to show), `first` taking the first pick.
   */
  draftIntro(kickoff: DuelSide, first: DuelSide = 'player'): this {
    const pool = this.pool.slice(0, 14).map((c) => c.id);
    this.run((now) => ({
      type: 'RESTART', categoryPool: this.pool, decks: { player: ROOM_DECK, opponent: ROOM_DECK }, windowMode: 'question', now,
      draft: { pool, stats: { player: storyStats(pool, 1), opponent: storyStats(pool, 2) } },
    }));
    this.patch((s) => ({ kickoff, draft: s.draft ? { ...s.draft, firstPick: first } : s.draft }));
    return this.wait(SHOWDOWN_MS).advance();
  }

  /** `side` bans the pool's category at `index`. */
  ban(side: DuelSide, index: number): this {
    const id = this.state.draft!.pool[index];
    return this.run((now) => ({ type: 'DRAFT_BAN', side, categoryId: id, now }));
  }

  /** Both bans in, then the reveal runs out: the first pick's clock starts. */
  bans(mine = 0, theirs = 1): this {
    return this.wait(1500).ban('player', mine).wait(1200).ban('opponent', theirs).wait(DRAFT_BAN_REVEAL_MS).advance();
  }

  /** Whoever's turn it is takes the open category at `index` (`ms` into their clock). */
  draftPick(index = 0, ms = 1800): this {
    const d = this.state.draft!;
    const side = draftTurnSide(d)!;
    const id = draftAvailable(d)[index] ?? draftAvailable(d)[0];
    return this.wait(DRAFT_LEAD_MS + ms).run((now) => ({ type: 'DRAFT_PICK', side, turn: d.turn, categoryId: id, now }));
  }

  /** Picks until `turns` are made (each a frame when `frames`). */
  draftPicks(turns: number, frames = false): this {
    while (this.state.draft!.turn < Math.min(turns, DRAFT_ORDER.length)) {
      this.draftPick(this.state.draft!.turn % 3);
      if (frames) this.snap();
    }
    return this;
  }

  /** The open clock runs out: the server picks (or bans) for the side. */
  timeout(): this {
    return this.wait(DRAFT_LEAD_MS + DRAFT_TURN_MS).advance();
  }

  /** The whole draft, then its last pick landing: the categories reveal. */
  drafted(): this {
    this.draftPicks(DRAFT_ORDER.length);
    return this.wait(DRAFT_DONE_MS).advance();
  }

  /** Showdown → categories → coin toss: stops at the step named (default: round 1's category pick). */
  intro(kickoff: DuelSide, until: 'showdown' | 'categories' | 'lineup' | 'play' = 'play'): this {
    this.restart(kickoff);
    if (until === 'showdown') return this;
    this.wait(SHOWDOWN_MS).advance();
    if (until === 'categories') return this;
    this.wait(CATEGORY_REVEAL_MS).advance();
    if (until === 'lineup') return this;
    return this.wait(LINEUP_MS).advance();
  }

  /** The attacker takes their first unused category (the round's first question opens). */
  pick(index = 0): this {
    const side = this.state.possession.attacker;
    const category = unusedCategories(this.state, side)[index] ?? unusedCategories(this.state, side)[0];
    return this.run((now) => ({ type: 'PICK_CATEGORY', side, categoryId: category.id, content: this.content, now }));
  }

  answer(side: DuelSide, right: boolean): this {
    const mcq = this.state.mcq;
    if (!mcq) return this;
    const correct = mcq.question.correctIndex;
    const index = right ? correct : [0, 1, 2, 3].find((i) => i !== correct && !mcq.hidden[side].includes(i) && i !== mcq.firstMiss[side])!;
    return this.run((now) => ({ type: 'ANSWER', side, index, now }));
  }

  live(side: DuelSide, card: CardId): this {
    return this.run((now) => ({ type: 'PLAY_LIVE', side, card, content: this.content, now }));
  }

  guess(side: DuelSide, value: number): this {
    return this.run((now) => ({ type: 'GUESS', side, value, now }));
  }

  /** One whole duel without frames: both answer, the reveal, the result. */
  duel(you: boolean, them: boolean): this {
    return this.wait(2500).answer('player', you).wait(800).answer('opponent', them).wait(600).advance().wait(MCQ_REVEAL_MS).advance();
  }

  shootout(opener: DuelSide): this {
    return this.run((now) => ({ type: 'LAB_SHOOTOUT', categoryPool: this.pool, opener, now }));
  }
}

/** Invented records per pool category: [answered, correct], every fifth one too thin to show. */
function storyStats(pool: string[], salt: number): Record<string, DraftStat> {
  return Object.fromEntries(pool.map((id, i) => {
    const answered = (i + salt) % 5 === 0 ? 3 : 6 + ((i * 7 + salt * 5) % 30);
    const share = 0.35 + (((i * 13 + salt * 17) % 50) / 100);
    return [id, [answered, Math.round(answered * share)] as DraftStat];
  }));
}

/** Builds a scene twice: once to find where it starts, then on a clock where that start is `mountedAt`. */
export function buildScene(build: (b: MatchBuilder) => MatchBuilder, mountedAt: number, seed?: number, pool?: Category[]): { frames: Frame[]; base: number } {
  const probe = build(new MatchBuilder(0, seed, pool));
  const base = mountedAt - probe.origin;
  const real = build(new MatchBuilder(base, seed, pool));
  return { frames: real.frames.length > 0 ? real.frames : [{ at: 0, state: real.state }], base: base + real.origin };
}
