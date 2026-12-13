'use client';

/**
 * Quiz Match, screen by screen and event by event, in the order a player meets them: the Play card → helplines →
 * search → the room (VS, the category draft, the reveal) → the match → full time. Each step names its status: Live (a real match does this today),
 * Prototype (only in a dev lab) or Missing (designed or promised on screen, not built).
 */

import type { ReactNode } from 'react';
import { HELPLINES as HELPLINE_DEFS, type HelplineId } from '@/features/play-redesign/helplines/helplineDefs';
import { LAB_ENTRIES } from '../zoneMatch.lab';
import { DRAFT_TURN_MS, MCQ_REVEAL_MS, OUTCOME_MS, SHOOTOUT_INTRO_MS, type MatchState } from '../zoneMatch.machine';
import { MATCHDAY_MIX } from '../zoneMatch.tifos';
import { MATCH_ROUNDS } from '../zoneMatch.rules';
import { cardsForPicks } from '../zoneMatch.picks';
import { ITEM_HELPLINE_CARD } from '../zoneMatch.cards';
import type { MatchBuilder } from './storyboard.fixtures';
import {
  BAG_EMPTY,
  BAG_SOME,
  DialogScene,
  KickoffScene,
  LabScene,
  PackScene,
  PickerScene,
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
  { id: '2', title: 'Helplines' },
  { id: '3', title: 'Search' },
  { id: '4', title: 'Room intro · category draft' },
  { id: '5', title: 'Match flow' },
  { id: '5b', title: 'Animation catalogue' },
  { id: '5c', title: 'Crowd · home and away, tifos' },
  { id: '6', title: 'Helplines in the match' },
  { id: '7', title: 'Full time' },
];

const F = {
  dialog: 'src/features/play/season3/GameDialog.tsx',
  card: 'src/features/play/season3/Season3Card.tsx',
  picker: 'src/features/play-redesign/helplines/HelplinePicker.tsx',
  draft: 'src/features/zone-match/ZoneMatchDraft.tsx',
  shop: 'src/features/play-redesign/helplines/GameShops.tsx',
  pack: 'src/features/play-redesign/helplines/HelplineStore.tsx',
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
  helplineLab: 'src/features/play-redesign/helplines/HelplineLab.tsx',
};

// ── Match scripts (the real engine, played with fixed clocks) ───────────────

type Build = (b: MatchBuilder) => MatchBuilder;

/** Your attack from `zone`, the question open. */
const openQuestion = (zone: 'own' | 'centre' | 'opponent' = 'centre', kickoff: 'player' | 'opponent' = 'player'): Build => (b) =>
  b.intro(kickoff).patch((s) => ({ possession: { attacker: s.possession.attacker, zone } })).pick();

/** Both answer, the reveal (frame 0), then the result (frame at 3 s). */
const outcome = (you: boolean, them: boolean, zone: 'own' | 'centre' | 'opponent' = 'centre', kickoff: 'player' | 'opponent' = 'player'): Build => (b) =>
  openQuestion(zone, kickoff)(b).wait(2500).answer('player', you).wait(800).answer('opponent', them).wait(600).advance().start().wait(MCQ_REVEAL_MS).advance().snap();

/** Both right → the number question. */
const toNumber: Build = (b) => openQuestion()(b).wait(2500).answer('player', true).wait(800).answer('opponent', true).wait(600).advance().wait(MCQ_REVEAL_MS).advance();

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
  b.wait(1200).answer(first, firstRight).wait(1500).answer(second, secondRight).wait(600).advance();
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

const chips = { allowed: cardsForPicks(['fifty', 'swap', 'fog']) };

/** Round `round` (0-based), level at `score`–`score`, you attacking from `zone`, the categories used so far set aside. */
const atRound = (round: number, score: number, zone: 'own' | 'centre' | 'opponent' = 'centre'): Build => (b) => {
  b.intro('player');
  const ids = (s: MatchState, side: 'player' | 'opponent') => s.categories[side].slice(0, 4).map((c) => c.id);
  return b.patch((s) => ({ round, score: { player: score, opponent: score }, possession: { attacker: 'player', zone }, usedCategories: { player: ids(s, 'player'), opponent: ids(s, 'opponent') } })).pick();
};

// ── Steps ────────────────────────────────────────────────────────────────────

function room(props: Omit<Parameters<typeof RoomScene>[0], 'as'>) {
  return function renderRoom(as: As) {
    return <RoomScene as={as} {...props} />;
  };
}

const ENTRY: StoryStep[] = [
  { id: 'play-card', chapter: '1', title: 'Play page · Kick Off card', status: 'live', file: F.card,
    caption: 'The Kick Off card on /play (Season 3 page). Tap it: the Clean card dialog opens (tap the card here to try).',
    render: () => <PlayCardScene /> },
  { id: 'dialog-guest', chapter: '1', title: 'Dialog · guest', status: 'live', file: F.dialog,
    caption: 'Signed out: the rank strip says how to get a rank. "Find opponent" sends a guest to /ranked2 only when guest lobbies are on; otherwise the sign-in prompt.',
    render: () => <DialogScene rank="guest" /> },
  { id: 'dialog-unplaced', chapter: '1', title: 'Dialog · placement matches left', status: 'live', file: F.dialog,
    caption: 'A member still in placement: "N placement matches left". Fixture profile (1 of 3 played).',
    render: () => <DialogScene rank="unplaced" /> },
  { id: 'dialog-placed', chapter: '1', title: 'Dialog · placed (tier, RP, world rank)', status: 'live', file: F.dialog,
    caption: 'A placed member: tier, RP bar to the next tier, world position. "Find opponent" → /ranked2.',
    render: () => <DialogScene rank="placed" /> },
];

const PICK: StoryStep[] = [
  { id: 'pick-empty', chapter: '2', title: 'Helplines · empty slots', status: 'live', file: F.picker,
    caption: '/ranked2 (Season 3 flag; the categories are drafted later, in the match): three empty slots, your bag below with counts. Tap a helpline to slot it; "Auto" fills at random. The bag is your account’s (server locker); a guest sees "Sign in to use helplines" and plays without.',
    render: () => <PickerScene owned={BAG_SOME} picked={[]} /> },
  { id: 'pick-three', chapter: '2', title: 'Three picked', status: 'live', file: F.picker,
    caption: 'Slots full: the picks fly up into the hexes, the others dim, "Find match" pulses. Tap a slot to take one out.',
    render: () => <PickerScene owned={BAG_SOME} picked={['fifty', 'swap', 'fog']} /> },
  { id: 'pick-nudge', chapter: '2', title: 'Full · shake nudge', status: 'live', file: F.picker,
    caption: 'Tapping a 4th helpline while full shakes the slots and says "All 3 slots are full — tap one to swap it out" (tapped for you at 0.9 s and 2.5 s).',
    render: () => <PickerScene owned={BAG_SOME} picked={['fifty', 'swap', 'fog']} />,
    clicks: [{ at: 900, target: '[data-helpline-card="fans"]' }, { at: 2500, target: '[data-helpline-card="noise"]' }], loop: 5000 },
  { id: 'pick-get', chapter: '2', title: "A helpline you don't own · Get", status: 'live', file: F.picker,
    caption: 'None in your bag: greyed, locked, "Get · price". Get opens the Kick Off shop sheet (next step).',
    render: () => <PickerScene owned={BAG_SOME} picked={['fifty']} /> },
  { id: 'pick-shop', chapter: '2', title: 'Shop sheet', status: 'live', file: F.shop,
    caption: 'The Kick Off game shop over the picker: your bag, 8 single helplines, 4 packs. In the match flow: real coins and products from the server, a pack opens once the server granted it (this storyboard scene runs on browser test coins, never your account’s).',
    render: () => <PickerScene owned={BAG_SOME} picked={['fifty']} shop /> },
  { id: 'pick-confirm', chapter: '2', title: 'Purchase confirm', status: 'live', file: 'src/features/store/components/PurchaseConfirmModal.tsx',
    caption: 'Tapping a price opens the store\'s purchase confirm (tapped for you). Not confirmed here — confirming would spend your browser test coins.',
    render: () => <PickerScene owned={BAG_SOME} picked={['fifty']} shop />,
    clicks: [{ at: 1200, target: '[data-game-shop-sheet] section button' }] },
  { id: 'pick-pack', chapter: '2', title: 'Pack opening', status: 'live', file: F.pack,
    caption: 'After buying a pack: it floats, tears open with a flash, the helplines flip out one by one, "Added to your bag" (tapped open at 1.2 s).',
    render: () => <PackScene />, clicks: [{ at: 1200, target: '[data-pack-opening] button' }], loop: 9000 },
  { id: 'pick-none', chapter: '2', title: 'Play without helplines', status: 'live', file: F.picker,
    caption: 'Empty bag: every helpline says "Get", the button reads "Play without helplines" and the search starts with none.',
    render: () => <PickerScene owned={BAG_EMPTY} picked={[]} /> },
];

const SEARCH: StoryStep[] = [
  { id: 'search-none', chapter: '3', title: 'Searching · no helplines', status: 'live', file: F.search,
    caption: 'The 3D stadium search: your card bottom-left with empty slots, the "?" card being scanned, the big screen counts up, Cancel. Server pairs you (human or the bot after 10–20 s).',
    render: () => <SearchScene helplines={[]} /> },
  { id: 'search-three', chapter: '3', title: 'Searching · 3 helplines', status: 'live', file: F.search,
    caption: 'Your three picks sit in the card\'s slots; every 4 s the player acts the next one out and its tip shows under the cards.',
    render: () => <SearchScene helplines={['fifty', 'swap', 'fog']} /> },
  ...HELPLINE_DEFS.map((h): StoryStep => ({
    id: `search-act-${h.id}`, chapter: '3', title: `Search card acts out · ${h.name}`, status: 'live', file: `${F.search} · zoneMatch.picks REACTION_FOR_HELPLINE`,
    caption: `${h.name} alone in the card, so it acts every 4 s (first at 0.5 s): the move borrowed from a playstyle reaction, its art on the card, tip "${h.what}".`,
    render: () => <SearchScene helplines={[h.id]} />,
  })),
  { id: 'search-found', chapter: '3', title: 'Opponent found → VS', status: 'prototype', file: F.search,
    caption: 'Found (1.5 s in): lights up, the stand spells VS <name>, the camera swoops, the "?" flips into the rival\'s card, VS. The live queue hands its stadium to /sala/<id> on "matched", and the room plays this as its showdown (4.3).',
    render: () => <SearchScene helplines={['fifty', 'swap', 'fog']} found />, loop: 9000 },
  { id: 'search-vs-helplines', chapter: '3', title: "VS · the rival's helplines on their card", status: 'missing', file: F.search,
    caption: "Designed: at the VS the rival's card shows their 3 picks, as yours does. Not built — the server never sends the rival's picks, so their slots stay empty (shown: the closest real screen).",
    render: () => <SearchScene helplines={['fifty', 'swap', 'fog']} found />, loop: 9000 },
];

/** The nth card of the draft's pool grid. */
const card = (i: number) => `[data-zm-draft-card]:nth-child(${i + 1})`;

const DRAFT: StoryStep[] = [
  { id: 'draft-ban', chapter: '4', title: 'Draft · ban one category', status: 'live', file: F.draft, dual: true,
    caption: 'Right after the VS: the 14-category pool (the local pool\'s real categories, read at runtime), each card with "You %" and "Rival %" ("—" under 5 answers) and badges on your best and their best. On top, the steps (1 Ban › 2 Pick) and one banner that always says whose move it is and what to do — red "Tap one category to ban it" here, blue on your pick, a dim "<rival> is picking…" while you wait. Under it one slim band: your hand and theirs (5 empty slots each, counts) with the 8 s ring between them (desktop) or beside them (phone, where the band stays stuck to the top while the pool scrolls). Both ban at once, 8 s (after a 0.8 s lead-in); the dots show the snake order of the picks to come. The pool fills a desktop (7 big cards a row from 1280 px; a taken card names its taker) and the whole draft fits one 1440×900 screen.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').start()} freezeAt={2500} /> },
  { id: 'draft-ban-tap', chapter: '4', title: 'Draft · tap a card → banned at once', status: 'live', file: F.draft, dual: true,
    caption: 'No confirm (owner 11-27): a tap bans, like a pick. The card shrinks under the finger, its ring turns red and the ✕ flies in at once (optimistic; tapped for you at 1.2 s, in both panes); the other cards lock. A ban the server refuses, or one whose answer never came, re-opens the cards (a tap then retries that same ban). Nothing is shown to the rival but that you have banned.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').start()} freezeAt={2500} />, clicks: [{ at: 1200, target: card(2) }] },
  { id: 'draft-ban-waiting', chapter: '4', title: 'Draft · you banned, rival still banning', status: 'live', file: F.draft, dual: true,
    caption: 'Your ✕ is on your card; the banner says "Your ban is in · Waiting for <rival> to ban". Their screen (right): only "<you> has banned" — your choice stays hidden (the server swaps it for a placeholder) until both are in or the clock ends.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').wait(1500).ban('player', 2).start()} freezeAt={1500} /> },
  { id: 'draft-ban-reveal', chapter: '4', title: 'Draft · both bans revealed', status: 'live', file: F.draft, dual: true,
    caption: 'Both in: the ✕ stamps land on both banned cards ("Your ban" / "Their ban"; the same card twice removes just one), 2.8 s, then the picks start.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').wait(1500).ban('player', 2).start().wait(1200).ban('opponent', 5).snap()} />, loop: 5000 },
  { id: 'draft-pick-yours', chapter: '4', title: 'Draft · your pick', status: 'live', file: F.draft, dual: true,
    caption: 'Snake order A B B A A B B A A B, the first picker drawn at random. Your turn: your row glows blue, the 8 s ring runs, a tap takes the card at once. Their screen: "<you> is picking…", their cards locked.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').bans().start()} freezeAt={3000} /> },
  { id: 'draft-picks-fly', chapter: '4', title: 'Draft · picks fly to the taker\'s row', status: 'live', file: F.draft, dual: true,
    caption: 'Six picks, one every 2.6 s: each card flies from the grid into its taker\'s next slot in the hands band (art + one-line name) with a yellow burst; the taker\'s row glows in their colour on their turn. The grid keeps a dim "Taken" in its place, so cards never move. A taken category is gone for the other side.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').bans().start().draftPicks(6, true)} />, loop: 17000 },
  { id: 'draft-pick-again', chapter: '4', title: 'Draft · "You pick again"', status: 'live', file: F.draft, dual: true,
    caption: 'Snake order gives two picks in a row: after their 2nd and 3rd picks you are told "You pick again" (here you picked 4th and now 5th).',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').bans().draftPicks(4).start()} freezeAt={3000} /> },
  { id: 'draft-auto', chapter: '4', title: 'Draft · time runs out → auto-pick', status: 'live', file: F.draft, dual: true,
    caption: 'Your clock runs out (at 2.5 s here): the server takes your best open category by your record (else one at random), the slot says "Auto" and an orange "Time\'s up — picked for you" shows. A silent ban is made the same way: the rival\'s best category by their record.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').bans().wait(DRAFT_TURN_MS - 1700).start().wait(2500).advance().snap()} />, loop: 7000 },
  { id: 'draft-done', chapter: '4', title: 'Draft · complete', status: 'live', file: F.draft, dual: true,
    caption: 'The 10th pick lands: both rows full, "Draft complete"; 1.5 s later the categories reveal.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').bans().draftPicks(10).start()} /> },
];

const INTRO: StoryStep[] = [
  { id: 'room-connecting', chapter: '4', title: 'Room · connecting', status: 'live', file: F.shell,
    caption: 'Season 3, straight from the search: the room\'s first paint is already the search\'s stadium (same camera drift, same "???" silhouette, your card with your helplines, stands as full as they got — handed over in memory), the rally carrying on, a small "Connecting…" pill at the foot. Retry/Exit only once stuck, in a panel over the scene. A reload, or flag off: the plain spinner page.',
    render: room({ connecting: true }) },
  { id: 'room-gate', chapter: '4', title: 'Room · ready gate', status: 'live', file: F.shell, dual: true,
    caption: 'Season 3: the same stadium scene carries on (no page change, no dimmed "Joining…" card): your card and the "???" keep rallying, the big screen reads "<you> vs ???", and only a small pill at the foot says "Opponent joining…" or "Ready" with the 20 s gate ring; Leave sits where Cancel was. Usually gone in well under a second (both seats ready → the showdown). Flag off: the shared word-game gate.',
    render: room({ status: 'ready', gate: [true, false] }) },
  { id: 'showdown', chapter: '4', title: 'Kick-off showdown (VS)', status: 'live', file: `${F.search} · StadiumVersus`, dual: true,
    caption: 'Season 3: the showdown is 3 s (SHOWDOWN_MS) and the gate\'s own scene plays it — one mounted 3D stadium from the first paint to here: floodlights flare, the camera swoops, the "???" flips into the opponent\'s card (name, avatar, form, club crest; their helplines too once the view carries them), then at 1.1 s both cards fly in big (side by side on desktop, stacked on phones: you on top) with the VS burst. The draft then fades in under it (0.5 s). Flag off: the old ShowdownScreen for the 3 s.',
    render: room({ build: (b) => b.intro('player', 'showdown').start() }), loop: 6500 },
  ...DRAFT,
  { id: 'categories-chosen', chapter: '4', title: 'Categories reveal · chosen by each player', status: 'live', file: F.categories, dual: true,
    caption: 'After the draft (engine v4): each side\'s five, in pick order, flip in under "Chosen by each player" with "Draft complete"; then the coin toss. Each seat sees its five on the left.',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.draftIntro('player').bans().drafted().start()} />, loop: 7000 },
  { id: 'categories', chapter: '4', title: 'Categories reveal · random deal (small pool)', status: 'live', file: F.categories, dual: true,
    caption: 'Only when the pool has fewer than 12 draftable categories (30+ questions each), or a version-2 match: five random categories each flip in (5 s), "Dealing…".',
    render: (as) => <PoolRoomScene as={as} build={(b) => b.intro('player', 'categories').start()} />, loop: 7000 },
  { id: 'coin-call', chapter: '4', title: 'Coin toss · flip it', status: 'live', file: F.coin, dual: true,
    caption: 'Centre circle under the floodlights, both captains on it. Each seat has a side: home (seat 0) heads (ball), away tails (cup). 3 s on the ring to tap Flip, else it flips itself; it lands on the kicker-off\'s side, then a 3-2-1.',
    render: room({ build: (b) => b.intro('player', 'lineup').start() }), loop: 9500 },
  { id: 'coin-you', chapter: '4', title: 'Coin toss · you kick off', status: 'live', file: F.coin, dual: true,
    caption: 'Both seats tap Flip at 1 s. Both coins land heads (your side): "You kick off" here, "Tano Nube kicks off" on theirs — the same face on both screens.',
    render: room({ build: (b) => b.intro('player', 'lineup').start() }), loop: 9500, clicks: [{ at: 1000, target: '[data-zm-coin-flip]' }] },
  { id: 'coin-them', chapter: '4', title: 'Coin toss · they kick off', status: 'live', file: F.coin, dual: true,
    caption: 'The other result: both coins land tails (the rival\'s side) and the rival kicks off (Flip tapped at 1 s).',
    render: room({ build: (b) => b.intro('opponent', 'lineup').start() }), loop: 9500, clicks: [{ at: 1000, target: '[data-zm-coin-flip]' }] },
];

const FLOW: StoryStep[] = [
  { id: 'attack-pick', chapter: '5', title: 'Attack starts · pick a category', status: 'live', file: `${F.stage} (CategoryPick)`, dual: true,
    caption: 'Your attack: tap one of your unused categories (8 s, else one is picked). Their screen: "<you> is choosing" — the same moment from their side (their attack looks like this for you).',
    render: room({ build: (b) => b.intro('player').start(), freezeAt: 2000 }) },
  { id: 'question-open', chapter: '5', title: 'Question open', status: 'live', file: `${F.stage} (McqPanel)`, dual: true,
    caption: 'The 3D duel behind, the question sheet over it: round + category, 4 answers, the 12 s clock, helpline chips under it (coin prices). Both get the same question.',
    render: room({ build: (b) => openQuestion()(b).start(), freezeAt: 2500, wallet: chips }) },
  { id: 'you-answered', chapter: '5', title: 'You answered right · ✓ at once', status: 'live', file: `${F.stage} (McqPanel)`, dual: true,
    caption: 'The tap shows at once as locked (your "You" tag); a round-trip later the server\'s view says whether it was right (`mcq.mine`, owner 11-27): your answer turns green with "You ✓", pops, the right-answer sound plays and the phone buzzes; "Right! · waiting for <rival>". Their screen only shows that you have answered — not what, not whether it was right.',
    render: room({ build: (b) => openQuestion()(b).wait(1500).start().wait(1200).answer('player', true).snap(), wallet: chips }), loop: 6000 },
  { id: 'you-answered-wrong', chapter: '5', title: 'You answered wrong · ✗ at once', status: 'live', file: `${F.stage} (McqPanel)`, dual: true,
    caption: 'Wrong: your answer turns red with "You ✗" and shakes, the wrong-answer sound and a double buzz; "Wrong · waiting for <rival>". The right answer is NOT shown yet — the server keeps it (and their answer and result) until the reveal, when the green answer and both tags appear as before.',
    render: room({ build: (b) => openQuestion()(b).wait(1500).start().wait(1200).answer('player', false).snap(), wallet: chips }), loop: 6000 },
  { id: 'second-ball-room', chapter: '5', title: 'Second Ball · wrong at once → retry', status: 'live', file: `${F.stage} (McqPanel)`, dual: true,
    caption: 'With Second Ball in play the first wrong tap shakes red at once ("Second Ball · wrong · one more try") and stays struck; the retry (right here, at 2.6 s) locks with its own ✓. The rival\'s view does not change. Second Ball is a card of the old loadouts (today\'s helplines are 50/50, Swap, Fog), so only a match stored before helplines meets it.',
    render: room({ build: (b) => openQuestion()(b).patch((s) => ({ played: { ...s.played, player: ['second-ball'] } })).wait(1500).start().wait(1000).answer('player', false).snap().wait(1600).answer('player', true).snap(), wallet: chips }), loop: 7000 },
  { id: 'they-answered', chapter: '5', title: 'Opponent answered first', status: 'live', file: `${F.stage} (McqPanel)`, dual: true,
    caption: 'They lock first: you see "answered" by their name, the rival\'s side sees their own locked pick.',
    render: room({ build: (b) => openQuestion()(b).wait(2000).answer('opponent', false).start(), freezeAt: 0, wallet: chips }) },
  { id: 'out-advance', chapter: '5', title: 'Reveal → you right, they wrong · advance', status: 'live', file: `${F.stage} (ResultOverlay)`, dual: true,
    caption: 'Reveal (3 s: both picks shown), then the result: the attacker dribbles past and moves one zone forward; the reason arrow along the pitch.',
    render: room({ build: outcome(true, false) }), loop: 9000 },
  { id: 'out-goal', chapter: '5', title: 'Shot · you right, they wrong · GOAL', status: 'live', file: `${F.stage} · ZoneMatch3D`, dual: true,
    caption: 'From their half a win is a goal: strike, flight, net, celebration, score +1. The rival sees the same goal conceded.',
    render: room({ build: outcome(true, false, 'opponent') }), loop: 11000 },
  { id: 'out-conceded', chapter: '5', title: 'Their shot · they score', status: 'live', file: `${F.stage} · ZoneMatch3D`, dual: true,
    caption: 'Their attack in your half, they right and you wrong: you concede.',
    render: room({ build: outcome(false, true, 'opponent', 'opponent') }), loop: 11000 },
  { id: 'out-steal', chapter: '5', title: 'You wrong, they right · clean steal', status: 'live', file: `${F.stage} (ResultOverlay)`, dual: true,
    caption: 'The defender wins it clean and carries it one zone forward: turnover, their attack next round.',
    render: room({ build: outcome(false, true) }), loop: 9000 },
  { id: 'out-stolen-goal', chapter: '5', title: 'Steal near your goal · stolen goal', status: 'live', file: `${F.stage} · ZoneMatch3D`, dual: true,
    caption: 'Attacking from your own half, you miss and they are right: they steal it and score at once (6 s).',
    render: room({ build: outcome(false, true, 'own') }), loop: 12000 },
  { id: 'out-both-wrong', chapter: '5', title: 'Both wrong · loose ball', status: 'live', file: `${F.stage} (ResultOverlay)`, dual: true,
    caption: 'Nobody right: the ball squirts loose and changes hands where it was lost.',
    render: room({ build: outcome(false, false) }), loop: 9000 },
  { id: 'out-shot-stopped', chapter: '5', title: 'Shot · you wrong, they right · stopped', status: 'live', file: `${F.stage} · ZoneMatch3D`, dual: true,
    caption: 'Your shot, but the keeper is right and you are not: they win it and break.',
    render: room({ build: outcome(false, true, 'opponent') }), loop: 9000 },
  { id: 'out-parry', chapter: '5', title: 'Shot · both wrong · parry', status: 'live', file: `${F.stage} · ZoneMatch3D`, dual: true,
    caption: 'Both wrong on a shot: the keeper parries, the ball changes hands.',
    render: room({ build: outcome(false, false, 'opponent') }), loop: 9000 },
  { id: 'number-open', chapter: '5', title: 'Both right → number question', status: 'live', file: `${F.stage} (NumericPanel)`, dual: true,
    caption: 'Both right: bullet time, a number question (15 s), closest guess wins. You type 85 at 2.5 s, they 70 at 4 s.',
    render: room({ build: (b) => toNumber(b).start().wait(2500).guess('player', 85).snap().wait(1500).guess('opponent', 70).snap(), freezeAt: 2000 }) },
  { id: 'number-sky', chapter: '5', title: 'Number reveal · sky shot', status: 'live', file: F.sky, dual: true,
    caption: 'Both kick a ball up the number scale; the closer one wins the duel, then the result (here you were closer: advance).',
    render: room({ build: (b) => toNumber(b).wait(2500).guess('player', 85).wait(1500).guess('opponent', 70).wait(600).advance().start().wait(6000).advance().snap() }), loop: 12000 },
  { id: 'hud-late', chapter: '5', title: 'HUD · score, round, attacks left', status: 'live', file: `${F.hand} (AttackCounter) · PossessionMatchViewport`, dual: true,
    caption: 'Round 9 of 10, 1–2: balls under each score count the attacks left; yours says "Last attack". No half-time — one continuous 10-round match.',
    render: room({ build: (b) => lateMatch(b).start(), freezeAt: 1500, wallet: chips }) },
  { id: 'idle-warning', chapter: '5', title: 'Idle-forfeit warning', status: 'live', file: F.room,
    caption: 'Silent for a long time: an orange banner counts down the last 45 s before the server forfeits you (shown here at 40 s).',
    render: room({ build: (b) => openQuestion()(b).start(), freezeAt: 0, idleForfeitIn: 40 }) },
  { id: 'shootout-intro', chapter: '5', title: 'Level at full time → penalties', status: 'live', file: F.shootout, dual: true,
    caption: 'Level after 10 rounds: the shootout countdown (3.6 s), then each kick is a question both answer.',
    render: room({ build: (b) => b.shootout('player').start().wait(SHOOTOUT_INTRO_MS).advance().snap() }), loop: 9000 },
  { id: 'shootout-goal', chapter: '5', title: 'Penalty · scored', status: 'live', file: F.shootout, dual: true,
    caption: 'You shoot: you right, they wrong → the points bar battle, then the kick goes in.',
    render: room({ build: (b) => kick(shootoutAt(b).start(), true, false, false, true) }), loop: 13000 },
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
  'save', 'parry', 'jog-up', 'jog-up-far', 'jog-back', 'idle-own', 'idle-centre', 'idle-shot', 'bullet', 'sky-attacker', 'sky-defender',
  'card-fifty-fifty', 'card-substitution', 'card-fog', 'q-right', 'q-wrong', 'q-fifty', 'q-substitution', 'q-fog', 'q-number',
];

const CATALOGUE: StoryStep[] = LAB_IDS.map((id) => LAB_ENTRIES.find((e) => e.id === id)).filter((e) => e !== undefined).map((e) => ({
  id: `lab-${e.id}`, chapter: '5b', title: e.label, status: 'live', file: `${F.lab} · ${e.source}`,
  caption: `${e.about} Plays in the real match (goals cycle shot style and celebration as the goal count rises); isolated in the animation lab — use its timeline, speed and "attack" toggle.`,
  render: () => <LabScene entry={e.id} />,
}));

const HELPLINE_STEPS: StoryStep[] = [
  { id: 'kickoff-picks', chapter: '6', title: 'Kick-off · both players\' helplines flip', status: 'prototype', file: `${F.picker} (KickoffIntro)`, dual: true,
    caption: 'Prototype only: both players slide in and each one\'s 3 picks flip over, "Kick-off!". The picker promises "Your opponent sees your picks at kick-off", but the live room has no such reveal.',
    render: (as) => <KickoffScene as={as} />, loop: 6000 },
  { id: 'chips', chapter: '6', title: 'Helpline chips with coin prices', status: 'live', file: `${F.hand} (LiveCardChips)`,
    caption: 'During the question: one chip per helpline you picked that the engine knows (50/50, Swap, Fog), each with its coin price (100/100/150), charged by the server on use.',
    render: room({ build: (b) => openQuestion()(b).start(), freezeAt: 2500, wallet: chips }) },
  { id: 'hud-picks', chapter: '6', title: "HUD badges · each side's own picks", status: 'missing', file: `${F.hand} (HudLoadouts)`, dual: true,
    caption: "Designed (the picker says \"Your opponent sees your picks at kick-off\"): the badges under each score = that player's picks. Not built — the room deck is the same 50/50 · Swap · Fog for everyone; only your own chips are filtered, in the browser (shown: you picked 50/50 + Fog).",
    render: room({ build: (b) => openQuestion()(b).start(), freezeAt: 2500, wallet: { allowed: cardsForPicks(['fifty', 'fog']) } }) },
  { id: 'chips-armed', chapter: '6', title: 'Tap → confirm', status: 'live', file: `${F.hand} (LiveCardChips)`,
    caption: 'Tapping a chip arms it: "Use 50/50 for 100?" with Play / ✕ (tapped for you at 0.8 s).',
    render: room({ build: (b) => openQuestion()(b).start(), freezeAt: 2500, wallet: chips }), clicks: [{ at: 800, target: '[data-zm-live-chip="fifty-fifty"]' }] },
  { id: 'use-fifty', chapter: '6', title: '50/50 · you · opponent', status: 'live', file: `${F.stage} (McqPanel · CardMoments)`, dual: true,
    caption: 'You play 50/50 at 1.5 s: two wrong answers grey out, then go; the chip and your HUD badge turn used. Their screen: a toast "<you> · 50/50" and your badge ticked — their answers are untouched.',
    render: room({ build: (b) => openQuestion()(b).wait(1500).start().wait(1500).live('player', 'fifty-fifty').snap(), freezeAt: 4000, wallet: chips }), loop: 7000 },
  { id: 'use-swap', chapter: '6', title: 'Swap Question · you · opponent', status: 'live', file: `${F.stage} (McqPanel · CardMoments)`, dual: true,
    caption: 'You swap at 1.5 s: a new question flips in for BOTH of you, same clock. Their screen: the toast and the new question.',
    render: room({ build: (b) => openQuestion()(b).wait(1500).start().wait(1500).live('player', 'substitution').snap(), freezeAt: 4000, wallet: chips }), loop: 7000 },
  { id: 'use-fog', chapter: '6', title: 'Fog · you · opponent', status: 'live', file: `${F.fog} · ${F.stage}`, dual: true,
    caption: 'You fog them at 1.5 s: your screen shows the toast only; THEIR answers are fogged until they swipe them clear (try it in the right pane).',
    render: room({ build: (b) => openQuestion()(b).wait(1500).start().wait(1500).live('player', 'fog').snap(), freezeAt: 4000, wallet: chips }), loop: 9000 },
  { id: 'fog-late', chapter: '6', title: 'Fog after they answered', status: 'live', file: `${F.hand} (LiveCardChips)`, dual: true,
    caption: 'Once the rival has answered, the Fog chip disappears (it would be wasted); the server also refuses it ("rejected").',
    render: room({ build: (b) => openQuestion()(b).wait(1500).answer('opponent', true).start(), freezeAt: 0, wallet: chips }) },
  { id: 'no-coins', chapter: '6', title: 'Not enough coins', status: 'live', file: `${F.hand} · ${F.room}`,
    caption: '50 coins: the chips are disabled with "Not enough coins"; a refused tap also shows the red banner (server error insufficient_coins).',
    render: room({ build: (b) => openQuestion()(b).start(), freezeAt: 2500, wallet: { ...chips, coins: 50 }, error: 'insufficient_coins' }) },
  { id: 'guest-chips', chapter: '6', title: 'Guest · sign in for helplines', status: 'live', file: F.hand,
    caption: 'A guest has no coins: the chips are disabled and say to sign in to use helplines.',
    render: room({ build: (b) => openQuestion()(b).start(), freezeAt: 2500, wallet: { ...chips, coins: 0, guest: true } }) },
  { id: 'picks-not-in-engine', chapter: '6', title: 'Picked Ask the Fans + Crowd Noise + Fog (v5)', status: 'live', file: `${F.room} · ${F.hand} (LiveCardChips)`,
    caption: 'A v5 match: your tray is exactly your three picks (no coin prices), a used one stays greyed; the HUD shows both seats\' picks from the coin toss on. A v4 match (an older tab in the pair) still deals 50/50, Swap and Fog for coins.',
    render: room({ build: (b) => openQuestion()(b).patch(() => ({ items: true, deck: { player: ['ask-the-fans', 'crowd-noise', 'fog'], opponent: ['freeze-frame', 'shuffle-press'] } })).start(), freezeAt: 2500, items: true }) },
  // Season 3 items (engine v5): the five new helplines in a real match — each seat plays its own picks, used up from
  // its bag on the server (no coins).
  ...(['fans', 'freeze', 'second', 'noise', 'shuffle'] as HelplineId[]).map((id): StoryStep => {
    const h = HELPLINE_DEFS.find((d) => d.id === id)!;
    const card = ITEM_HELPLINE_CARD[id];
    const items = (b: MatchBuilder) => b.patch(() => ({ items: true, shuffleNext: { player: false, opponent: false }, deck: { player: [card, 'fifty-fifty', 'fog'], opponent: ['fifty-fifty'] } }));
    const what: Record<string, string> = {
      fans: 'You: the fan poll under the answers (right answer on top about 7 times in 10, never certain). Opponent: nothing — the poll is never in their view.',
      freeze: 'You: "+5 s on your clock", your timer runs 5 s longer. Opponent: their own clock unchanged.',
      second: 'You answer wrong at 3.4 s → "Second Ball · wrong · one more try", right at 5.2 s. Opponent: nothing until the reveal.',
      noise: 'Opponent: their answers\' text shakes and blurs for 3 s ("Crowd noise!"); the buttons stay put. Refused once they have answered.',
      shuffle: 'Lands on the opponent\'s NEXT question: its answers come in a new order from the first paint (a staggered fade-in), never moving after; every tap, 50/50 and the reveal map through it. Shown here on that next question.',
    };
    const build = id === 'shuffle'
      ? (b: MatchBuilder) => items(openQuestion()(b)).patch((s) => ({ mcq: s.mcq ? { ...s.mcq, order: { player: null, opponent: [2, 0, 3, 1] } } : s.mcq })).start()
      : id === 'second'
        ? (b: MatchBuilder) => items(openQuestion()(b)).wait(1500).start().wait(1500).live('player', card).snap().wait(400).answer('player', false).snap().wait(1800).answer('player', true).snap()
        : (b: MatchBuilder) => items(openQuestion()(b)).wait(1500).start().wait(1500).live('player', card).snap();
    return {
      id: `items-use-${id}`, chapter: '6', title: `${h.name} · you · opponent`, status: 'live', file: `${F.stage} (McqPanel) · engine v5`, dual: true,
      caption: `${h.name} in a v5 match: ${what[id]}`,
      render: room({ build, items: true, freezeAt: id === 'shuffle' ? 2500 : 4500 }), loop: id === 'second' ? 8000 : 7000,
    };
  }),
];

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
    render: crowd({ build: (b) => openQuestion('opponent')(b).start(), freezeAt: 9000, wallet: chips }), loop: 12000 },
  { id: 'crowd-streak', chapter: '5c', title: '3 right in a row · thunderclap', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "Your third right answer in a row (6th, 9th…): at the reveal your end does the Viking thunderclap (arms up on the beat, 3.4 s). Same for the rival's end on their streak.",
    render: crowd({ build: (b) => b.intro('player').patch({ answerLog: { player: ['correct', 'correct'], opponent: ['wrong', 'correct'] } }).patch((s) => ({ possession: { attacker: s.possession.attacker, zone: 'centre' } })).pick().wait(2500).start().wait(1500).answer('player', true).wait(800).answer('opponent', false).wait(600).advance().snap().wait(MCQ_REVEAL_MS).advance().snap() }), loop: 12000 },
  { id: 'crowd-jeer', chapter: '5c', title: 'Helpline against you · whistles', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "The rival plays a helpline (50/50 here, at 1.5 s): your end whistles — fingers in mouths, fists shaken (2.6 s). Visual only, no sound yet.",
    render: crowd({ build: (b) => openQuestion()(b).wait(1500).start().wait(1500).live('opponent', 'fifty-fifty').snap(), freezeAt: 6000, wallet: chips }), loop: 8000 },
  { id: 'crowd-last-round', chapter: '5c', title: 'Last round · phone lights', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "Round 9 ends (both wrong, ≈12 s in) and the last round starts level: phone lights come on round the bowl and sway, the crowd dims so they read; they stay on through the round while it is level (6 s otherwise).",
    render: crowd({ build: (b) => atRound(8, 1)(b).start().wait(1500).duel(false, false).snap().wait(OUTCOME_MS).advance().snap() }), loop: 24000 },
  { id: 'crowd-last-round-tifo', chapter: '5c', title: 'Last round · your tifo, then lights', status: 'prototype', file: CROWD_FILE, dual: true,
    caption: "With a tifo equipped (Lions' Cup here) the last round opens with it on the far stand and a wide shot, then the phone lights.",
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

export const STEPS: StoryStep[] = [...ENTRY, ...PICK, ...SEARCH, ...INTRO, ...FLOW, ...CATALOGUE, ...CROWD, ...HELPLINE_STEPS, ...FULL_TIME];

/** "4.3"-style number of a step within its chapter. */
export function stepNumber(step: StoryStep): string {
  const inChapter = STEPS.filter((s) => s.chapter === step.chapter);
  return `${step.chapter}.${inChapter.indexOf(step) + 1}`;
}
