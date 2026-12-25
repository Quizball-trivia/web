/**
 * The link between a Dark Art's two halves outside Kickoff: the driver in the game's canvas (SceneDriver) and the DOM
 * layer with the players over it (SceneLayer). The game only calls `play` and `stop`.
 */

import { createCutoutRegistry, type CutoutRegistry } from '../../ZoneMatch3DCutouts';
import type { Script } from '../../zoneMatch3d.script';
import { playScript, type ScenePlay } from './play';

export interface SceneHost {
  current: ScenePlay | null;
  script: Script | null;
  registry: CutoutRegistry;
  /** The players' name tags and the burst of a knock: the driver places them. */
  tags: Record<'player' | 'opponent', HTMLDivElement | null>;
  burst: HTMLDivElement | null;
  hold(part: 'burst' | 'player' | 'opponent', el: HTMLDivElement | null): void;
  /** Seconds, the clock `ScenePlay.at` is read on. */
  clock(): number;
  /** Whether its pictures are on screen at `now` (performance clock, s). */
  on(now: number): boolean;
  play(play: ScenePlay): boolean;
  stop(): void;
  subscribe(listener: () => void): () => void;
}

export function createSceneHost(): SceneHost {
  const listeners = new Set<() => void>();
  let timer = 0;
  const tell = () => listeners.forEach((l) => l());
  return {
    current: null,
    script: null,
    registry: createCutoutRegistry(),
    tags: { player: null, opponent: null },
    burst: null,
    hold(part, el) {
      if (part === 'burst') this.burst = el;
      else this.tags[part] = el;
    },
    clock: () => performance.now() / 1000,
    on(now) {
      const p = this.current;
      return !!p && now >= p.at && now < p.at + p.length;
    },
    play(play) {
      const script = playScript(play);
      if (!script) return false;
      window.clearTimeout(timer);
      this.current = play;
      this.script = script;
      tell();
      timer = window.setTimeout(() => { if (this.current === play) this.stop(); }, Math.max(0, play.at + play.length - this.clock()) * 1000 + 60);
      return true;
    },
    stop() {
      window.clearTimeout(timer);
      if (!this.current) return;
      this.current = null;
      this.script = null;
      tell();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
