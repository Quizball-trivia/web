/**
 * The stage's crowd, for any game (Quiz Match has its own, match-specific CrowdDirector): each half of the stands
 * (yours and theirs, in the two players' colours) plays short reactions the game cues, and a player's tifo goes up —
 * a card mosaic on the whole far stand, scarves / torches / flags on that player's own half. Pure; Stadium3D asks it
 * every frame what to play.
 */

import { findScene, recolorScene, type CrowdScene } from '@/features/stadium/crowd/scenes';
import type { SideCue, SideCues, StandTeams } from '@/features/stadium/Stadium3D';
import { isMosaic, tifoScene } from '@/features/zone-match/zoneMatch.tifos';

export type CrowdHalf = 'you' | 'them';
export type CrowdReaction = 'erupt' | 'despair' | 'applause' | 'ooh' | 'jeer';

const SCENE_OF: Record<CrowdReaction, string> = {
  erupt: 'react-erupt',
  despair: 'react-despair',
  applause: 'react-applause',
  ooh: 'react-ooh',
  jeer: 'react-jeer',
};
const PRIORITY: Record<CrowdReaction | 'tifo', number> = { tifo: 10, erupt: 9, despair: 8, ooh: 6, applause: 5, jeer: 3 };
const BOOST: Record<CrowdReaction | 'tifo', number> = { tifo: 1.1, erupt: 1.2, despair: 0.78, ooh: 1.05, applause: 1.1, jeer: 1 };

interface Cue {
  kind: CrowdReaction | 'tifo';
  from: number;
  until: number;
  scene: CrowdScene;
  tifoId?: string;
}

export interface StageCrowdFrame {
  /** The whole bowl (a mosaic tifo while one is up, else the idle crowd). */
  base: CrowdScene;
  sides: SideCues;
  /** The tifo up right now and whose it is (the low tier's still banner shows it). */
  tifo: { id: string; half: CrowdHalf } | null;
}

export class StageCrowd {
  private cues: Record<CrowdHalf, Cue[]> = { you: [], them: [] };
  private mosaic: { id: string; half: CrowdHalf; scene: CrowdScene; from: number; until: number } | null = null;
  private scenes = new Map<string, CrowdScene>();
  private idle = findScene('idle');

  constructor(public teams: StandTeams) {}

  private colored(kind: CrowdReaction, half: CrowdHalf): CrowdScene {
    const [a, b] = this.teams.colors[half];
    const key = `${kind}:${half}:${a}${b}`;
    let scene = this.scenes.get(key);
    if (!scene) {
      scene = recolorScene(findScene(SCENE_OF[kind]), kind === 'erupt' ? [a, b, '#FF3B1F'] : [a, b], `${half}-${a}${b}`);
      this.scenes.set(key, scene);
    }
    return scene;
  }

  react(half: CrowdHalf, kind: CrowdReaction, at: number, length: number) {
    this.cues[half].push({ kind, from: at, until: at + length, scene: this.colored(kind, half) });
  }

  /** A tifo goes up at `at` for `length` s (false: unknown or Matchday Mix — nothing to raise). */
  /** `keep`: a mosaic already up or waiting stays (one is shown at a time, and a new one replaces it at once). */
  raiseTifo(half: CrowdHalf, tifoId: string, at: number, length: number, keep = false): boolean {
    const scene = tifoScene(tifoId, this.teams.colors[half]);
    if (!scene) return false;
    if (isMosaic(scene) && keep && this.mosaic) return false;
    if (isMosaic(scene)) this.mosaic = { id: tifoId, half, scene, from: at, until: at + length };
    else this.cues[half].push({ kind: 'tifo', from: at, until: at + length, scene, tifoId });
    return true;
  }

  /** A half's tifo comes down (it lost): the winner's goes up alone. */
  lower(half: CrowdHalf) {
    this.cues[half] = this.cues[half].filter((c) => c.kind !== 'tifo');
    if (this.mosaic?.half === half) this.mosaic = null;
  }

  /** Everything stops (a new board): the stands settle. */
  calm() {
    this.cues = { you: [], them: [] };
    this.mosaic = null;
  }

  frame(t: number): StageCrowdFrame {
    const m = this.mosaic;
    const mosaicUp = m !== null && t >= m.from && t < m.until;
    if (m && t >= m.until) this.mosaic = null;
    const sides: SideCues = { you: null, them: null };
    let tifo: StageCrowdFrame['tifo'] = mosaicUp ? { id: m!.id, half: m!.half } : null;
    for (const half of ['you', 'them'] as const) {
      this.cues[half] = this.cues[half].filter((c) => c.until > t);
      let best: Cue | null = null;
      for (const c of this.cues[half]) {
        if (c.from > t) continue;
        if (!best || PRIORITY[c.kind] > PRIORITY[best.kind] || (PRIORITY[c.kind] === PRIORITY[best.kind] && c.from > best.from)) best = c;
      }
      if (!best) continue;
      if (best.kind === 'tifo' && !tifo) tifo = { id: best.tifoId ?? best.scene.id, half };
      const cue: SideCue = { scene: best.scene, key: `${best.kind}-${best.from}`, boost: BOOST[best.kind], keepFar: mosaicUp };
      sides[half] = cue;
    }
    return { base: mosaicUp ? m!.scene : this.idle, sides, tifo };
  }
}
