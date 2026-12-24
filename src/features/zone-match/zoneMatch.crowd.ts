/**
 * The match crowd (Season 3): home and away halves that react to their own player, and when your tifo goes up.
 * Pure — the 3D stadium asks `CrowdDirector.update` every frame what each half and the whole bowl should play.
 *
 * The stands split at the halfway line. Your half is the end you attack (+x): the match camera looks at that end when you
 * shoot, so your goal is seen with your own fans erupting behind it (and theirs at the other end when they score).
 */

import { findScene, recolorScene, type CrowdScene } from '@/features/stadium/crowd/scenes';
import type { SideCue, SideCues, StandTeams } from '@/features/stadium/Stadium3D';
import { getClub } from '@/lib/clubs';
import { teamKit } from '@/lib/avatars/teamKits';
import type { AvatarCustomization } from '@/types/game';
import { roundOpening, type MatchState } from './zoneMatch.machine';
import { MATCH_ROUNDS, otherZoneSide, type ZoneSide } from './zoneMatch.rules';
import type { DirectorInput } from './zoneMatch3d.director';
import { MATCHDAY_MIX, isMosaic, tifoScene } from './zoneMatch.tifos';

/** When your equipped tifo goes up (owner 11-27). Matchday Mix keeps today's random kick-off tifo only. */
export const TIFO_MOMENTS = { kickoff: true, firstGoal: true, lastRound: true } as const;

/** Seconds. `shot`: [after the moment starts, length] of the wide camera on the stand. */
export const CROWD_TIMING = {
  /** The kick-off tifo holds this long (unchanged: the pre-match is tight). */
  kickoff: 9,
  /** Your tifo at your first goal / the last round. */
  tifo: 8,
  shot: { kickoff: [2.4, 2.6], goal: [1.95, 1.4], lastRound: [2.4, 2.6] } as Record<'kickoff' | 'goal' | 'lastRound', [number, number]>,
  /** A goal: from the outcome's start to the ball in the net, then how long each end reacts. */
  goalDelay: 1.05,
  erupt: 6,
  despair: 5.5,
  /** A saved / missed shot: the moment the keeper has it, then the reactions. */
  saveDelay: 1,
  ooh: 2.8,
  applause: 2.6,
  thunderclap: 3.4,
  jeer: 2.6,
  /** Phone lights in the last round (held through it while the score is level). */
  lights: 6,
} as const;

/** Phone lights dim the crowd this much, so the lights read. */
const LIGHTS_DIM = 0.45;

const FLARE = '#FF3B1F';
const WHITE = '#FFFFFF';
const NAVY = '#13235B';

/* ── colours ─────────────────────────────────────────────────────────── */

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const saturation = (hex: string) => {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b);
  return max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
};
const lightness = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return (0.3 * r + 0.59 * g + 0.11 * b) / 255;
};
const distance = (a: string, b: string) => {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
};
const isHex = (s: string | undefined | null): s is string => !!s && /^#[0-9a-f]{6}$/i.test(s);

export interface CrowdSeat {
  avatarCustomization: AvatarCustomization | null;
  clubId?: string | null;
}

/** A player's two colours: their favourite club's, else their jersey's (the kit table), and white (navy on light). */
export function seatColors(seat: CrowdSeat): [string, string] {
  const club = getClub(seat.clubId ?? null)?.primaryColor;
  const kit = teamKit(seat.avatarCustomization?.jersey);
  const fromKit = [kit.socks.main, kit.socks.trim, kit.shorts.trim, kit.shorts.main].find((c) => saturation(c) > 0.35);
  const primary = isHex(club) ? club : fromKit ?? '#3CB521';
  return [primary, lightness(primary) > 0.72 ? NAVY : WHITE];
}

/** Both halves' colours; when the two players' colours clash, theirs switch to a contrasting pair. */
export function standTeams(you: CrowdSeat, them: CrowdSeat): StandTeams {
  const mine = seatColors(you);
  let theirs = seatColors(them);
  if (distance(mine[0], theirs[0]) < 110) {
    const swapped: [string, string] = [theirs[1], theirs[0]];
    theirs = distance(mine[0], swapped[0]) >= 110 && saturation(swapped[0]) > 0.35 ? swapped : distance(mine[0], '#E30613') > distance(mine[0], '#1645FF') ? ['#E30613', WHITE] : ['#1645FF', WHITE];
  }
  return { colors: { you: mine, them: theirs }, yourEnd: 1 };
}

/* ── what the match says ─────────────────────────────────────────────── */

export interface CrowdInput {
  teams: StandTeams;
  /** Your equipped tifo (Matchday Mix / null: today's random kick-off tifo). */
  tifo: string | null;
  /** Your goals so far (your first goal raises your tifo). */
  yourGoals: number;
  finalRound: boolean;
  level: boolean;
  /** Per side: changes when that player reaches 3 (6, 9…) right answers in a row. */
  streaks: Partial<Record<ZoneSide, string>>;
  /** Changes when the rival plays a helpline (against you). */
  jeer: string | null;
  /** The winner, once the final whistle's result is on screen. */
  winner: ZoneSide | null;
  /** The scene's sides are the other seats (a shootout taken at one goal). */
  swap: boolean;
  /** There is something to pick, answer or read: a tifo goes up without moving the camera. */
  busy: boolean;
  /** The match (or the shootout) is just starting: the stadium opens with the kick-off tifo. Joining later, it doesn't. */
  kickoff: boolean;
  /**
   * Season 3 (the server sends both seats' loadouts): the opponent's tifo, raised in their half at their first goal, and
   * at kick-off / the last round when it is theirs (the kicker's, the last attacker's) — so both viewers see the same.
   * Undefined: only your own tifo plays (as before).
   */
  theirTifo?: string | null;
  /** Who kicked off (whose tifo opens the match) and who attacks the last round (whose tifo it is). */
  kickoffSide?: ZoneSide;
  lastAttacker?: ZoneSide;
  /** Their goals so far (their first goal raises their tifo). */
  theirGoals?: number;
}

const trailingRight = (log: Array<'correct' | 'wrong' | null>) => {
  let run = 0;
  for (let i = log.length - 1; i >= 0 && log[i] === 'correct'; i -= 1) run += 1;
  return run;
};

/** The crowd's view of the match state (from your seat). */
export function crowdInput(state: MatchState, teams: StandTeams, tifo: string | null, swap = false, theirTifo?: string | null): CrowdInput {
  const streaks: Partial<Record<ZoneSide, string>> = {};
  for (const side of ['player', 'opponent'] as const) {
    const log = state.answerLog[side] ?? [];
    const run = trailingRight(log);
    if (run >= 3 && run % 3 === 0) streaks[side] = `${side}-${log.length}`;
  }
  const theirCard = [...(state.cardEvents ?? [])].reverse().find((e) => e.side === 'opponent');
  const last = state.stage === 'play' && state.round === MATCH_ROUNDS - 1;
  const whistle = last && state.battleStep === 'outcome' && state.outcome?.roundOver === true && state.score.player !== state.score.opponent;
  const winner = whistle ? (state.score.player > state.score.opponent ? 'player' : 'opponent') : state.shootout?.winner ?? null;
  const kickoff = (state.stage === 'play' && state.round === 0 && roundOpening(state)) || (state.stage === 'shootout' && (state.shootout?.kicks.length ?? 0) === 0);
  const busy = state.stage === 'shootout' || ['cards', 'mcq', 'numeric'].includes(state.battleStep) || (state.battleStep === 'category' && state.possession.attacker === 'player');
  return {
    kickoff,
    busy,
    teams,
    tifo,
    yourGoals: state.score.player,
    finalRound: last,
    level: state.score.player === state.score.opponent,
    streaks,
    jeer: theirCard ? `card-${theirCard.id}` : null,
    winner,
    swap,
    ...(theirTifo !== undefined ? { theirTifo, kickoffSide: state.kickoff, lastAttacker: state.possession.attacker, theirGoals: state.score.opponent } : {}),
  };
}

/* ── the director ────────────────────────────────────────────────────── */

type Kind = 'erupt' | 'despair' | 'ooh' | 'applause' | 'thunderclap' | 'jeer' | 'rise' | 'home' | 'tifo';

/** Higher wins when a half has two reactions at once. */
const PRIORITY: Record<Kind, number> = { tifo: 10, erupt: 9, despair: 8, ooh: 6, applause: 5, thunderclap: 4, jeer: 3, rise: 2, home: 1 };
const BOOST: Record<Kind, number> = { erupt: 1.2, despair: 0.78, tifo: 1.1, ooh: 1.05, applause: 1.1, thunderclap: 1.18, jeer: 1, rise: 1.14, home: 1.05 };
const SCENE_OF: Record<Exclude<Kind, 'tifo'>, string> = {
  erupt: 'react-erupt',
  despair: 'react-despair',
  ooh: 'react-ooh',
  applause: 'react-applause',
  thunderclap: 'thunderclap',
  jeer: 'react-jeer',
  rise: 'big-chance',
  home: 'ynwa-celtic',
};

interface Reaction {
  kind: Kind;
  from: number;
  until: number;
  scene?: CrowdScene;
}

/** Whole-bowl scenes and the side cues for this frame, and whether the camera should look at the stand. */
export interface CrowdFrame {
  base: CrowdScene;
  sides: SideCues;
  /** The wide shot of the far stand (a tifo). */
  shot: boolean;
  /** Crowd brightness (phone lights dim it). */
  dim: number;
}

type HalfKey = 'you' | 'them';

export class CrowdDirector {
  private start = -1;
  private kickoff: CrowdScene;
  private tifo: { scene: CrowdScene; from: number; until: number } | null = null;
  private shotWindow: [number, number] | null = null;
  private lights: { from: number; until: number; whileLevel: boolean } | null = null;
  private reactions: Record<HalfKey, Reaction[]> = { you: [], them: [] };
  private outcomeKey = '';
  private seen: { jeer: string | null; streaks: Partial<Record<ZoneSide, string>>; winner: ZoneSide | null; final: boolean; goalTifo: boolean; theirGoalTifo: boolean } | null = null;
  private scenes = new Map<string, CrowdScene>();
  private equipped: { id: string | null; scene: CrowdScene | null } | null = null;
  private theirs: { id: string | null; scene: CrowdScene | null } | null = null;

  /** `randomKickoff`: today's kick-off tifo id (used with Matchday Mix). */
  constructor(private readonly randomKickoff: string) {
    this.kickoff = findScene(randomKickoff);
  }

  /** Real side → half. */
  private half(side: ZoneSide, swap: boolean): HalfKey {
    const real = swap ? otherZoneSide(side) : side;
    return real === 'player' ? 'you' : 'them';
  }

  private colored(kind: Exclude<Kind, 'tifo'>, half: HalfKey, teams: StandTeams): CrowdScene {
    const [a, b] = teams.colors[half];
    const key = `${kind}:${half}:${a}${b}`;
    let scene = this.scenes.get(key);
    if (!scene) {
      const palette = kind === 'erupt' ? [a, b, FLARE] : kind === 'rise' ? [a, b, a, b] : [a, b];
      scene = recolorScene(findScene(SCENE_OF[kind]), palette, `${half}-${a}${b}`);
      this.scenes.set(key, scene);
    }
    return scene;
  }

  private react(half: HalfKey, kind: Kind, from: number, length: number, scene?: CrowdScene) {
    this.reactions[half].push({ kind, from, until: from + length, scene });
  }

  /** A tifo goes up at `at`: the whole far stand for a mosaic, its owner's own half for scarves / torches. */
  private raiseTifo(at: number, scene: CrowdScene, length: number, shot: [number, number], half: HalfKey = 'you') {
    if (isMosaic(scene)) this.tifo = { scene, from: at, until: at + length };
    else this.react(half, 'tifo', at, length, scene);
    this.shotWindow = [at + shot[0], at + shot[0] + shot[1]];
  }

  update(t: number, input: DirectorInput, crowd: CrowdInput, fx: { dark: boolean; home: ZoneSide | null }): CrowdFrame {
    const { teams, swap } = crowd;
    if (this.equipped?.id !== crowd.tifo) {
      this.equipped = { id: crowd.tifo, scene: crowd.tifo && crowd.tifo !== MATCHDAY_MIX ? tifoScene(crowd.tifo, teams.colors.you) : null };
    }
    const equipped = this.equipped.scene;
    if (crowd.theirTifo !== undefined && this.theirs?.id !== crowd.theirTifo) {
      this.theirs = { id: crowd.theirTifo, scene: crowd.theirTifo && crowd.theirTifo !== MATCHDAY_MIX ? tifoScene(crowd.theirTifo, teams.colors.them) : null };
    }
    const theirs = this.theirs?.scene ?? null;
    // Whose tifo a shared moment raises: `side`'s when they have one, else the other's (both viewers agree).
    const ownerOf = (side: ZoneSide | undefined): { scene: CrowdScene; half: HalfKey } | null => {
      // Your tifo always goes up in your colours on your half, theirs on theirs (a swapped shootout view too).
      const order: Array<{ scene: CrowdScene | null; half: HalfKey }> = side === 'opponent' ? [{ scene: theirs, half: 'them' }, { scene: equipped, half: 'you' }] : [{ scene: equipped, half: 'you' }, { scene: theirs, half: 'them' }];
      const found = order.find((o) => o.scene);
      return found ? { scene: found.scene!, half: found.half } : null;
    };
    if (this.start < 0) {
      this.start = t;
      const opener = ownerOf(crowd.kickoffSide);
      if (!crowd.kickoff) {
        // Joined mid-match (a reload): no kick-off tifo.
      } else if (opener && TIFO_MOMENTS.kickoff) this.raiseTifo(t, opener.scene, CROWD_TIMING.kickoff, CROWD_TIMING.shot.kickoff, opener.half);
      // Matchday Mix (or no tifo moment at kick-off): today's random tifo, no extra shot.
      else this.tifo = { scene: this.kickoff, from: t, until: t + CROWD_TIMING.kickoff };
      // Whatever was already true when the stadium appeared is not news (a streak, a card) — except the last round.
      this.seen = { jeer: crowd.jeer, streaks: { ...crowd.streaks }, winner: crowd.winner, final: false, goalTifo: crowd.yourGoals > 1, theirGoalTifo: (crowd.theirGoals ?? 0) > 1 };
    }
    const seen = this.seen!;

    // A result starts: goals, saves and misses.
    if (input.mode === 'outcome' && input.outcome && input.from && input.key !== this.outcomeKey) {
      this.outcomeKey = input.key;
      const outcome = input.outcome;
      const shot = input.from.zone === 'opponent';
      if (outcome.kind === 'goal') {
        const scorer = this.half(outcome.scorer, swap);
        const at = t + CROWD_TIMING.goalDelay;
        this.react(scorer, 'erupt', at, CROWD_TIMING.erupt);
        this.react(scorer === 'you' ? 'them' : 'you', 'despair', at, CROWD_TIMING.despair);
        if (scorer === 'you' && !swap && crowd.yourGoals === 1 && !seen.goalTifo && equipped && TIFO_MOMENTS.firstGoal) {
          seen.goalTifo = true;
          this.raiseTifo(at, equipped, CROWD_TIMING.tifo, CROWD_TIMING.shot.goal);
        }
        if (scorer === 'them' && !swap && crowd.theirGoals === 1 && !seen.theirGoalTifo && theirs && TIFO_MOMENTS.firstGoal) {
          seen.theirGoalTifo = true;
          this.raiseTifo(at, theirs, CROWD_TIMING.tifo, CROWD_TIMING.shot.goal, 'them');
        }
      } else if (shot) {
        const attacker = this.half(input.from.attacker, swap);
        const at = t + CROWD_TIMING.saveDelay;
        this.react(attacker, 'ooh', at, CROWD_TIMING.ooh);
        this.react(attacker === 'you' ? 'them' : 'you', 'applause', at + 0.2, CROWD_TIMING.applause);
      }
    }

    // Three right in a row: that player's end does the thunderclap.
    for (const side of ['player', 'opponent'] as const) {
      const key = crowd.streaks[side];
      if (key && key !== seen.streaks[side]) this.react(side === 'player' ? 'you' : 'them', 'thunderclap', t, CROWD_TIMING.thunderclap);
      seen.streaks[side] = key;
    }
    // The rival plays a helpline: your end whistles.
    if (crowd.jeer && crowd.jeer !== seen.jeer) this.react('you', 'jeer', t, CROWD_TIMING.jeer);
    seen.jeer = crowd.jeer;
    // The final whistle: the winner's end celebrates until the screen changes.
    if (crowd.winner && crowd.winner !== seen.winner) {
      const winner = crowd.winner === 'player' ? 'you' : 'them';
      const busy = Math.max(t, ...this.reactions[winner].filter((r) => r.kind === 'erupt').map((r) => r.until));
      this.react(winner, 'erupt', busy, Infinity);
      this.react(winner === 'you' ? 'them' : 'you', 'despair', busy, Infinity);
    }
    seen.winner = crowd.winner;
    // The last round: your tifo, then the phone lights (held while it is level).
    if (crowd.finalRound && !seen.final) {
      seen.final = true;
      let lightsAt = t;
      const closer = crowd.theirTifo !== undefined ? ownerOf(crowd.lastAttacker) : equipped ? { scene: equipped, half: 'you' as const } : null;
      if (closer && TIFO_MOMENTS.lastRound) {
        this.raiseTifo(t, closer.scene, CROWD_TIMING.tifo, CROWD_TIMING.shot.lastRound, closer.half);
        lightsAt = t + CROWD_TIMING.tifo;
      }
      this.lights = { from: lightsAt, until: lightsAt + CROWD_TIMING.lights, whileLevel: true };
    }

    // The whole bowl.
    const tifoUp = this.tifo !== null && t >= this.tifo.from && t < this.tifo.until;
    const lightsOn =
      this.lights !== null && t >= this.lights.from && (t < this.lights.until || (this.lights.whileLevel && crowd.level && crowd.finalRound && input.mode !== 'outcome'));
    let base: CrowdScene;
    if (tifoUp && t - this.start < CROWD_TIMING.kickoff) base = this.tifo!.scene;
    else if (fx.dark) base = findScene('torches');
    else if (tifoUp) base = this.tifo!.scene;
    else if (lightsOn) base = findScene('react-lights');
    else base = findScene('idle');

    // Each half.
    const sides: SideCues = { you: null, them: null };
    for (const half of ['you', 'them'] as const) {
      this.reactions[half] = this.reactions[half].filter((r) => r.until > t);
      let best: Reaction | null = null;
      for (const r of this.reactions[half]) {
        if (r.from > t) continue;
        if (!best || PRIORITY[r.kind] > PRIORITY[best.kind] || (PRIORITY[r.kind] === PRIORITY[best.kind] && r.from > best.from)) best = r;
      }
      let kind: Kind | null = best?.kind ?? null;
      let tag = best ? `${best.from}` : '';
      // Standing reactions: the attacker's end rises for a big chance; Home Advantage's end sings with scarves.
      if (!kind && input.mode !== 'outcome' && input.possession.zone === 'opponent' && this.half(input.possession.attacker, swap) === half) {
        kind = 'rise';
        tag = input.key;
      }
      if (!kind && fx.home && this.half(fx.home, swap) === half) {
        kind = 'home';
        tag = 'home';
      }
      if (!kind) continue;
      const scene = kind === 'tifo' ? best!.scene! : this.colored(kind, half, teams);
      const cue: SideCue = { scene, key: `${kind}-${tag}`, boost: BOOST[kind], keepFar: tifoUp };
      sides[half] = cue;
    }
    // Dropped for good when the screen is yours: a shot starting late would only be cut off.
    if (crowd.busy && this.shotWindow !== null && t >= this.shotWindow[0]) this.shotWindow = null;
    const shot = this.shotWindow !== null && t >= this.shotWindow[0] && t < this.shotWindow[1];
    return { base, sides, shot, dim: lightsOn && !tifoUp ? LIGHTS_DIM : 1 };
  }
}
