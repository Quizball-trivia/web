'use client';

/**
 * Quiz Match, screen by screen and event by event, in the order a player meets them: the Play card →
 * search → the room (VS, the category draft, the reveal) → the match → full time. Each step names its status: Live (a real match does this today),
 * Prototype (only in a dev lab) or Missing (designed or promised on screen, not built).
 */

import type { ReactNode } from 'react';
import { DARK_ARTS } from '../dark-arts/scenes';
import { MOMENTS } from '../dark-arts/moments';
import { BIN_DAY } from '../zoneMatch3d.bin';
import { LAB_ENTRIES } from '../zoneMatch.lab';
import { DRAFT_BAN_MS, DRAFT_DEAL_MS, MCQ_REVEAL_MS, NUMERIC_REVEAL_MS, OUTCOME_MS, SHOOTOUT_INTRO_MS, type MatchState } from '../zoneMatch.machine';
import { MATCHDAY_MIX } from '../zoneMatch.tifos';
import { MATCH_ROUNDS } from '../zoneMatch.rules';
import type { MatchBuilder } from './storyboard.fixtures';
import {
  LabScene,
  PlayCardScene,
  PoolRoomScene,
  RoomScene,
  SearchScene,
  type As,
} from './StoryScenes';

export type StepStatus = 'live' | 'prototype' | 'missing';

export interface StoryStep {
  id: string;
  chapter: string;
  title: string;
  /** What happens, when, and who sees it. */
  caption: string;
  status: StepStatus;
  /** Two seats side by side: you and your opponent at the same moment. */
  dual?: boolean;
  /** The component that draws it (for the checklist). */
  file: string;
  render: (as: As) => ReactNode;
  /** Restart the scene every this many ms. */
  loop?: number;
  /** Taps the storyboard makes for you, ms after the scene opens (CSS selectors). */
  clicks?: { at: number; target: string }[];
}

export const CHAPTERS: { id: string; title: string }[] = [
  { id: '1', title: 'Entry' },
  { id: '3', title: 'Search' },
  { id: '4', title: 'Room intro · category draft' },
  { id: '5', title: 'Match flow' },
  { id: '5b', title: 'Animation catalogue' },
  { id: '5c', title: 'Crowd · home and away, tifos' },
  { id: '7', title: 'Full time' },
];

const F = {
  card: 'src/features/play/season3/Season3Card.tsx',
  draft: 'src/features/zone-match/ZoneMatchDraft.tsx',
  search: 'src/features/zone-match/search/SearchStadium3D.tsx',
  shell: 'src/features/wordgames/RoomGameShell.tsx',
  room: 'src/features/zone-match/ZoneMatchRoom.tsx',
  showdown: 'src/components/ShowdownScreen.tsx',
  categories: 'src/features/zone-match/ZoneMatchCategories.tsx',
  coin: 'src/features/zone-match/ZoneMatchCoinToss.tsx',
  stage: 'src/features/zone-match/ZoneMatchStage.tsx',
  hand: 'src/features/zone-match/ZoneMatchHandUI.tsx',
  fog: 'src/features/zone-match/ZoneMatchFogWipe.tsx',
  sky: 'src/features/zone-match/ZoneMatchSkyShot.tsx',
  shootout: 'src/features/zone-match/ZoneMatchShootout.tsx',
  fullTime: 'src/features/zone-match/ZoneMatchPrototype.tsx (FullTime)',
  lab: 'src/features/zone-match/ZoneMatchAnimationLab.tsx + zoneMatch.lab.ts',
};

// ── Match scripts (the real engine, played with fixed clocks) ───────────────

type Build = (b: MatchBuilder) => MatchBuilder;

/** Your attack from `zone`, the question open. */
const openQuestion = (zone: 'own' | 'centre' | 'opponent' = 'centre', kickoff: 'player' | 'opponent' = 'player'): Build => (b) =>
  b.intro(kickoff).patch((s) => ({ possession: { attacker: s.possession.attacker, zone } })).pick();

/** Nobody right: the extra question is up. */
const oneMore: Build = (b) => b.wait(2500).answer('player', false).wait(800).answer('opponent', false).wait(MCQ_REVEAL_MS).advance();

/** Both answer, the reveal (frame 0), then the result (frame at 3 s). Both wrong: about the extra question. */
const outcome = (you: boolean, them: boolean, zone: 'own' | 'centre' | 'opponent' = 'centre', kickoff: 'player' | 'opponent' = 'player'): Build => (b) =>
  (you || them ? openQuestion(zone, kickoff)(b) : oneMore(openQuestion(zone, kickoff)(b))).wait(2500).answer('player', you).wait(800).answer('opponent', them).start().wait(MCQ_REVEAL_MS).advance().snap();

/** Both right → the number question. */
const toNumber: Build = (b) => b.intro('player').patch({ deck: { player: [], opponent: [] } }).pick().wait(2500).answer('player', true).wait(800).answer('opponent', true).wait(MCQ_REVEAL_MS).advance();

/** Late in the match: round 9 of 10, your last attack, 1–2 down. */
const lateMatch: Build = (b) => {
  b.intro('player');
  const ids = (s: MatchState, side: 'player' | 'opponent') => s.categories[side].slice(0, 4).map((c) => c.id);
  const log = (n: number) => Array.from({ length: n }, (_, i) => (i % 3 === 2 ? 'wrong' : 'correct') as 'correct' | 'wrong');
  return b.patch((s) => ({ round: 8, score: { player: 1, opponent: 2 }, usedCategories: { player: ids(s, 'player'), opponent: ids(s, 'opponent') }, answerLog: { player: log(11), opponent: log(11) } })).pick();
};

/** One penalty: the shooter and keeper answer (`keeperFirst`: the keeper is faster), then the bar battle and the kick. */
function kick(b: MatchBuilder, shooterRight: boolean, keeperRight: boolean, keeperFirst = false, frames = false): MatchBuilder {
  const shooter = b.state.possession.attacker;
  const keeper = shooter === 'player' ? 'opponent' : 'player';
  const [first, firstRight, second, secondRight] = keeperFirst ? [keeper, keeperRight, shooter, shooterRight] as const : [shooter, shooterRight, keeper, keeperRight] as const;
  // (After the reading time: an answer before it does not count.)
  b.wait(2500).answer(first, firstRight).wait(1500).answer(second, secondRight);
  if (frames) b.snap();
  b.wait(4200).advance();
  if (frames) b.snap();
  return b.wait(3600).advance();
}

/** Penalties after a level match, the player shooting first. */
const shootoutAt = (b: MatchBuilder) => b.shootout('player').wait(SHOOTOUT_INTRO_MS).advance();

/** Five each, all scored: sudden death. */
const suddenDeath: Build = (b) => {
  shootoutAt(b);
  for (let i = 0; i < 10; i += 1) kick(b, true, false);
  return b;
};

const finalLog = (right: number, n = MATCH_ROUNDS + 2) => Array.from({ length: n }, (_, i) => (i < right ? 'correct' : 'wrong') as 'correct' | 'wrong');
const fullTime = (you: number, them: number): Build => (b) =>
  b.intro('player').patch({ stage: 'fulltime', round: MATCH_ROUNDS, mcq: null, score: { player: you, opponent: them }, answerLog: { player: finalLog(8), opponent: finalLog(6) } }).start();


/** Round `round` (0-based), level at `score`–`score`, you attacking from `zone`, the categories used so far set aside. */
const atRound = (round: number, score: number, zone: 'own' | 'centre' | 'opponent' = 'centre'): Build => (b) => {
  b.intro('player');
  const ids = (s: MatchState, side: 'player' | 'opponent') => s.categories[side].slice(0, 4).map((c) => c.id);
  return b.patch((s) => ({ round, deck: { player: [], opponent: [] }, score: { player: score, opponent: score }, possession: { attacker: 'player', zone }, usedCategories: { player: ids(s, 'player'), opponent: ids(s, 'opponent') } })).pick();
};

// ── Steps ────────────────────────────────────────────────────────────────────

function room(props: Omit<Parameters<typeof RoomScene>[0], 'as'>) {
  return function renderRoom(as: As) {
    return <RoomScene as={as} {...props} />;
  };
}

const ENTRY: StoryStep[] = [
  { id: 'play-card', chapter: '1', title: 'Play page · Kick Off card', status: 'live', file: F.card,
    caption: 'The Kick Off card on /play (Season 3 page). Tap it: the search starts straight away, no dialog (a signed-out player gets the sign-in prompt, or /ranked2 when guest lobbies are on).',
    render: () => <PlayCardScene /> },
];

const SEARCH: StoryStep[] = [
  { id: 'search-none', chapter: '3', title: 'Searching', status: 'live', file: F.search,
    caption: 'Season 3: opening Kick Off online starts the search straight away (no pre-match screen). A still 3D stadium facing the big screen: you and a "???" silhouette, big and without card frames, side by side and knocking a ball about; your name and rank points under you, the big screen counts up, Cancel goes back to Play. Server pairs you (human or the bot after 10–20 s).',
    render: () => <SearchScene /> },
  { id: 'search-found', chapter: '3', title: 'Opponent found → VS', status: 'prototype', file: F.search,
    caption: 'Found (1.5 s in): lights up, the stand spells VS <name>, the camera swoops, the "?" flips into the rival\'s card, VS. The live queue hands its stadium to /sala/<id> on "matched", and the room plays this as its showdown (4.3).',
    render: () => <SearchScene found />, loop: 9000 },
];

/** The nth card of the draft's pool grid. */
const card = (i: number) => `[data-zm-draft-card]:nth-child(${i + 1})`;

const DRAFT: StoryStep[] = [
  { id: 'draft-ban', chapter: '4', title: 'Draft · ban two categories', status: 'live', file: F.draft, dual: true,
    caption: 'Right after the VS: the 14-category pool (the local pool\'s real categories, read at runtime), each card with "You %" and "Rival %" ("—" under 5 answers) and badges on your best and their best. On top, the steps (1 Ban › 2 Deal) and one banner that always says what is happening and what to do — red "Tap 2 categories to ban them" here. Under it one slim band: your hand and theirs (5 empty slots each, two ban pips each) with the 15 s ring between them (desktop) or beside them (phone, where the band stays stuck to the top while the pool scrolls). Both ban at once, 15 s (after a 0.8 s lead-in). Nobody picks a category: what is not banned is shuffled and dealt.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').start()} freezeAt={2500} /> },
  { id: 'draft-ban-tap', chapter: '4', title: 'Draft · tap a card → banned at once', status: 'live', file: F.draft, dual: true,
    caption: 'No confirm (owner 11-27): a tap bans. The card shrinks under the finger, its ring turns red and the ✕ flies in at once (optimistic; tapped for you at 1.2 s and 2 s, in both panes); after the second ban the other cards lock. A ban the server refuses, or one whose answer never came, re-opens the card (a tap then retries that same ban). Nothing is shown to the rival but how many you have banned.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').start()} freezeAt={2500} />, clicks: [{ at: 1200, target: card(2) }, { at: 2000, target: card(6) }] },
  { id: 'draft-ban-waiting', chapter: '4', title: 'Draft · your bans are in, rival still banning', status: 'live', file: F.draft, dual: true,
    caption: 'Your two ✕ are on your cards and both your pips are red; the banner says "Your bans are in · Waiting for <rival>". Their screen (right): only your pips — which categories stays hidden (the server swaps them for placeholders) until every ban is in or the clock ends.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').wait(1500).ban('player', 2).wait(700).ban('player', 6).start()} freezeAt={1500} /> },
  { id: 'draft-ban-reveal', chapter: '4', title: 'Draft · bans revealed', status: 'live', file: F.draft, dual: true,
    caption: 'All four in: the ✕ stamps land on every banned card ("Your ban" / "Their ban"; a card both banned reads "Banned" and removes just one), 2.8 s, then the deal.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').wait(1500).ban('player', 2).ban('player', 6).start().wait(900).ban('opponent', 5).wait(900).ban('opponent', 9).snap()} />, loop: 5500 },
  { id: 'draft-ban-timeout', chapter: '4', title: 'Draft · time runs out → unused bans are lost', status: 'live', file: F.draft, dual: true,
    caption: 'The clock runs out (at 2.5 s here) with you on one ban and the rival on none: nothing is banned for anybody by the clock — only the bans actually made are shown, and more categories go into the shuffle (the deal still hands out five each; the extra ones are left out).',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').wait(1500).ban('player', 2).wait(DRAFT_BAN_MS - 4000).start().wait(2500).advance().snap()} />, loop: 6000 },
  { id: 'draft-deal', chapter: '4', title: 'Draft · shuffle and deal', status: 'live', file: F.draft, dual: true,
    caption: 'The banned cards drop to a row of grey chips; the ten left gather into one deck (0.5 s), the deck riffles twice (0.8 s), then a card leaves it every 0.26 s — yours, theirs, yours… — and flies into the next slot of its hand with a yellow burst. 5.2 s in all (DRAFT_DEAL_MS), timed on the server\'s clock, so both players see the same card land at the same moment. With fewer than four different bans the cards the deal has no room for stay in the middle, greyed, "Left out".',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').bans().start()} />, loop: 6500 },
  { id: 'draft-done', chapter: '4', title: 'Draft · dealt', status: 'live', file: F.draft, dual: true,
    caption: 'The tenth card has landed: both rows full, "Categories dealt"; the categories reveal follows.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').bans().wait(DRAFT_DEAL_MS - 400).start()} freezeAt={300} /> },
];

const INTRO: StoryStep[] = [
  { id: 'room-connecting', chapter: '4', title: 'Room · connecting', status: 'live', file: F.shell,
    caption: 'Season 3, straight from the search: the room\'s first paint is already the search\'s stadium (same still camera, same "???" silhouette, your figure, stands as full as they got — handed over in memory), the rally carrying on, a small "Connecting…" pill at the foot. Retry/Exit only once stuck, in a panel over the scene. A reload, or flag off: the plain spinner page.',
    render: room({ connecting: true }) },
  { id: 'room-gate', chapter: '4', title: 'Room · ready gate', status: 'live', file: F.shell, dual: true,
    caption: 'Season 3: the same stadium scene carries on (no page change, no dimmed "Joining…" card): your card and the "???" keep rallying, the big screen reads "<you> vs ???", and only a small pill at the foot says "Opponent joining…" or "Ready" with the 20 s gate ring; Leave sits where Cancel was. Usually gone in well under a second (both seats ready → the showdown). Flag off: the shared word-game gate.',
    render: room({ status: 'ready', gate: [true, false] }) },
  { id: 'showdown', chapter: '4', title: 'Kick-off showdown (VS)', status: 'live', file: F.search, dual: true,
    caption: 'Season 3: the showdown is 5 s (SHOWDOWN_MS, owner 2026-12-21) and the gate\'s own scene plays it — one mounted 3D stadium from the first paint to here: floodlights flare, the camera swoops, the "???" flips into the opponent (name, avatar, rank points, form), then at 1.1 s both figures move in big, side by side on desktop and phone, with the VS burst. The draft then fades in under it (0.5 s). Flag off: the old ShowdownScreen for the same 5 s.',
    render: room({ build: (b) => b.intro('player', 'showdown').start() }), loop: 6500 },
  ...DRAFT,
  { id: 'categories', chapter: '4', title: 'Categories reveal · random deal (small pool)', status: 'live', file: F.categories, dual: true,
    caption: 'Only when the pool has fewer than 12 draftable categories (30+ questions each), or a version-2 match: five random categories each flip in (5 s), "Dealing…".',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.intro('player', 'categories').start()} />, loop: 7000 },
  { id: 'coin-call', chapter: '4', title: 'Coin toss · flip it', status: 'live', file: F.coin, dual: true,
    caption: 'Centre circle under the floodlights, both captains on it. Each seat has a side: home (seat 0) heads (ball), away tails (cup). 3 s on the ring to tap Flip, else it flips itself; it lands on the kicker-off\'s side, then a 3-2-1.',
    render: room({ build: (b) => b.intro('player', 'lineup').start() }), loop: 9500 },
  { id: 'coin-you', chapter: '4', title: 'Coin toss · you kick off', status: 'live', file: F.coin, dual: true,
    caption: 'Both seats tap Flip at 1 s. Both coins land heads (your side): "You kick off" here, "Tano Nube kicks off" on theirs — the same face on both screens.',
    render: room({ build: (b) => b.intro('player', 'lineup').start() }), loop: 9500 },
  { id: 'coin-them', chapter: '4', title: 'Coin toss · they kick off', status: 'live', file: F.coin, dual: true,
    caption: 'The other result: both coins land tails (the rival\'s side) and the rival kicks off (Flip tapped at 1 s).',
    render: room({ build: (b) => b.intro('opponent', 'lineup').start() }), loop: 9500 },
];

/** Every Dark Art on the real match screen: a shot goes in, and the scorer has this one equipped. */
const DARK_ART_STEPS: StoryStep[] = Object.keys(DARK_ARTS).map((id) => ({
  id: `out-goal-${id}`, chapter: '5', title: `Shot · GOAL with ${id} (Dark Arts)`, status: 'prototype', file: 'dark-arts/scenes', dual: true,
  caption: 'The scorer has this celebration equipped: it plays with the beaten player in it, on both screens.',
  render: room({ build: outcome(true, false, 'opponent'), items: true, celebration: id }), loop: 11000,
}));
/** And from the spot, where a kick has less time. */
const DARK_ART_PENS: StoryStep[] = [BIN_DAY, ...Object.keys(DARK_ARTS)].map((id) => ({
  id: `shootout-goal-${id}`, chapter: '5', title: `Penalty · scored with ${id} (Dark Arts)`, status: 'prototype', file: 'dark-arts/scenes', dual: true,
  caption: 'A penalty goal with this celebration equipped: the same scene, played faster.',
  render: room({ build: (b) => kick(shootoutAt(b).start(), true, false, false, true), items: true, celebration: id }), loop: 13000,
}));

/** A penalty saved, and the match won, with each celebration there is for it. */
const DARK_ART_MOMENTS: StoryStep[] = [
  ...MOMENTS.kickoffSave.map((id): StoryStep => ({
    id: `shootout-save-${id}`, chapter: '5', title: `Penalty · saved with ${id} (Dark Arts)`, status: 'prototype', file: 'dark-arts/scenes.kickoff', dual: true,
    caption: 'The keeper has this one equipped: once he has the ball it plays with the shooter in it, on both screens.',
    render: room({ build: (b) => { kick(shootoutAt(b), true, false); return kick(b.start(), true, true, true, true); }, items: true, moments: { kickoffSave: [id] } }), loop: 13000,
  })),
  ...MOMENTS.kickoffWon.map((id): StoryStep => ({
    id: `results-win-${id}`, chapter: '7', title: `Full time · won with ${id} (Dark Arts)`, status: 'prototype', file: 'ZoneMatchWinScene.tsx', dual: true,
    caption: 'The winner has this one equipped: it plays on both screens, then the result.',
    render: room({ build: fullTime(3, 1), items: true, moments: { kickoffWon: [id] } }), loop: 9000,
  })),
];

const FLOW: StoryStep[] = [
  { id: 'attack-pick', chapter: '5', title: 'Attack starts · pick a category', status: 'live', file: `${F.stage} (CategoryPick)`, dual: true,
    caption: 'Your attack: tap one of your unused categories (8 s, else one is picked). Their screen: "<you> is choosing" — the same moment from their side (their attack looks like this for you).',
    render: room({ build: (b) => b.intro('player').start(), freezeAt: 2000 }) },
  { id: 'attack-picked', chapter: '5', title: 'Category picked · shown to both', status: 'live', file: `${F.stage} (CategoryShown)`, dual: true,
    caption: 'The pick is in (a tap, or the clock\'s random one): the tile flies out of the row to the centre and grows, a flash and a ring behind it, the category\'s name large above — "You attack with" on your screen, "<you> attacks with" on theirs. 2.4 s, then the question opens.',
    render: room({ build: (b) => b.intro('player').start().wait(1200).pick(2, true).snap() }), loop: 4200 },
  { id: 'question-open', chapter: '5', title: 'Question open', status: 'live', file: `${F.stage} (McqPanel)`, dual: true,
    caption: 'The 3D duel behind, the question sheet over it: round + category, 4 answers, the 7 s clock. Both get the same question.',
    render: room({ build: (b) => openQuestion()(b).start(), freezeAt: 2500 }) },
  { id: 'you-answered', chapter: '5', title: 'You answered right · ✓ at once', status: 'live', file: `${F.stage} (McqPanel)`, dual: true,
    caption: 'The tap shows at once as locked (your "You" tag); a round-trip later the server\'s view says whether it was right (`mcq.mine`, owner 11-27): your answer turns green with "You ✓", pops, the right-answer sound plays and the phone buzzes; "Right! · waiting for <rival>". Their screen only shows that you have answered — not what, not whether it was right.',
    render: room({ build: (b) => openQuestion()(b).wait(1500).start().wait(1200).answer('player', true).snap() }), loop: 6000 },
  { id: 'you-answered-wrong', chapter: '5', title: 'You answered wrong · ✗ at once', status: 'live', file: `${F.stage} (McqPanel)`, dual: true,
    caption: 'Wrong: your answer turns red with "You ✗" and shakes, the wrong-answer sound and a double buzz; "Wrong · waiting for <rival>". The right answer is NOT shown yet — the server keeps it (and their answer and result) until the reveal, when the green answer and both tags appear as before.',
    render: room({ build: (b) => openQuestion()(b).wait(1500).start().wait(1200).answer('player', false).snap() }), loop: 6000 },
  { id: 'second-ball-room', chapter: '5', title: 'Second Ball · wrong at once → retry', status: 'live', file: `${F.stage} (McqPanel)`, dual: true,
    caption: 'With Second Ball in play the first wrong tap shakes red at once ("Second Ball · wrong · one more try") and stays struck; the retry (right here, at 2.6 s) locks with its own ✓. The rival\'s view does not change. Second Ball is only available in the legacy playstyle mode.',
    render: room({ build: (b) => openQuestion()(b).patch((s) => ({ played: { ...s.played, player: ['second-ball'] } })).wait(1500).start().wait(1000).answer('player', false).snap().wait(1600).answer('player', true).snap() }), loop: 7000 },
  { id: 'they-answered', chapter: '5', title: 'Opponent answered first · wrong', status: 'live', file: `${F.stage} (McqPanel) + RivalResultPop.tsx`, dual: true,
    caption: 'While you think, their answer shows the moment they tap (owner 2027-01-01): a red ✗ and their time pop over their player and settle on their name and their chip. Which option they tapped waits for the reveal.',
    render: room({ build: (b) => openQuestion()(b).wait(3000).start().wait(1200).answer('opponent', false).snap() }), loop: 6000 },
  { id: 'they-answered-right', chapter: '5', title: 'Opponent answered first · right', status: 'live', file: `${F.stage} (McqPanel) + RivalResultPop.tsx`, dual: true,
    caption: 'The same with a green ✓: you need a right answer now.',
    render: room({ build: (b) => openQuestion()(b).wait(3000).start().wait(1200).answer('opponent', true).snap() }), loop: 6000 },
  { id: 'out-advance', chapter: '5', title: 'Reveal → you right, they wrong · advance', status: 'live', file: `${F.stage} (ResultOverlay)`, dual: true,
    caption: 'Reveal (3 s: both picks shown), then the result: the attacker dribbles past and moves one zone forward; the reason arrow along the pitch.',
    render: room({ build: outcome(true, false) }), loop: 9000 },
  { id: 'out-goal', chapter: '5', title: 'Shot · you right, they wrong · GOAL', status: 'live', file: `${F.stage} · ZoneMatch3D`, dual: true,
    caption: 'From their half a win is a goal: strike, flight, net, celebration, score +1. The rival sees the same goal conceded.',
    render: room({ build: outcome(true, false, 'opponent') }), loop: 11000 },
  { id: 'out-goal-binday', chapter: '5', title: 'Shot · GOAL with Bin Day (Dark Arts)', status: 'prototype', file: 'zoneMatch3d.bin · ZoneMatch3DBin', dual: true,
    caption: 'The scorer has Bin Day equipped: the beaten player is scooped into a wheelie bin and wheeled off. Both players see it.',
    render: room({ build: outcome(true, false, 'opponent'), items: true, celebration: 'binday' }), loop: 11000 },
  ...DARK_ART_STEPS,
  { id: 'out-conceded', chapter: '5', title: 'Their shot · they score', status: 'live', file: `${F.stage} · ZoneMatch3D`, dual: true,
    caption: 'Their attack in your half, they right and you wrong: you concede.',
    render: room({ build: outcome(false, true, 'opponent', 'opponent') }), loop: 11000 },
  { id: 'out-steal', chapter: '5', title: 'You wrong, they right · clean steal', status: 'live', file: `${F.stage} (ResultOverlay)`, dual: true,
    caption: 'The defender wins it clean and carries it one zone forward: turnover, their attack next round.',
    render: room({ build: outcome(false, true) }), loop: 9000 },
  { id: 'out-stolen-goal', chapter: '5', title: 'Steal near your goal · stolen goal', status: 'live', file: `${F.stage} · ZoneMatch3D`, dual: true,
    caption: 'Attacking from your own half, you miss and they are right: they steal it and score at once (6 s).',
    render: room({ build: outcome(false, true, 'own') }), loop: 12000 },
  { id: 'one-more', chapter: '5', title: 'Both wrong → one more question', status: 'live', file: `${F.stage} (McqPanel)`, dual: true,
    caption: 'Nobody right (owner 2027-01-01): "Nobody got it! One more question", a new one from the same category with the ball where it was. Here you get it.',
    render: room({ build: (b) => openQuestion()(b).wait(2500).answer('player', false).start().wait(800).answer('opponent', false).snap().wait(MCQ_REVEAL_MS).advance().snap().wait(3500).answer('opponent', false).snap().wait(900).answer('player', true).snap().wait(MCQ_REVEAL_MS).advance().snap() }), loop: 13000 },
  { id: 'out-both-wrong', chapter: '5', title: 'Both wrong twice · loose ball', status: 'live', file: `${F.stage} (ResultOverlay)`, dual: true,
    caption: 'Nobody right about the extra question either: the ball squirts loose and changes hands where it was lost.',
    render: room({ build: outcome(false, false) }), loop: 9000 },
  { id: 'out-shot-stopped', chapter: '5', title: 'Shot · you wrong, they right · stopped', status: 'live', file: `${F.stage} · ZoneMatch3D`, dual: true,
    caption: 'Your shot, but the keeper is right and you are not: they win it and break.',
    render: room({ build: outcome(false, true, 'opponent') }), loop: 9000 },
  { id: 'out-miss', chapter: '5', title: 'Shot · both wrong · miss', status: 'live', file: `${F.stage} · ZoneMatch3D`, dual: true,
    caption: 'Both wrong on a shot: it hits the frame or goes wide, and the ball changes hands.',
    render: room({ build: outcome(false, false, 'opponent') }), loop: 9000 },
  { id: 'number-open', chapter: '5', title: 'Both right → number question', status: 'live', file: `${F.stage} (NumericPanel)`, dual: true,
    caption: 'Both right: bullet time, a number question (15 s), closest guess wins. You type 85 at 2.5 s, they 70 at 4 s.',
    render: room({ build: (b) => toNumber(b).start().wait(2500).guess('player', 85).snap().wait(1500).guess('opponent', 70).snap(), freezeAt: 2000 }) },
  { id: 'number-none', chapter: '5', title: 'Number reveal · nobody answered', status: 'live', file: F.sky, dual: true,
    caption: 'No ball for either: the plates say so, whole in every language on a narrow phone.',
    render: room({ build: (b) => toNumber(b).wait(20_000).advance().start().wait(NUMERIC_REVEAL_MS) }), loop: 9000 },
  { id: 'number-sky', chapter: '5', title: 'Number reveal · sky shot', status: 'live', file: F.sky, dual: true,
    caption: 'Both kick a ball up the number scale; the closer one wins the duel, then the result (here you were closer: advance).',
    render: room({ build: (b) => toNumber(b).start().wait(2500).guess('player', 85).snap().wait(1500).guess('opponent', 70).snap().wait(NUMERIC_REVEAL_MS).advance().snap() }), loop: 17000 },
  { id: 'hud-late', chapter: '5', title: 'HUD · score, round, attacks left', status: 'live', file: `${F.hand} (AttackCounter) · PossessionMatchViewport`, dual: true,
    caption: 'Round 9 of 10, 1–2: balls under each score count the attacks left; yours says "Last attack". No half-time — one continuous 10-round match.',
    render: room({ build: (b) => lateMatch(b).start(), freezeAt: 1500 }) },
  { id: 'idle-warning', chapter: '5', title: 'Idle-forfeit warning', status: 'live', file: F.room,
    caption: 'Silent for a long time: an orange banner counts down the last 45 s before the server forfeits you (shown here at 40 s).',
    render: room({ build: (b) => openQuestion()(b).start(), freezeAt: 0, idleForfeitIn: 40 }) },
  { id: 'shootout-intro', chapter: '5', title: 'Level at full time → penalties', status: 'live', file: F.shootout, dual: true,
    caption: 'Level after 10 rounds: the shootout countdown (3.6 s), then each kick is a question both answer.',
    render: room({ build: (b) => b.shootout('player').start().wait(SHOOTOUT_INTRO_MS).advance().snap() }), loop: 9000 },
  { id: 'last-attack-pens', chapter: '5', title: 'Last attack lost → penalties', status: 'live', file: F.shootout, dual: true,
    caption: 'Level, last attack, both wrong: the result sends the ball to nobody, then the penalties open full screen on the first kicker at the spot (the last scene never plays again).',
    render: room({ build: (b) => atRound(MATCH_ROUNDS - 1, 2)(b).duel(false, false).start().wait(OUTCOME_MS).advance().snap().wait(SHOOTOUT_INTRO_MS).advance().snap() }), loop: 12000 },
  { id: 'shootout-goal', chapter: '5', title: 'Penalty · scored', status: 'live', file: F.shootout, dual: true,
    caption: 'You shoot: you right, they wrong → the points bar battle, then the kick goes in.',
    render: room({ build: (b) => kick(shootoutAt(b).start(), true, false, false, true) }), loop: 13000 },
  ...DARK_ART_PENS, ...DARK_ART_MOMENTS,
  { id: 'shootout-save', chapter: '5', title: 'Penalty · saved', status: 'live', file: F.shootout, dual: true,
    caption: 'They shoot: both right but you (the keeper) were faster → more points → saved.',
    render: room({ build: (b) => { kick(shootoutAt(b), true, false); return kick(b.start(), true, true, true, true); } }), loop: 13000 },
  { id: 'shootout-sudden', chapter: '5', title: 'Sudden death', status: 'live', file: F.shootout, dual: true,
    caption: '5–5 after five each: sudden death in pairs (up to 3 pairs, then faster answers, then a coin).',
    render: room({ build: (b) => suddenDeath(b).start(), freezeAt: 2500 }) },
  { id: 'shootout-done', chapter: '5', title: 'Shootout won', status: 'live', file: F.shootout, dual: true,
    caption: 'You score, they miss in sudden death: the shootout result, then full time.',
    render: room({ build: (b) => { suddenDeath(b); kick(b, true, false); return kick(b.start(), false, true, false, true).snap(); } }), loop: 13000 },
];

const LAB_IDS = [
  'advance-own', 'advance-centre', 'tackle', 'tackle-poke', 'tackle-recovery', 'tackle-intercept', 'loose', 'steal-score',
  ...Array.from({ length: 10 }, (_, i) => `goal-${i}`),
  'save', 'miss-post', 'jog-up', 'jog-up-far', 'jog-back', 'idle-own', 'idle-centre', 'idle-shot', 'bullet', 'sky-attacker', 'sky-defender',
  'card-fifty-fifty', 'card-substitution', 'card-fog', 'q-right', 'q-wrong', 'q-fifty', 'q-substitution', 'q-fog', 'q-number',
];

const CATALOGUE: StoryStep[] = LAB_IDS.map((id) => LAB_ENTRIES.find((e) => e.id === id)).filter((e) => e !== undefined).map((e) => ({
  id: `lab-${e.id}`, chapter: '5b', title: e.label, status: 'live', file: `${F.lab} · ${e.source}`,
  caption: `${e.about} Plays in the real match (goals cycle shot style and celebration as the goal count rises); isolated in the animation lab — use its timeline, speed and "attack" toggle.`,
  render: () => <LabScene entry={e.id} />,
}));

const CROWD_FILE = 'src/features/zone-match/zoneMatch.crowd.ts · stadium/Stadium3D.tsx · stadium/crowd/reactions.ts';
const crowd = (props: Omit<Parameters<typeof RoomScene>[0], 'as'>) => room({ tifo: MATCHDAY_MIX, ...props });

const CROWD: StoryStep[] = [
  { id: 'crowd-kickoff-tifo', chapter: '5c', title: 'Kick-off · your tifo + wide shot', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "Season 3: you equipped Roaring Lion (shop → Tifos). It goes up on the far stand at kick-off and the camera swings to a wide shot of the stand from 2.4 s to 5 s, then back to the players — inside the kick-off tifo's usual 9 s, nothing added to the pre-match. The halves wear each player's colours (your end = the end you attack). Both players see it: the rival's pane raises the same tifo on your stand (their own goes up on theirs). Only the ball skin stays yours alone.",
    render: crowd({ build: (b) => b.intro('player').start(), tifo: 'roaring-lion' }), loop: 11000 },
  { id: 'crowd-kickoff-mix', chapter: '5c', title: 'Kick-off · Matchday Mix (default)', status: 'live', file: CROWD_FILE, dual: true,
    caption: "No tifo bought (Matchday Mix, the free default): a random famous tifo at kick-off as before, no wide shot. Season 3 adds the colours: your half in your colours (jersey or favourite club), theirs in theirs.",
    render: crowd({ build: (b) => b.intro('player').start() }), loop: 11000 },
  { id: 'crowd-goal', chapter: '5c', title: 'Your goal · your end erupts, theirs hands on heads', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "The ball hits the net (≈1.2 s into the result): your end (behind the goal you attack) jumps with arms up, then scarves twirl, flags wave, flares burn, a little brighter; their end puts its hands on its heads, slumps and goes still, dimmer. 6 s.",
    render: crowd({ build: outcome(true, false, 'opponent') }), loop: 13000 },
  { id: 'crowd-goal-tifo', chapter: '5c', title: 'Your first goal · your tifo goes up', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "Your first goal with Devil Reveal equipped: the tifo rises on the far stand instead of the usual goal scene while both ends react, and the camera gives it a wide shot (≈2.9–5 s after the net). Only the first goal; later goals are the plain eruption.",
    render: crowd({ build: outcome(true, false, 'opponent'), tifo: 'devil-reveal' }), loop: 15000 },
  { id: 'crowd-conceded', chapter: '5c', title: 'Their goal · the reverse', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "They score: their end (the other goal) erupts in their colours, yours goes still with hands on heads.",
    render: crowd({ build: outcome(false, true, 'opponent', 'opponent') }), loop: 13000 },
  { id: 'crowd-save', chapter: '5c', title: 'Keeper save · ooh + applause', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: 'Your shot is saved (you wrong, they right): your end rises for the shot, then "ooh" with hands on heads (2.8 s); their end applauds the keeper overhead (2.6 s).',
    render: crowd({ build: outcome(false, true, 'opponent') }), loop: 11000 },
  { id: 'crowd-near-miss', chapter: '5c', title: 'Near miss (parried) · ooh', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "Both wrong on a shot: the keeper parries. Same reactions as a save: ooh from the shooter's end, applause from the keeper's.",
    render: crowd({ build: outcome(false, false, 'opponent') }), loop: 11000 },
  { id: 'crowd-your-save', chapter: '5c', title: 'You save their shot', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "Their shot, you right and they wrong: their end oohs, your end applauds your save.",
    render: crowd({ build: outcome(true, false, 'opponent', 'opponent') }), loop: 11000 },
  { id: 'crowd-big-chance', chapter: '5c', title: 'Big chance · your end rises', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "You are in their half (a shot is coming): your end does slow jumps with arms up, then flags, scarves, claps and bounces in your colours; theirs waits. Their big chance does the same at their end.",
    render: crowd({ build: (b) => openQuestion('opponent')(b).start(), freezeAt: 9000 }), loop: 12000 },
  { id: 'crowd-streak', chapter: '5c', title: '3 right in a row · thunderclap', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "Your third right answer in a row (6th, 9th…): at the reveal your end does the Viking thunderclap (arms up on the beat, 3.4 s). Same for the rival's end on their streak.",
    render: crowd({ build: (b) => b.intro('player').patch({ answerLog: { player: ['correct', 'correct'], opponent: ['wrong', 'correct'] } }).patch((s) => ({ possession: { attacker: s.possession.attacker, zone: 'centre' } })).pick().wait(2500).start().wait(1500).answer('player', true).wait(800).answer('opponent', false).snap().wait(MCQ_REVEAL_MS).advance().snap() }), loop: 12000 },
  { id: 'crowd-jeer', chapter: '5c', title: 'Card against you · whistles', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "The rival plays a card (50/50 here, at 1.5 s): your end whistles — fingers in mouths, fists shaken (2.6 s). Visual only, no sound yet.",
    render: crowd({ build: (b) => openQuestion()(b).wait(1500).start().wait(1500).live('opponent', 'fifty-fifty').snap(), freezeAt: 6000 }), loop: 8000 },
  { id: 'crowd-last-round', chapter: '5c', title: 'Last round · phone lights', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "Round 9 ends (both wrong, ≈12 s in) and the last round starts level: phone lights come on round the bowl and sway, the crowd dims so they read; they stay on through the round while it is level (6 s otherwise).",
    render: crowd({ build: (b) => atRound(8, 1)(b).start().wait(1500).duel(false, false).snap().wait(OUTCOME_MS).advance().snap() }), loop: 24000 },
  { id: 'crowd-last-round-tifo', chapter: '5c', title: 'Last round · your tifo, then lights', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "With a tifo equipped (Lions' Cup here) the last round opens with it on the far stand, with a wide shot only for the side that waits (the one who picks keeps a still camera), then the phone lights.",
    render: crowd({ build: (b) => atRound(8, 1)(b).start().wait(1500).duel(false, false).snap().wait(OUTCOME_MS).advance().snap(), tifo: 'lions-cup' }), loop: 30000 },
  { id: 'crowd-full-time', chapter: '5c', title: 'Final whistle · your end celebrates', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "Last round, you score the winner: after the goal's eruption your end keeps celebrating and theirs keeps its hands on its heads until the full-time screen.",
    render: crowd({ build: (b) => atRound(9, 1, 'opponent')(b).start().wait(1500).duel(true, false).snap() }), loop: 16000 },
];

const END = (winner: 'you' | 'them' | null, reason: 'score' | 'left' | 'idle') => ({ winner, reason });

const FULL_TIME: StoryStep[] = [
  { id: 'ft-win', chapter: '7', title: 'Win (they lose)', status: 'live', file: F.fullTime, dual: true,
    caption: 'Full time 3–1: both FutCards either side of the score — the winner raised and lit with a crown, celebrating (yours: the equipped one), the loser dimmed, form pills with this result added — answers right, match stats, "Find a new match" (back to /ranked2), Exit. Season 3: no "no RP" beta line.',
    render: room({ build: fullTime(3, 1), end: END('you', 'score') }) },
  { id: 'ft-pens', chapter: '7', title: 'Won on penalties', status: 'live', file: F.fullTime, dual: true,
    caption: 'Level after 10 rounds, won in the shootout: "Won 6–5 on penalties".',
    render: room({ build: (b) => { suddenDeath(b); kick(b, true, false); kick(b, false, true); return b.advance().start(); }, end: END('you', 'score') }) },
  { id: 'ft-draw', chapter: '7', title: 'Draw', status: 'live', file: F.fullTime, dual: true,
    caption: 'Only when the server ends it level with no winner — a level match normally goes to penalties.',
    render: room({ build: fullTime(2, 2), end: END(null, 'score') }) },
  { id: 'ft-idle', chapter: '7', title: 'Forfeit · you were idle', status: 'live', file: F.fullTime, dual: true,
    caption: 'You sent nothing past the idle limit: you lose whatever the score ("you were idle"); they win ("<you> was idle").',
    render: room({ build: fullTime(1, 0), end: END('them', 'idle') }) },
  { id: 'ft-left', chapter: '7', title: 'Opponent left', status: 'live', file: F.fullTime,
    caption: 'They left mid-match: you win whatever the score ("<name> left").',
    render: room({ build: fullTime(0, 1), end: END('you', 'left') }) },
  { id: 'you-left', chapter: '7', title: 'You left (your own screen)', status: 'live', file: F.shell,
    caption: 'If your tab is still on the room after you left: the shell\'s "you left" notice with the way back.',
    render: room({ build: (b) => openQuestion()(b).start(), meLeft: true }) },
];

export const STEPS: StoryStep[] = [...ENTRY, ...SEARCH, ...INTRO, ...FLOW, ...CATALOGUE, ...CROWD, ...FULL_TIME];

/** "4.3"-style number of a step within its chapter. */
export function stepNumber(step: StoryStep): string {
  const inChapter = STEPS.filter((s) => s.chapter === step.chapter);
  return `${step.chapter}.${inChapter.indexOf(step) + 1}`;
}
