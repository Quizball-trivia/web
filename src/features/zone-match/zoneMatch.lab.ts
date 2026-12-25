/**
 * The dev animation lab's catalog (/dev/zone-match/lab): every animation the zone match plays, one entry each, built
 * from the real rules (resolveBattle), the real outcome scripts (buildScript) and the real card effects (CardFx) — so
 * whatever is tweaked in the lab is what the match shows. Pure: no React, no DOM.
 */

import type { GameQuestion } from '@/lib/domain';
import type { SampleNumericQuestion } from '@/features/numeric-question/sampleNumericQuestions';
import { IDLE, MCQ_MS, MCQ_READ_MS, NUMERIC_MS, type MatchState } from './zoneMatch.machine';
import { otherZoneSide, resolveBattle, type AttackZone, type BattleMods, type BattleOutcome, type Possession, type ZoneSide } from './zoneMatch.rules';
import { CELEBRATION_LIST } from './zoneMatch.celebrations';
import { DARK_ARTS } from './dark-arts/scenes';
import { BIN_DAY } from './zoneMatch3d.bin';
import { keeperSave, kneeSlideMove, slideTackleMove, tackledMove, type ReactionFrame, type SaveKind } from './ZoneMatchFutReactions';
import { CELEBRATIONS, DRIBBLE_STYLES, GOAL_STYLES, LOOSE_STYLES, SAVE_STYLES, TACKLE_STYLES, buildScript, realTime, type DirectorInput, type DirectorMode } from './zoneMatch3d.director';
import { BOX_MISSES } from './zoneMatch3d.shots';
import { NO_CARDS, type CardFx, type ResultCard, type ScriptCards } from './zoneMatch3d.fx';
import {
  STAND,
  mixPose,
  backpedalPose,
  celebratePose,
  crouchPose,
  idlePose,
  jockeyPose,
  keeperSetPose,
  runPose,
  stepOverPose,
  strikePose,
  type FullBodyPose,
} from './zoneMatch.fullBody';

export type LabGroup = 'duel' | 'outcome' | 'dribble' | 'goal' | 'save' | 'question' | 'body' | 'celebration';

export const LAB_GROUPS: { id: LabGroup; label: string }[] = [
  { id: 'outcome', label: 'Outcomes' },
  { id: 'dribble', label: 'Dribbles' },
  { id: 'goal', label: 'Shots & goals' },
  { id: 'save', label: 'Saves & misses' },
  { id: 'question', label: 'Questions' },
  { id: 'duel', label: 'Duel & tiebreak' },
  { id: 'body', label: 'Body moves' },
  { id: 'celebration', label: 'Celebrations' },
];

/** A 3D scene: what the director plays, the card effects on top, and how long one run lasts (seconds). */
export interface LabScene {
  mode: DirectorMode;
  /** The duel's spot (idle / bullet / sky), or where an outcome started. */
  from: Possession;
  outcome: BattleOutcome | null;
  seed: number;
  cards: ScriptCards;
  fx: Partial<Omit<CardFx, 'duelNo' | 'moment'>>;
  /** Tiebreak reveal: show the sky-shot overlay, won by this side. */
  sky: ZoneSide | null;
  /** Idle: start at `from`'s spots, then jog to this duel's spots. */
  moveTo?: Possession;
  length: number;
  /** A side's own goal celebration (as DirectorInput's). */
  celebrations?: DirectorInput['celebrations'];
}

export interface LabEntry {
  id: string;
  group: LabGroup;
  label: string;
  /** What to look for, and where the code lives. */
  about: string;
  source: string;
  /** A 3D scene (with the attacker the lab's "attacking" toggle picks), or a body move. */
  scene?: (attacker: ZoneSide) => LabScene;
  body?: {
    pose: (t: number) => FullBodyPose;
    loop: number;
    dribble?: { cycles: number; speed: number };
    gloves?: boolean;
    /** A whole move: the figure's tilt / lift / shift and a ball, not only the legs. */
    frame?: (t: number) => ReactionFrame;
    /** Moving arms and hands (celebrations) instead of the art's raised ones. */
    arms?: boolean;
    /** A caption over him ("SIUUU!"). */
    caption?: (t: number) => { text: string; opacity: number; scale: number } | null;
  };
  /** The question sheet over the scene: the match state `t` ms into the run (the question opened at `openedAt`). */
  question?: { state: (t: number, openedAt: number) => MatchState; length: number };
}

export function emptyFx(duelNo: number): CardFx {
  return {
    duelNo,
    moment: null,
    armband: null,
    goldenBoot: null,
    gloves: { player: false, opponent: false },
    home: null,
    fog: false,
    mud: [],
    dark: null,
    results: [],
    active: [],
    firstTouch: null,
    secondBall: null,
    booked: [],
    tiki: null,
    reason: null,
  };
}

/** A goal or an open-play result holds until the next duel; one run of the lab shows this much of it. */
const HOLD_S = 5.5;
const IDLE_S = 4;

function outcomeScene(zone: AttackZone, winner: 'A' | 'D' | null, mods: BattleMods, extra: Partial<Pick<LabScene, 'seed' | 'fx'>> & { note?: string; results?: (A: ZoneSide, D: ZoneSide) => ResultCard[]; keeperGloves?: boolean; goldenBoot?: boolean } = {}) {
  return (A: ZoneSide): LabScene => {
    const D = otherZoneSide(A);
    const from: Possession = { attacker: A, zone };
    const outcome = resolveBattle(from, winner === 'A' ? A : winner === 'D' ? D : null, mods);
    const cards: ScriptCards = {
      results: extra.results?.(A, D) ?? [],
      note: extra.note ?? null,
      keeperGloves: extra.keeperGloves ?? false,
      goldenBoot: extra.goldenBoot ?? false,
    };
    const seed = extra.seed ?? 0;
    const script = buildScript(from, outcome, seed, cards);
    const end = realTime(script, script.end);
    return { mode: 'outcome', from, outcome, seed, cards, fx: extra.fx ?? {}, sky: null, length: Number.isFinite(end) ? end + 0.8 : HOLD_S };
  };
}

const GOAL_STYLE_LABEL: Record<(typeof GOAL_STYLES)[number], string> = {
  drive: 'Power drive', low: 'Low finish', curl: 'Curler', chip: 'Chip', near: 'Near-post rocket', postIn: 'In off the post', barIn: 'In off the bar', panenka: 'Panenka',
  volley: 'Flick and volley', fingertip: 'Through his fingertips', dummy: 'Fake shot, other corner', round: 'Round the keeper', knuckle: 'Swerving knuckleball',
};
const SAVE_STYLE_LABEL: Record<(typeof SAVE_STYLES)[number], string> = {
  catch: 'Diving catch', tipOver: 'Tipped over the bar', feet: 'Star save with the feet', roundPost: 'Pushed round the post', claim: 'Straight at him, held', smother: 'One-on-one, smothered',
  beat: 'Beaten away', tipPost: 'Tipped onto the post', scorpion: 'Scorpion kick',
};
const MISS_STYLE_LABEL: Record<(typeof BOX_MISSES)[number], string> = { post: 'Off the post', over: 'Over the bar', bar: 'Off the bar', wide: 'Wide', acrossGoal: 'Post, across the line and out', slip: 'Slips as he shoots' };
const DRIBBLE_STYLE_LABEL: Record<(typeof DRIBBLE_STYLES)[number], string> = {
  swerve: 'Round him', nutmeg: 'Nutmeg', stepover: 'Step-overs', roulette: 'Roulette', knock: 'Knock it past, run round', rainbow: 'Rainbow flick', inside: 'Inside him', feint: 'Feint and cut back', sprint: 'Sprint', flick: 'Flick over him', tiki: 'Tiki-taka one-two', longBall: 'Long ball over the top',
};
const LOOSE_STYLE_LABEL: Record<(typeof LOOSE_STYLES)[number], string> = { ricochet: 'Ricochet', fifty: 'Fifty-fifty', heavy: 'Slips, heavy touch' };
const DRIBBLES_LAB: LabEntry[] = DRIBBLE_STYLES.map((style, seed) => ({
  id: `dribble-${style}`, group: 'dribble', label: `Dribble · ${DRIBBLE_STYLE_LABEL[style]}`, about: 'Attacker wins the duel: the duel number picks the move.', source: style === 'swerve' ? 'advanceScript' : `dribble('${style}')`, scene: outcomeScene('centre', 'A', {}, { seed }),
}));
const TACKLE_STYLE_LABEL: Record<(typeof TACKLE_STYLES)[number], string> = { slide: 'Slide tackle', poke: 'Toe-poke', recovery: 'Recovery from behind', intercept: 'Heavy touch cut out', breakaway: 'Slide and break away', longBallCut: 'Long ball cut out' };

const OUTCOMES: LabEntry[] = [
  { id: 'advance-own', group: 'outcome', label: 'Dribble past · own half', about: 'Attacker wins the duel and carries the ball into midfield.', source: 'advanceScript', scene: outcomeScene('own', 'A', {}) },
  { id: 'advance-centre', group: 'outcome', label: 'Dribble past · midfield', about: 'Attacker wins in midfield and reaches the shooting zone.', source: 'advanceScript', scene: outcomeScene('centre', 'A', {}) },
  ...TACKLE_STYLES.map((style, seed): LabEntry => ({
    id: seed === 0 ? 'tackle' : `tackle-${style}`,
    group: 'outcome',
    label: TACKLE_STYLE_LABEL[style],
    about: 'The defender wins the ball: the duel number picks the way.',
    source: seed === 0 ? 'tackleScript' : `standingTackleScript('${style}')`,
    scene: outcomeScene('centre', 'D', {}, { seed }),
  })),
  ...LOOSE_STYLES.map((style, seed): LabEntry => ({
    id: seed === 0 ? 'loose' : `loose-${style}`, group: 'outcome', label: `Loose ball (both wrong) · ${LOOSE_STYLE_LABEL[style]}`, about: 'Both wrong: the ball runs loose and changes sides.', source: seed === 0 ? 'looseBallScript' : `looseBall('${style}')`, scene: outcomeScene('centre', null, {}, { seed }),
  })),
  { id: 'steal-score', group: 'outcome', label: 'Steal and score', about: 'Defender wins it near the attacker’s goal and scores at once.', source: 'stealScoreScript', scene: outcomeScene('own', 'D', { cleanSteal: true }) },
];


/** Bin Day over a few goals, from close in and from range: the beaten player goes in the bin whoever scores. */
const BIN_DAY_GOALS: LabEntry[] = ([['shot', 'opponent', 0], ['round the keeper', 'opponent', 5], ['steal and score', 'own', 0]] as const).map(([how, zone, seed]) => ({
  id: `binday-${seed}-${zone}`,
  group: 'celebration',
  label: `Bin Day · ${how}`,
  about: 'The beaten player is scooped into a wheelie bin and wheeled off.',
  source: 'zoneMatch3d.bin · binDay',
  scene: (A) => ({ ...(zone === 'own' ? outcomeScene(zone, 'D', { cleanSteal: true }, { seed }) : outcomeScene(zone, 'A', {}, { seed }))(A), celebrations: { player: BIN_DAY, opponent: BIN_DAY } }),
}));

/** The Dark Arts, each over two goals: a shot in the box, and a steal and score. */
const DARK_ARTS_LAB: LabEntry[] = Object.keys(DARK_ARTS).flatMap((id) => (['opponent', 'own'] as const).map((zone): LabEntry => ({
  id: `dark-${id}-${zone}`,
  group: 'celebration',
  label: `Dark Arts · ${id} · ${zone === 'own' ? 'steal and score' : 'shot'}`,
  about: 'The scorer and the beaten player in a scene together.',
  source: `dark-arts/scenes · ${id}`,
  scene: (A) => ({ ...(zone === 'own' ? outcomeScene(zone, 'D', { cleanSteal: true }, { seed: 0 }) : outcomeScene(zone, 'A', {}, { seed: 0 }))(A), celebrations: { player: id, opponent: id } }),
})));

const GOALS: LabEntry[] = [
  // Goals count up through a match: the count picks the shot and the celebration.
  ...GOAL_STYLES.map((style, seed): LabEntry => {
    const shot = GOAL_STYLE_LABEL[style];
    const name = CELEBRATIONS[seed % CELEBRATIONS.length];
    const celebration = CELEBRATION_LIST[seed % CELEBRATIONS.length].label;
    return {
      id: `goal-${seed}`,
      group: 'goal',
      label: `Goal ${seed + 1} · ${shot} · ${celebration}`,
      about: `${shot}, then the ${celebration} celebration.`,
      source: `shotScript('goal') · ${name}`,
      scene: outcomeScene('opponent', 'A', {}, { seed }),
    };
  }),
];

const SAVES: LabEntry[] = [
  ...SAVE_STYLES.map((style, seed): LabEntry => ({
    id: seed === 0 ? 'save' : `save-${style}`, group: 'save', label: `Save · ${SAVE_STYLE_LABEL[style]}`, about: 'The keeper wins the duel: the duel number picks the save.', source: seed === 0 ? "shotScript('save')" : `boxShot('${style}')`, scene: outcomeScene('opponent', 'D', {}, { seed }),
  })),
  ...BOX_MISSES.map((style, seed): LabEntry => ({
    id: `miss-${style}`, group: 'save', label: `Miss · ${MISS_STYLE_LABEL[style]}`, about: 'Both wrong on a shot: he misses.', source: `boxShot('${style}')`, scene: outcomeScene('opponent', null, {}, { seed }),
  })),
];

function idleScene(mode: DirectorMode, zone: AttackZone, sky: 'A' | 'D' | null = null) {
  return (A: ZoneSide): LabScene => ({
    mode,
    from: { attacker: A, zone },
    outcome: null,
    seed: 0,
    cards: NO_CARDS,
    fx: {},
   
    sky: sky === 'A' ? A : sky === 'D' ? otherZoneSide(A) : null,
    length: mode === 'sky' ? 6 : IDLE_S,
  });
}

function jogScene(fromZone: AttackZone, toZone: AttackZone) {
  return (A: ZoneSide): LabScene => ({ ...idleScene('idle', fromZone)(A), moveTo: { attacker: A, zone: toZone }, length: 4.5 });
}

const DUEL: LabEntry[] = [
  { id: 'jog-up', group: 'duel', label: 'Jog up the pitch', about: 'Attacker jogs forward to the next duel; the defender drops back facing them (backpedal).', source: "DuelDirector.settle · 'run' / 'backpedal'", scene: jogScene('own', 'centre') },
  { id: 'jog-up-far', group: 'duel', label: 'Jog up two zones', about: 'A longer run: own half to the shot (the defender heads for goal).', source: "DuelDirector.settle · 'run' / 'backpedal'", scene: jogScene('own', 'opponent') },
  { id: 'jog-back', group: 'duel', label: 'Jog back', about: 'Back from the shooting zone to midfield.', source: "DuelDirector.settle · 'run' / 'backpedal'", scene: jogScene('opponent', 'centre') },
  { id: 'idle-own', group: 'duel', label: 'Duel stance · own half', about: 'Attacker on the ball, defender jockeying.', source: 'DuelDirector.settle · duelSpots', scene: idleScene('idle', 'own') },
  { id: 'idle-centre', group: 'duel', label: 'Duel stance · midfield', about: 'The midfield duel spots.', source: 'DuelDirector.settle · duelSpots', scene: idleScene('idle', 'centre') },
  { id: 'idle-shot', group: 'duel', label: 'Duel stance · shot (keeper)', about: 'Shooting: the defender stands in goal as the keeper.', source: 'DuelDirector.settle · keeper', scene: idleScene('idle', 'opponent') },
  { id: 'bullet', group: 'duel', label: 'Bullet time (number question)', about: 'Both frozen shoulder to shoulder while the camera orbits.', source: 'DuelDirector.bulletFrame', scene: idleScene('bullet', 'centre') },
  { id: 'sky-attacker', group: 'duel', label: 'Sky shot · attacker closer', about: 'The tiebreak reveal: both kick a ball up the number scale.', source: 'DuelDirector.skyFrame · ZoneMatchSkyShot', scene: idleScene('sky', 'centre', 'A') },
  { id: 'sky-defender', group: 'duel', label: 'Sky shot · defender closer', about: 'Same reveal, the other side wins.', source: 'DuelDirector.skyFrame · ZoneMatchSkyShot', scene: idleScene('sky', 'centre', 'D') },
];

/* ── questions ───────────────────────────────────────────────────────── */

// Made-up questions: the web repo is public, so no real answers here.
const DEMO_MCQ: GameQuestion = { id: 'lab-q1', prompt: 'Demo question — which answer is right?', options: ['Answer A', 'Answer B (right)', 'Answer C', 'Answer D'], correctIndex: 1 };
export const DEMO_NUMBER: SampleNumericQuestion = { id: 'lab-n1', prompt: { en: 'Demo number question — type any number' }, unit: { en: 'goals' }, value: 42, step: 1, precision: 0 };

interface McqScript {
  /** ms after the answers show → what has happened by then. */
  you?: [number, number];
  rival?: [number, number];
  reveal: number;
}

function mcqState(script: McqScript, ms: number, askedAt: number): MatchState {
  const openedAt = askedAt + MCQ_READ_MS;
  const t = ms - MCQ_READ_MS;
  const at = (step?: [number, number]) => (step && t >= step[0] ? step[1] : null);
  return {
    ...IDLE,
    stage: 'play',
    battleStep: t >= script.reveal ? 'mcqReveal' : 'mcq',
    round: 2,
    duelInRound: 0,
    possession: { attacker: 'player', zone: 'centre' },
    cancelled: { player: false, opponent: false },
    mcq: {
      key: 1,
      question: DEMO_MCQ,
      categoryName: 'Demo',
      offCategory: false,
      answers: { player: at(script.you), opponent: at(script.rival) },
      answeredAt: { player: script.you && t >= script.you[0] ? openedAt + script.you[0] : null, opponent: script.rival && t >= script.rival[0] ? openedAt + script.rival[0] : null },
      firstMiss: { player: null, opponent: null },
      startedAt: openedAt,
      deadline: openedAt + MCQ_MS,
      hidden: { player: [], opponent: [] },
      hiddenAt: { player: null, opponent: null },
    },
  };
}

function numberState(rivalLocks: number, t: number, openedAt: number): MatchState {
  return {
    ...IDLE,
    stage: 'play',
    battleStep: 'numeric',
    round: 2,
    possession: { attacker: 'player', zone: 'centre' },
    cancelled: { player: false, opponent: false },
    numeric: {
      key: 1,
      question: DEMO_NUMBER,
      guesses: { player: { value: null, lockedAtMs: null }, opponent: t >= rivalLocks ? { value: 40, lockedAtMs: openedAt + rivalLocks } : { value: null, lockedAtMs: null } },
      startedAt: openedAt,
      deadline: openedAt + NUMERIC_MS,
      result: null,
    },
  };
}

function plainScene(zone: AttackZone, mode: DirectorMode = 'idle'): LabScene {
  return { mode, from: { attacker: 'player', zone }, outcome: null, seed: 0, cards: NO_CARDS, fx: {}, sky: null, length: 0 };
}

function mcqEntry(id: string, label: string, about: string, script: McqScript, shown: number): LabEntry {
  const length = MCQ_READ_MS / 1000 + shown;
  return {
    id,
    group: 'question',
    label,
    about,
    source: 'McqPanel (ZoneMatchStage) → PossessionQuestionPanel',
    scene: () => ({ ...plainScene('centre'), length }),
    question: { state: (t, openedAt) => mcqState(script, t, openedAt), length },
  };
}

const QUESTIONS: LabEntry[] = [
  mcqEntry('q-right', 'Multiple choice · both right', 'The question alone for two seconds, then its four answers and the timer, your pick, the rival’s, the reveal.', { you: [3200, 1], rival: [3900, 1], reveal: 4800 }, 6.5),
  mcqEntry('q-quick', 'Multiple choice · very quick', 'Right in a second and a half.', { you: [1500, 1], rival: [3000, 1], reveal: 4200 }, 6),
  mcqEntry('q-late', 'Multiple choice · late', 'Right near the end, after the rival.', { you: [5200, 1], rival: [3000, 1], reveal: 6200 }, 7.5),
  mcqEntry('q-wrong', 'Multiple choice · you miss', 'You pick wrong; the reveal shows the right one.', { you: [2200, 3], rival: [3000, 1], reveal: 4200 }, 6),
  {
    id: 'q-number',
    group: 'question',
    label: 'Number question (pad)',
    about: 'Both right: the closest guess wins. Type on the pad; the rival locks in.',
    source: 'NumericPanel (ZoneMatchStage) · NumericPad',
    scene: () => ({ ...plainScene('centre', 'bullet'), length: 9 }),
    question: { state: (t, openedAt) => numberState(2500, t, openedAt), length: 9 },
  },
];

/** A one-off move in the lab's loop: into it, a hold, back out to the stance (so the loop never jumps). */
function inAndOut(pose: (k: number, t: number) => FullBodyPose, inS: number, holdS: number, outS: number) {
  return (t: number) => {
    const k = t < inS ? t / inS : t < inS + holdS ? 1 : 1 - (t - inS - holdS) / outS;
    return mixPose(STAND, pose(Math.min(1, Math.max(0, k)), t), Math.min(1, Math.max(0, k)) ** 0.5);
  };
}

const BODY: LabEntry[] = [
  { id: 'body-stand', group: 'body', label: 'Stand', about: 'The resting pose (back boot turned out).', source: 'STAND', body: { pose: () => STAND, loop: 2 } },
  { id: 'body-idle', group: 'body', label: 'Idle weight shift', about: 'Standing, shifting weight foot to foot.', source: 'idlePose', body: { pose: (t) => idlePose(t), loop: (2 * Math.PI) / 1.3 } },
  { id: 'body-jog', group: 'body', label: 'Jog', about: 'The run cycle at jogging speed.', source: 'runPose(speed 0.4)', body: { pose: (t) => runPose(t * 2.4, 0.4), loop: 2.5 } },
  { id: 'body-sprint', group: 'body', label: 'Sprint', about: 'The run cycle flat out.', source: 'runPose(speed 1)', body: { pose: (t) => runPose(t * 3.2, 1), loop: 2.5 } },
  { id: 'body-dribble-jog', group: 'body', label: 'Dribble · jog', about: 'The jog with the ball: one touch every stride, the ball rolling ahead and caught up with.', source: 'runPose(speed 0.4) + ball', body: { pose: (t) => runPose(t * 2.4, 0.4), loop: 2.5, dribble: { cycles: 2.4, speed: 0.4 } } },
  { id: 'body-dribble-sprint', group: 'body', label: 'Dribble · sprint', about: 'Flat out with the ball.', source: 'runPose(speed 1) + ball', body: { pose: (t) => runPose(t * 3.2, 1), loop: 2.5, dribble: { cycles: 3.2, speed: 1 } } },
  { id: 'body-backpedal', group: 'body', label: 'Jog back (defending)', about: 'Dropping back while still facing the attacker.', source: 'backpedalPose', body: { pose: (t) => backpedalPose(t * 2.6), loop: 6 / 2.6 } },
  { id: 'body-jockey', group: 'body', label: 'Jockey', about: 'The defender: low, wide, on the toes.', source: 'jockeyPose', body: { pose: (t) => jockeyPose(t), loop: (4 * Math.PI) / 5 } },
  { id: 'body-keeper', group: 'body', label: 'Keeper set', about: 'Crouched, weight forward.', source: 'keeperSetPose', body: { gloves: true, pose: (t) => keeperSetPose(t), loop: (2 * Math.PI) / 1.8 } },
  { id: 'body-strike', group: 'body', label: 'Strike', about: 'Plant, wind-up, through the ball, follow-through.', source: 'strikePose', body: { pose: (t) => strikePose(t), loop: 2 } },
  ...(['stretch', 'leap', 'parry'] as SaveKind[]).map(
    (kind): LabEntry => ({
      id: `body-save-${kind}`,
      group: 'body',
      label: { stretch: 'Save · full-stretch dive', leap: 'Save · high catch', parry: 'Save · low parry' }[kind],
      about: {
        stretch: 'Set, spring sideways, fly nearly flat, catch it in the leading glove, land on the side.',
        leap: 'Set, jump straight up with the knees tucked, catch it one-handed overhead.',
        parry: 'A quick low dive at a hard shot; the glove beats it away.',
      }[kind],
      source: `keeperSave('${kind}')`,
      body: { gloves: true, loop: 2.4, pose: (t) => keeperSave(kind, t, t, 1).body, frame: (t) => keeperSave(kind, t, t, 1) },
    }),
  ),
  { id: 'body-slide', group: 'body', label: 'Slide tackle', about: 'A few strides in, down on the grass leaning back, the leading leg along it: the boot knocks the ball away, then up.', source: 'slideTackleMove (the 3D tackle: DuelDirector.runTackle)', body: { loop: 2.2, pose: (t) => slideTackleMove(t).body, frame: slideTackleMove } },
  { id: 'body-sprawl', group: 'body', label: 'Tackled (falls)', about: 'Running, legs swept from under him: pitches forward, lands on his front, bounces, gets up.', source: 'tackledMove (the 3D tackle: DuelDirector.runTackle)', body: { loop: 2.3, pose: (t) => tackledMove(t).body, frame: tackledMove } },
  { id: 'body-celebrate', group: 'body', label: 'Celebration jump', about: 'Crouch, spring, knees up, land.', source: 'celebratePose', body: { pose: (t) => celebratePose(t), loop: 2.55 } },
  { id: 'body-knee-slide', group: 'body', label: 'Knee slide', about: 'Sprint in, down on the knees, slide along the grass (turf flying, skid marks left), arms up, then up.', source: 'kneeSlideMove', body: { loop: 3.6, pose: (t) => kneeSlideMove(t).body, frame: kneeSlideMove } },
  { id: 'body-crouch', group: 'body', label: 'Crouch', about: 'A building block, not a move of its own: Fog, Floodlight Failure, Shin Pads and 50/50 bend into it.', source: 'crouchPose', body: { pose: inAndOut((k) => crouchPose(k), 0.5, 0.6, 0.5), loop: 1.6 } },
  { id: 'body-step-over', group: 'body', label: 'Step-over', about: 'The right leg circles over the ball.', source: 'stepOverPose', body: { pose: (t) => stepOverPose(t % 1), loop: 2 } },
];

const CELEBRATIONS_LAB: LabEntry[] = CELEBRATION_LIST.map((c) => ({
  id: `celebrate-${c.id}`,
  group: 'celebration',
  label: c.label,
  about: c.about,
  source: `zoneMatch.celebrations · ${c.id}`,
  body: {
    loop: c.length + 0.4,
    arms: true,
    pose: (t: number) => c.frame(Math.min(t, c.length)).body,
    // The lab's shift is a share of 1.32× the figure's width (as the player card's): a celebration's is of the figure's.
    frame: (t: number): ReactionFrame => {
      const f = c.frame(Math.min(t, c.length));
      return { body: f.body, lift: f.lift, tilt: f.tilt, spin: f.spin, shift: f.shift / 1.32, blur: 0, fade: 1 };
    },
    caption: (t: number) => c.frame(Math.min(t, c.length)).caption,
  },
}));

export const LAB_ENTRIES: LabEntry[] = [...OUTCOMES, ...DRIBBLES_LAB, ...GOALS, ...SAVES, ...QUESTIONS, ...DUEL, ...BODY, ...BIN_DAY_GOALS, ...DARK_ARTS_LAB, ...CELEBRATIONS_LAB];
