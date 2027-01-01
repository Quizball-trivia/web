import { SAMPLE_NUMERIC_QUESTIONS } from '@/features/numeric-question/sampleNumericQuestions';
import { describe, expect, it } from 'vitest';
import type { GameQuestion } from '@/lib/domain';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import { LOADOUT_BUDGET, deckCost, randomDeck, type CardId } from '../zoneMatch.cards';
import { MATCH_ROUNDS, otherZoneSide, type BattleOutcome } from '../zoneMatch.rules';
import {
  MCQ_MS,
  CATEGORY_PICK_MS,
  CATEGORY_SHOWN_MS,
  IDLE,
  activeCards,
  cardBlocker,
  duelStakes,
  GLOVES_SAVE_NOTE,
  hasSkipped,
  MCQ_REVEAL_MS,
  NUMERIC_MS,
  NUMERIC_READ_MS,
  NUMERIC_REVEAL_MS,
  skippable,
  opponentPublicView,
  reactionBlocker,
  reducer,
  unusedCategories,
  type Action,
  type CardWindowMode,
  type Category,
  type Content,
  type MatchState,
} from '../zoneMatch.machine';
import { seatView } from '../zoneMatch.view';

const categories: Category[] = Array.from({ length: 24 }, (_, i) => ({ id: `c${i}`, name: `Category ${i}`, imageUrl: null, icon: null }));
const questions: GameQuestion[] = Array.from({ length: 60 }, (_, i) => ({
  id: `q${i}`,
  prompt: `Question ${i}`,
  options: ['A', 'B', 'C', 'D'],
  correctIndex: i % 4,
}));
const content: Content = { mcqByCategory: {}, fallbackMcqs: questions, numerics: SAMPLE_NUMERIC_QUESTIONS };
const sides: DuelSide[] = ['player', 'opponent'];
const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/** Plays one side's legal move for the current state, or returns null when it has nothing to do. */
function move(s: MatchState, side: DuelSide, now: number): Action | null {
  if (s.stage === 'play' && s.battleStep === 'category' && s.possession.attacker === side && Math.random() < 0.7) {
    const open = unusedCategories(s, side);
    if (open.length > 0) return { type: 'PICK_CATEGORY', side, categoryId: pick(open).id, content, now };
  }
  if (s.numeric && !s.numeric.result && s.numeric.guesses[side].value === null && Math.random() < 0.9) {
    return { type: 'GUESS', side, value: Math.round(s.numeric.question.value * (0.5 + Math.random())), now };
  }
  // Penalties: just the question, no cards.
  if (s.stage === 'shootout' && s.battleStep === 'mcq' && s.mcq && s.mcq.answers[side] === null) {
    return { type: 'ANSWER', side, index: pick([0, 1, 2, 3]), now: now + Math.floor(Math.random() * 8000) };
  }
  if (s.stage !== 'play') return null;
  if (s.battleStep === 'cards' && s.choice[side] === undefined) {
    const usable = s.deck[side].filter((id) => cardBlocker(s, side, id, 'blind') === null);
    return { type: 'CHOOSE_CARD', side, card: usable.length && Math.random() < 0.6 ? pick(usable) : null, now };
  }
  if (s.battleStep === 'reveal' && Math.random() < 0.5) {
    const reaction = (['shin-pads', 'var-review'] as const).find((id) => reactionBlocker(s, side, id) === null);
    if (reaction) return { type: 'PLAY_REACTION', side, card: reaction, now };
  }
  if (s.battleStep === 'mcq' && s.mcq && s.mcq.answers[side] === null) {
    const live = s.deck[side].filter((id) => cardBlocker(s, side, id, 'live') === null);
    if (live.length && Math.random() < 0.3) return { type: 'PLAY_LIVE', side, card: pick(live), content, now };
    const options = [0, 1, 2, 3].filter((i) => !s.mcq!.hidden[side].includes(i) && s.mcq!.firstMiss[side] !== i);
    return { type: 'ANSWER', side, index: pick(options), now };
  }
  return null;
}

interface MatchTrace {
  /** The attacker of each round that was played. */
  attackers: Partial<Record<number, DuelSide>>;
  /** The category each round was played in. */
  roundCategories: Partial<Record<number, string>>;
}

function playMatch(windowMode: CardWindowMode, trace?: MatchTrace) {
  let now = 1_000;
  let s = reducer(IDLE, { type: 'RESTART', categoryPool: categories, decks: { player: randomDeck(), opponent: randomDeck() }, windowMode, now });
  // Noted after every action: a duel can settle inside one (a Goalkeeper Gloves save right after the category pick).
  const note = () => {
    if (!trace || s.stage !== 'play') return;
    if (s.battleStep !== 'outcome') trace.attackers[s.round] ??= s.possession.attacker;
    if (s.battleStep !== 'category' && s.roundCategory) trace.roundCategories[s.round] ??= s.roundCategory.id;
  };
  for (let step = 0; step < 4000 && s.stage !== 'fulltime'; step += 1) {
    note();
    for (const side of sides) {
      const action = move(s, side, now);
      if (action) s = reducer(s, action);
      note();
    }
    for (const side of sides) {
      expect(new Set(s.used[side]).size).toBe(s.used[side].length);
      expect(s.used[side].every((id) => s.deck[side].includes(id))).toBe(true);
      expect(s.played[side].length).toBeLessThanOrEqual(1);
      // The energy was spent on the loadout: in the match a playstyle only has to be in it and unused.
      expect(deckCost(s.deck[side])).toBeLessThanOrEqual(LOADOUT_BUDGET);
    }
    if (s.advanceAt !== null) {
      // The stakes row must predict exactly what settlement then does with the real answers.
      let predicted: BattleOutcome | null = null;
      if (s.stage === 'play' && s.battleStep === 'mcqReveal' && s.mcq) {
        const right = (side: DuelSide) => s.mcq!.answers[side] === s.mcq!.question.correctIndex;
        const stakes = duelStakes(s);
        if (right('player') && !right('opponent')) predicted = stakes.win;
        else if (!right('player') && right('opponent')) predicted = stakes.lose;
        else if (!right('player') && !right('opponent')) predicted = stakes.bothWrong;
      } else if (s.stage === 'play' && s.battleStep === 'numericReveal' && s.numeric?.result) {
        const stakes = duelStakes(s);
        predicted = s.numeric.result.winner === 'player' ? stakes.win : stakes.lose;
      }
      now = Math.max(now, s.advanceAt);
      s = reducer(s, { type: 'ADVANCE', content, now });
      note();
      // (Both wrong the first time: one more question, nothing is settled yet.)
      if (predicted && s.battleStep === 'outcome') expect(s.outcome).toEqual(predicted);
    }
  }
  return s;
}

describe('zone match machine', () => {
  it.each(['question'] as const)('plays whole matches to full time with cards played %s by round', (mode) => {
    for (let i = 0; i < 25; i += 1) {
      const end = playMatch(mode);
      expect(end.stage).toBe('fulltime');
      expect(end.round).toBe(MATCH_ROUNDS);
      expect(end.feed.filter((line) => line.includes('GOAL')).length).toBeLessThanOrEqual(end.score.player + end.score.opponent);
    }
  });
});

describe('one continuous match of ten rounds', () => {
  it('alternates possession every round and uses each category once', () => {
    for (let i = 0; i < 20; i += 1) {
      const trace: MatchTrace = { attackers: {}, roundCategories: {} };
      const end = playMatch('round', trace);
      const played = Object.keys(trace.attackers).map(Number);
      expect(played.length).toBeGreaterThan(0);
      // Possession alternates: the kick-off side attacks the even rounds, the other side the odd ones.
      for (const round of played) expect(trace.attackers[round]).toBe(round % 2 === 0 ? end.kickoff : otherZoneSide(end.kickoff));
      // Five attacks each, each in a different one of the attacker's own categories.
      for (const side of sides) {
        const mine = played.filter((round) => trace.attackers[round] === side).map((round) => trace.roundCategories[round]!);
        expect(mine).toHaveLength(MATCH_ROUNDS / 2);
        expect(new Set(mine).size).toBe(mine.length);
        expect(mine.every((id) => end.categories[side].some((c) => c.id === id))).toBe(true);
        expect(end.usedCategories[side]).toHaveLength(mine.length);
      }
      // Every round is played, steal-and-scores included.
      expect(played).toHaveLength(MATCH_ROUNDS);
    }
  });

  it('deals five categories each, all different, before kick-off', () => {
    let now = 0;
    let s = reducer(IDLE, { type: 'RESTART', categoryPool: categories, decks: { player: randomDeck(), opponent: randomDeck() }, windowMode: 'round', now });
    while (s.stage !== 'categories') s = reducer(s, { type: 'ADVANCE', content, now: (now += 20_000) });
    expect(s.categories.player).toHaveLength(5);
    expect(s.categories.opponent).toHaveLength(5);
    expect(new Set([...s.categories.player, ...s.categories.opponent].map((c) => c.id)).size).toBe(10);
    s = reducer(s, { type: 'ADVANCE', content, now: (now += 20_000) });
    expect(s.stage).toBe('lineup');
    s = reducer(s, { type: 'ADVANCE', content, now: (now += 20_000) });
    expect(s.battleStep).toBe('category');
    expect(s.possession).toEqual({ attacker: s.kickoff, zone: 'centre' });
    // Only the attacker picks, only from their own unused categories.
    const defender = otherZoneSide(s.kickoff);
    expect(reducer(s, { type: 'PICK_CATEGORY', side: defender, categoryId: s.categories[defender][0].id, content, now })).toBe(s);
    const chosen = s.categories[s.kickoff][2];
    const picked = reducer(s, { type: 'PICK_CATEGORY', side: s.kickoff, categoryId: chosen.id, content, now });
    expect(picked.roundCategory).toEqual(chosen);
    expect(picked.usedCategories[s.kickoff]).toEqual([chosen.id]);
    // The pick is shown to both sides first; the duel (its cards or its question) opens after that.
    expect(picked.battleStep).toBe('categoryShown');
    expect(picked.advanceAt).toBe(now + CATEGORY_SHOWN_MS);
    expect(picked.mcq).toBeNull();
    expect(picked.duelNo).toBe(s.duelNo);
    // No second pick while it is on show, from either side.
    const other = s.categories[s.kickoff][0];
    expect(reducer(picked, { type: 'PICK_CATEGORY', side: s.kickoff, categoryId: other.id, content, now: now + 100 })).toBe(picked);
    const opened = reducer(picked, { type: 'ADVANCE', content, now: now + CATEGORY_SHOWN_MS });
    expect(opened.roundCategory).toEqual(chosen);
    expect(opened.duelNo).toBe(s.duelNo + 1);
    expect(['cards', 'mcq']).toContain(opened.battleStep);
  });

  it("shows the clock's own pick the same way when the attacker lets the time run out", () => {
    let now = 1_000;
    let s = reducer(IDLE, { type: 'RESTART', categoryPool: categories, decks: { player: randomDeck(), opponent: randomDeck() }, windowMode: 'round', now });
    while (s.stage !== 'play') s = reducer(s, { type: 'ADVANCE', content, now: (now += 20_000) });
    expect(s.battleStep).toBe('category');
    const timedOut = reducer(s, { type: 'ADVANCE', content, now: (now += CATEGORY_PICK_MS) });
    expect(timedOut.battleStep).toBe('categoryShown');
    expect(s.categories[s.kickoff]).toContainEqual(timedOut.roundCategory);
    expect(timedOut.usedCategories[s.kickoff]).toEqual([timedOut.roundCategory!.id]);
    expect(timedOut.advanceAt).toBe(now + CATEGORY_SHOWN_MS);
  });
});

const mcqFor = (answers: Record<DuelSide, number | null>) => ({
  key: 1,
  question: questions[0],
  categoryName: 'Category 0',
  offCategory: false,
  answers,
  answeredAt: { player: null, opponent: null },
  firstMiss: { player: null, opponent: null },
  startedAt: 0,
  deadline: 10_000,
  hidden: { player: [], opponent: [] },
  hiddenAt: { player: null, opponent: null },
});

const inPlay = (patch: Partial<MatchState>): MatchState => ({
  ...IDLE,
  stage: 'play',
  categories: { player: categories.slice(0, 5), opponent: categories.slice(5, 10) },
  roundCategory: categories[0],
  usedCategories: { player: ['c0'], opponent: [] },
  deck: { player: ['shin-pads', 'home-advantage', 'tiki-taka', 'fog', 'dummy-run'], opponent: ['yellow-card', 'offside-trap', 'var-review', 'dummy-run', 'fifty-fifty'] },
  duelNo: 3,
  cardWindow: true,
  ...patch,
});

describe('reactions', () => {
  const revealing = (opponentCard: CardId, patch: Partial<MatchState> = {}) =>
    inPlay({
      battleStep: 'reveal',
      possession: { attacker: 'opponent', zone: 'centre' },
      choice: { player: null, opponent: opponentCard },
      played: { player: [], opponent: [opponentCard] },
      ...patch,
    });

  it('lets Shin Pads cancel a revealed sabotage card, rule-level ones included', () => {
    for (const card of ['yellow-card', 'offside-trap'] as const) {
      const after = reducer(revealing(card), { type: 'PLAY_REACTION', side: 'player', card: 'shin-pads', now: 0 });
      expect(after.cancelled.opponent).toBe(true);
      expect(activeCards(after).opponent).toEqual([]);
      expect(after.used.player).toContain('shin-pads');
    }
  });

  it('keeps Shin Pads off anything but sabotage', () => {
    const s = revealing('tiki-taka', { deck: { player: ['shin-pads', 'home-advantage', 'fog', 'dummy-run', 'fifty-fifty'], opponent: ['tiki-taka', 'yellow-card', 'var-review', 'dummy-run', 'fifty-fifty'] } });
    expect(reactionBlocker(s, 'player', 'shin-pads')).toBe('shin-pads-sabotage-only');
    expect(reducer(s, { type: 'PLAY_REACTION', side: 'player', card: 'shin-pads', now: 0 })).toBe(s);
  });

  it('lets a Dummy Run bait Shin Pads with its fake sabotage', () => {
    const s = revealing('dummy-run', { dummyShownAs: { player: null, opponent: 'yellow-card' } });
    const after = reducer(s, { type: 'PLAY_REACTION', side: 'player', card: 'shin-pads', now: 0 });
    expect(after.cancelled.opponent).toBe(true);
    expect(after.feed[0]).toMatch(/only a Dummy Run/);
  });
});

describe('card fixes', () => {
  it('drops the Home Advantage category when VAR cancels the card', () => {
    const s = inPlay({
      battleStep: 'reveal',
      choice: { player: 'home-advantage', opponent: null },
      played: { player: ['home-advantage'], opponent: [] },
      homeCategoryId: 'c3',
    });
    const after = reducer(s, { type: 'PLAY_REACTION', side: 'opponent', card: 'var-review', now: 0 });
    expect(after.cancelled.player).toBe(true);
    expect(after.homeCategoryId).toBeNull();
  });

  it("ends the owner's Tiki-Taka when they lose a duel while defending", () => {
    const s = inPlay({
      battleStep: 'mcqReveal',
      possession: { attacker: 'opponent', zone: 'centre' },
      tiki: { player: 2, opponent: 0 },
      mcq: mcqFor({ player: 1, opponent: 0 }),
    });
    const after = reducer(s, { type: 'ADVANCE', content, now: 0 });
    expect(after.tiki.player).toBe(0);
  });
});

const RESTART_BASE = { type: 'RESTART', categoryPool: categories, windowMode: 'round', now: 0 } as const;

describe('decks at the showdown', () => {
  it('deals the categories straight after the VS screen (helplines are the same for everyone: no deck reveal)', () => {
    const mine: CardId[] = ['fifty-fifty', 'fog', 'tiki-taka'];
    let s = reducer(IDLE, { type: 'RESTART', categoryPool: categories, decks: { player: mine, opponent: randomDeck() }, windowMode: 'round', now: 0 });
    expect(s.stage).toBe('showdown');
    expect(s.deck.player).toEqual(mine);
    expect(deckCost(s.deck.opponent)).toBeLessThanOrEqual(LOADOUT_BUDGET);
    s = reducer(s, { type: 'ADVANCE', content, now: s.advanceAt! });
    expect(s.stage).toBe('categories');
    expect(s.categories.player).toHaveLength(5);
  });


  it('never starts a match with an illegal deck', () => {
    const s = reducer(IDLE, {
      type: 'RESTART',
      categoryPool: categories,
      decks: { player: ['fog', 'muddy-pitch', 'yellow-card'], opponent: randomDeck() },
      windowMode: 'round',
      now: 0,
    });
    // The extra sabotage is dropped, not swapped for something else: a loadout may be smaller than 3.
    expect(s.deck.player).toEqual(['fog']);
    const overBudget = reducer(IDLE, { ...RESTART_BASE, decks: { player: ['goalkeeper-gloves', 'tiki-taka', 'fifty-fifty'], opponent: randomDeck() } });
    expect(overBudget.deck.player).toEqual(['goalkeeper-gloves', 'fifty-fifty']);
    // No picks at all: a random loadout.
    const empty = reducer(IDLE, { ...RESTART_BASE, decks: { player: [], opponent: randomDeck() } });
    expect(empty.deck.player.length).toBeGreaterThan(0);
    expect(deckCost(empty.deck.player)).toBeLessThanOrEqual(LOADOUT_BUDGET);
  });
});

describe("the opponent's Dummy Run bluff", () => {
  it('shows a sabotage card from their own deck as spent until the VAR window closes', () => {
    const s = inPlay({
      battleStep: 'cards',
      deck: { player: ['shin-pads', 'home-advantage', 'tiki-taka', 'fifty-fifty', 'var-review'], opponent: ['dummy-run', 'muddy-pitch', 'shin-pads', 'tiki-taka', 'var-review'] },
      choice: { player: null, opponent: 'dummy-run' },
    });
    const revealed = reducer(s, { type: 'ADVANCE', content, now: 0 });
    expect(revealed.dummyShownAs.opponent).toBe('muddy-pitch');
    expect(opponentPublicView(revealed)).toEqual({ used: ['muddy-pitch'] });
    const played = reducer(revealed, { type: 'ADVANCE', content, now: 1 });
    expect(opponentPublicView(played)).toEqual({ used: ['dummy-run'] });
  });
});

describe('duel stakes', () => {
  it('spells out the win, the loss and the both-wrong outcome for a shot', () => {
    const s = inPlay({ battleStep: 'mcq', possession: { attacker: 'player', zone: 'opponent' } });
    const stakes = duelStakes(s);
    expect(stakes.win).toMatchObject({ kind: 'goal', scorer: 'player' });
    expect(stakes.lose).toMatchObject({ kind: 'turnover', next: { attacker: 'opponent', zone: 'centre' } });
    expect(stakes.bothWrong).toMatchObject({ kind: 'bothWrong', next: { attacker: 'opponent', zone: 'own' } });
    expect(stakes.glovesWillSave).toBe(false);
  });
});

describe('card edge cases', () => {
  it('cancels two Home Advantages instead of overwriting the player\'s category', () => {
    const s = inPlay({
      battleStep: 'reveal',
      deck: { player: ['home-advantage'], opponent: ['home-advantage'] },
      choice: { player: 'home-advantage', opponent: 'home-advantage' },
      played: { player: ['home-advantage'], opponent: ['home-advantage'] },
      homeCategoryId: 'c3',
    });
    const next = reducer(s, { type: 'ADVANCE', content, now: 0 });
    expect(next.homeCategoryId).toBeNull();
    expect(next.feed.join('\n')).toMatch(/cancel out/);
  });

  it('blocks Home Advantage once every category has been used', () => {
    const spent = inPlay({ usedCategories: { player: ['c0', 'c1', 'c2', 'c3', 'c4'], opponent: [] } });
    expect(cardBlocker(spent, 'player', 'home-advantage', 'blind')).toBe('no-categories');
    expect(cardBlocker({ ...spent, usedCategories: { player: ['c0'], opponent: [] } }, 'player', 'home-advantage', 'blind')).toBeNull();
  });

  it('keeps turns alternating after a steal-and-score, the final round included', () => {
    const stolen: BattleOutcome = { kind: 'goal', scorer: 'player', stolen: true, next: { attacker: 'player', zone: 'centre' }, roundOver: true };
    const after = (round: number, score = { player: 1, opponent: 0 }) =>
      reducer(inPlay({ battleStep: 'outcome', round, score, outcome: stolen, outcomeFrom: { attacker: 'opponent', zone: 'own' }, possession: stolen.next }), { type: 'ADVANCE', content, now: 0 });
    // Round 9 of 10: the scorer attacks the last round from the centre; nothing is skipped.
    expect(after(MATCH_ROUNDS - 2)).toMatchObject({ round: MATCH_ROUNDS - 1, possession: { attacker: 'player', zone: 'centre' } });
    // Round 10: the match ends there, no extra possession for anyone.
    expect(after(MATCH_ROUNDS - 1)).toMatchObject({ stage: 'fulltime', round: MATCH_ROUNDS });
    // Level at the end: penalties instead.
    expect(after(MATCH_ROUNDS - 1, { player: 1, opponent: 1 })).toMatchObject({ stage: 'shootout', shootout: { step: 'intro', kicks: [] } });
  });
});

describe('cards firing', () => {
  const fired = (s: MatchState) => s.cardEvents.filter((event) => event.duelNo === s.duelNo).map((event) => `${event.side}:${event.card}:${event.phase}`);

  it('names the Counter-Attack that carries a Gloves save forward', () => {
    const saved = reducer(
      inPlay({
        battleStep: 'reveal',
        possession: { attacker: 'opponent', zone: 'opponent' },
        gloves: { player: true, opponent: false },
        choice: { player: 'counter-attack', opponent: null },
        played: { player: ['counter-attack'], opponent: [] },
      }),
      { type: 'ADVANCE', content, now: 0 },
    );
    expect(saved.outcomeNote).toBe(GLOVES_SAVE_NOTE);
    expect(saved.outcome).toMatchObject({ kind: 'turnover', next: { attacker: 'player', zone: 'centre' } });
    expect(fired(saved)).toEqual(['player:goalkeeper-gloves:result', 'player:counter-attack:result']);
  });

  it('fires reactions and live cards when they are played', () => {
    const s = inPlay({
      battleStep: 'reveal',
      possession: { attacker: 'opponent', zone: 'centre' },
      choice: { player: null, opponent: 'yellow-card' },
      played: { player: [], opponent: ['yellow-card'] },
    });
    const blocked = reducer(s, { type: 'PLAY_REACTION', side: 'player', card: 'shin-pads', now: 0 });
    expect(blocked.cardEvents.at(-1)).toMatchObject({
      side: 'player',
      card: 'shin-pads',
      effect: 'shin-pads-blocked',
      against: { side: 'opponent', card: 'yellow-card' },
    });

    const live = inPlay({ battleStep: 'mcq', mcq: mcqFor({ player: null, opponent: null }) });
    const cut = reducer(live, { type: 'PLAY_LIVE', side: 'opponent', card: 'fifty-fifty', content, now: 1234 });
    expect(cut.cardEvents.at(-1)).toMatchObject({ side: 'opponent', card: 'fifty-fifty', phase: 'question' });
    expect(cut.mcq?.hidden.opponent).toHaveLength(2);
    expect(cut.mcq?.hiddenAt.opponent).toBe(1234);
  });
});

describe('Substitution', () => {
  it('drops a tap on the question it replaced', () => {
    const s = inPlay({ battleStep: 'mcq', mcq: mcqFor({ player: null, opponent: null }) });
    expect(reducer(s, { type: 'ANSWER', side: 'player', index: 0, questionId: 'an-old-question', now: 0 })).toBe(s);
    expect(reducer(s, { type: 'ANSWER', side: 'player', index: 0, questionId: questions[0].id, now: 0 }).mcq?.answers.player).toBe(0);
  });

  it('played while the question is still being read, leaves the full answering time', () => {
    const mcq = { ...mcqFor({ player: null, opponent: null }), startedAt: 2_000, deadline: 2_000 + MCQ_MS };
    const s = inPlay({ battleStep: 'mcq', mcq, hand: { player: ['substitution'], opponent: [] }, deck: { player: ['substitution'], opponent: [] } } as never);
    const swapped = reducer(s, { type: 'PLAY_LIVE', side: 'player', card: 'substitution', content, now: 500 });
    expect(swapped).not.toBe(s);
    expect(swapped.mcq).not.toHaveProperty('extra');
    // Swapped in for the extra question, it is the one extra question of the duel still.
    const extra = reducer({ ...s, mcq: { ...s.mcq!, extra: true } }, { type: 'PLAY_LIVE', side: 'player', card: 'substitution', content, now: 500 });
    expect(extra.mcq?.extra).toBe(true);
    expect(swapped.mcq!.deadline - swapped.mcq!.startedAt).toBe(MCQ_MS);
  });
});

describe('penalty shootout', () => {
  it('ends early once one side cannot catch up (3–0 after three kicks each)', () => {
    let s = reducer(IDLE, { type: 'LAB_SHOOTOUT', categoryPool: categories, opener: 'player', now: 0 });
    expect(s.stage).toBe('shootout');
    let now = 0;
    for (let guard = 0; guard < 200 && s.stage === 'shootout'; guard += 1) {
      now = (s.advanceAt ?? now) + 1;
      if (s.shootout?.step === 'mcq' && s.mcq) {
        // The player scores every kick; the player in goal saves every one (right and faster).
        const shooter = s.possession.attacker;
        const right = s.mcq.question.correctIndex;
        const wrong = (right + 1) % s.mcq.question.options.length;
        s = reducer(s, { type: 'ANSWER', side: shooter, index: shooter === 'player' ? right : right, now: s.mcq!.startedAt + (shooter === 'player' ? 600 : 3000) });
        s = reducer(s, { type: 'ANSWER', side: otherZoneSide(shooter), index: shooter === 'player' ? wrong : right, now: s.mcq!.startedAt + 700 });
      }
      s = reducer(s, { type: 'ADVANCE', content, now });
    }
    expect(s.stage).toBe('fulltime');
    expect(s.shootout?.winner).toBe('player');
    expect(s.shootout?.kicks.map((k) => k.result)).toEqual(['goal', 'saved', 'goal', 'saved', 'goal', 'saved']);
  });

  it('scores a kick on the clock its question was asked with, not the one the code has now', () => {
    let s = reducer(IDLE, { type: 'LAB_SHOOTOUT', categoryPool: categories, opener: 'player', now: 0 });
    s = reducer(s, { type: 'ADVANCE', content, now: s.advanceAt! });
    const asked = s.mcq!.startedAt;
    const right = s.mcq!.question.correctIndex;
    s = { ...s, advanceAt: asked + 12_000, mcq: { ...s.mcq!, deadline: asked + 12_000 } };
    s = reducer(s, { type: 'ANSWER', side: 'player', index: right, now: asked + 8_000 });
    s = reducer(s, { type: 'ANSWER', side: 'opponent', index: right, now: asked + 10_000 });
    while (s.shootout!.kicks.length === 0) s = reducer(s, { type: 'ADVANCE', content, now: s.advanceAt! });
    expect(s.shootout!.kicks[0].result).toBe('goal');
  });

  it('a saved kick in sudden death decides it', () => {
    let s = reducer(IDLE, { type: 'LAB_SHOOTOUT', categoryPool: categories, opener: 'player', now: 0 });
    let now = 0;
    let kick = 0;
    for (let guard = 0; guard < 400 && s.stage === 'shootout'; guard += 1) {
      now = (s.advanceAt ?? now) + 1;
      if (s.shootout?.step === 'mcq' && s.mcq) {
        const shooter = s.possession.attacker;
        const right = s.mcq.question.correctIndex;
        // Everyone scores until kick 11 (sudden death, player shoots) scores and kick 12 (opponent) is saved.
        const opponentSaved = kick === 11;
        s = reducer(s, { type: 'ANSWER', side: shooter, index: right, now: s.mcq.startedAt + (opponentSaved ? 900 : 600) });
        s = reducer(s, { type: 'ANSWER', side: otherZoneSide(shooter), index: opponentSaved ? right : (right + 1) % s.mcq!.question.options.length, now: s.mcq!.startedAt + 600 });
        kick += 1;
      }
      s = reducer(s, { type: 'ADVANCE', content, now });
    }
    expect(s.stage).toBe('fulltime');
    expect(s.shootout?.winner).toBe('player');
    expect(s.shootout?.kicks).toHaveLength(12);
  });

  it('still level after sudden death: the faster side across the shootout wins', () => {
    let s = reducer(IDLE, { type: 'LAB_SHOOTOUT', categoryPool: categories, opener: 'player', now: 0 });
    let now = 0;
    for (let guard = 0; guard < 400 && s.stage === 'shootout'; guard += 1) {
      now = (s.advanceAt ?? now) + 1;
      if (s.shootout?.step === 'mcq' && s.mcq) {
        // Both always right inside the same second, the shooter first (every kick a goal); the opponent shoots a little slower.
        const right = s.mcq.question.correctIndex;
        const shooter = s.possession.attacker;
        s = reducer(s, { type: 'ANSWER', side: shooter, index: right, now: s.mcq.startedAt + (shooter === 'player' ? 600 : 700) });
        s = reducer(s, { type: 'ANSWER', side: otherZoneSide(shooter), index: right, now: s.mcq!.startedAt + 900 });
      }
      s = reducer(s, { type: 'ADVANCE', content, now });
    }
    expect(s.stage).toBe('fulltime');
    expect(s.shootout?.kicks).toHaveLength(16);
    expect(s.shootout?.kicks.every((k) => k.result === 'goal')).toBe(true);
    expect(s.shootout?.winner).toBe('player');
    expect(s.shootout?.decidedBy).toBe('time');
  });
});

describe("the number question is about the round's category", () => {
  // Invented: three categories with one question each and four made-up numbers of their own.
  const ids = ['c0', 'c1', 'c2'];
  const stat = (categoryId: string | undefined, n: number) => ({ ...SAMPLE_NUMERIC_QUESTIONS[0], id: `${categoryId ?? 'old'}-n${n}`, ...(categoryId ? { categoryId } : {}) });
  const own = ids.flatMap((id) => [0, 1, 2, 3].map((n) => stat(id, n)));
  /** Both answer the first question of `categoryId` right; where the engine goes next. */
  const bothRight = (numerics: ReturnType<typeof stat>[], categoryId: string, usedNumericIds: string[] = []) => {
    const pack: Content = { ...content, mcqByCategory: Object.fromEntries(ids.map((id, i) => [id, [{ ...questions[i], categoryId: id }]])), numerics };
    let s: MatchState = { ...IDLE, stage: 'play', battleStep: 'category', categoryPool: categories, categories: { player: categories.slice(0, 5), opponent: categories.slice(5, 10) }, usedNumericIds, possession: { attacker: 'player', zone: 'centre' } };
    s = reducer(s, { type: 'PICK_CATEGORY', side: 'player', categoryId, content: pack, now: 0 });
    s = reducer(s, { type: 'ADVANCE', content: pack, now: s.advanceAt! });
    const index = s.mcq!.question.correctIndex;
    const opened = s.mcq!.startedAt;
    s = reducer(s, { type: 'ANSWER', side: 'player', index, now: opened + 100 });
    s = reducer(s, { type: 'ANSWER', side: 'opponent', index, now: opened + 200 });
    return reducer(s, { type: 'ADVANCE', content: pack, now: s.advanceAt! });
  };

  it('always comes from that category', () => {
    for (const id of ids) for (let i = 0; i < 25; i += 1) expect(bothRight(own, id).numeric!.question.categoryId).toBe(id);
  });

  it("is settled by lot when the category has none left, never by another category's", () => {
    const s = bothRight(own, 'c1', [0, 1, 2, 3].map((n) => `c1-n${n}`));
    expect(s.numeric).toBeNull();
    expect(s.outcomeNote).toBe('out-of-numerics');
  });

  it('plays on with numbers that have no category, as older packs do', () => {
    expect(bothRight([stat(undefined, 1), stat(undefined, 2)], 'c0').numeric).not.toBeNull();
  });
});

describe('no waiting', () => {
  const opened = () => {
    let s = reducer({ ...IDLE, stage: 'play', battleStep: 'category', categoryPool: categories, categories: { player: categories.slice(0, 5), opponent: categories.slice(5, 10) }, possession: { attacker: 'player', zone: 'centre' } } as MatchState, { type: 'PICK_CATEGORY', side: 'player', categoryId: categories[0].id, content, now: 0 });
    s = reducer(s, { type: 'ADVANCE', content, now: s.advanceAt! });
    return s;
  };
  const answered = (you: boolean, them: boolean) => {
    const s = opened();
    const { correctIndex: right } = s.mcq!.question;
    const at = s.mcq!.startedAt + 1_000;
    const pick = (ok: boolean) => (ok ? right : (right + 1) % 4);
    return { at, s: reducer(reducer(s, { type: 'ANSWER', side: 'player', index: pick(you), now: at - 500 }), { type: 'ANSWER', side: 'opponent', index: pick(them), now: at }) };
  };

  it('shows what both tapped the moment the second answer is in', () => {
    const { s, at } = answered(true, false);
    expect(s.battleStep).toBe('mcqReveal');
    expect(s.advanceAt).toBe(at + MCQ_REVEAL_MS);
  });

  it('gives a number question its reading time, and shows both guesses the moment the second is in', () => {
    const { s } = answered(true, true);
    const asked = s.advanceAt!;
    let n = reducer(s, { type: 'ADVANCE', content, now: asked });
    expect(n.battleStep).toBe('numeric');
    expect(n.numeric!.startedAt).toBe(asked + NUMERIC_READ_MS);
    expect(n.advanceAt).toBe(asked + NUMERIC_READ_MS + NUMERIC_MS);
    // Nobody can answer while it is still being read.
    expect(reducer(n, { type: 'GUESS', side: 'opponent', value: 1, now: asked + NUMERIC_READ_MS - 1 })).toBe(n);
    n = reducer(n, { type: 'GUESS', side: 'opponent', value: 1, now: asked + 2_000 });
    expect(n.battleStep).toBe('numeric');
    n = reducer(n, { type: 'GUESS', side: 'player', value: 2, now: asked + 3_000 });
    expect(n.battleStep).toBe('numericReveal');
    expect(n.numeric!.result).not.toBeNull();
    expect(n.advanceAt).toBe(asked + 3_000 + NUMERIC_REVEAL_MS);
  });

  it('moves on early only when both sides ask to, and never on an ask meant for an earlier screen', () => {
    const { s, at } = answered(true, false);
    const skip = (from: MatchState, side: 'player' | 'opponent', now: number, seq = from.seq) => reducer(from, { type: 'SKIP', side, seq, content, now });
    const one = skip(s, 'player', at + 500);
    expect(one.battleStep).toBe('mcqReveal');
    expect(one.advanceAt).toBe(s.advanceAt);
    expect([hasSkipped(one, 'player'), hasSkipped(one, 'opponent')]).toEqual([true, false]);
    expect(skip(one, 'player', at + 600)).toBe(one);
    const both = skip(one, 'opponent', at + 700);
    expect(both.battleStep).toBe('outcome');
    // The ask belonged to the reveal: nothing carries over to the result.
    expect([hasSkipped(both, 'player'), hasSkipped(both, 'opponent')]).toEqual([false, false]);
    expect(skip(both, 'opponent', at + 800, one.seq)).toBe(both);
  });

  it('has nothing to move on from while somebody is asked something', () => {
    const s = opened();
    expect(skippable(s)).toBe(false);
    expect(reducer(s, { type: 'SKIP', side: 'player', seq: s.seq, content, now: 1 })).toBe(s);
    expect(skippable({ ...s, battleStep: 'category' })).toBe(false);
  });

  it('turns the asks round with the rest of the state', () => {
    const { s, at } = answered(true, false);
    const one = reducer(s, { type: 'SKIP', side: 'player', seq: s.seq, content, now: at });
    expect(hasSkipped(seatView(one, 'opponent').state, 'opponent')).toBe(true);
    expect(hasSkipped(seatView(one, 'opponent').state, 'player')).toBe(false);
  });
});
