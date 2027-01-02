import type { Input, Side } from "./headRules";

/** Who holds which button: fingers and keys of two people at once. */
export type Move = keyof Input;
export type Press = `${Side}:${Move}`;
export const MOVES: readonly Move[] = ["left", "right", "jump", "kick"];

/** By the key's place, so a Turkish F keyboard plays the same. */
const ONE: Record<string, Press> = { KeyA: "left:left", KeyD: "left:right", KeyW: "left:jump", KeyS: "left:kick", Space: "left:kick" };
const TWO: Record<string, Press> = { ArrowLeft: "right:left", ArrowRight: "right:right", ArrowUp: "right:jump", ArrowDown: "right:kick", Enter: "right:kick", NumpadEnter: "right:kick", Numpad0: "right:kick" };
/** Alone, both hands play the left head. */
export function pressOf(code: string, people: 1 | 2): Press | null {
  const press = ONE[code] ?? TWO[code] ?? null;
  return press && people === 1 ? (`left:${press.split(":")[1]}` as Press) : press;
}

/** A tap waits this long for the game: one just before the whistle still counts, an old one does not. */
const TAP_MS = 250;
/**
 * Every press keeps its time, and the match asks what was held at the time it is playing: a slow board that draws four
 * times a second still runs as far as the finger was down.
 */
export class HeadKeys {
  /** As the fingers are now: for the buttons on the screen. */
  private readonly now = new Map<string, Press>();
  private waiting: Array<{ at: number; source: string; press: Press | null }> = [];
  /** As the match has heard of them so far. */
  private readonly heard = new Map<string, Press>();
  private readonly taps = new Map<Press, number>();
  private readonly watchers = new Set<() => void>();
  /** Tells the buttons on the screen, whoever pressed. */
  watch(changed: () => void): () => void { this.watchers.add(changed); return () => { this.watchers.delete(changed); }; }
  private tell(): void { for (const changed of this.watchers) changed(); }
  /** `source`: a finger or a key; it holds one button at a time. `at`: when, on the page's clock. */
  hold(source: string, press: Press | null, at: number): void {
    if ((this.now.get(source) ?? null) === press) return;
    if (press === null) this.now.delete(source); else this.now.set(source, press);
    this.waiting.push({ at, source, press });
    this.tell();
  }
  has(press: Press): boolean { for (const one of this.now.values()) if (one === press) return true; return false; }
  /** Everything pressed or let go of until `at` has now happened. */
  until(at: number): void {
    while (this.waiting.length > 0 && this.waiting[0]!.at <= at) {
      const one = this.waiting.shift()!;
      if (one.press === null) this.heard.delete(one.source); else { this.heard.set(one.source, one.press); this.taps.set(one.press, one.at); }
    }
    for (const [press, when] of this.taps) if (at - when > TAP_MS) this.taps.delete(press);
  }
  read(side: Side): Input {
    const held = new Set(this.heard.values()), on = (move: Move) => held.has(`${side}:${move}`) || this.taps.has(`${side}:${move}`);
    return { left: on("left"), right: on("right"), jump: on("jump"), kick: on("kick") };
  }
  /** After a step has played them. */
  seen(): void { this.taps.clear(); }
  clear(): void { this.now.clear(); this.heard.clear(); this.taps.clear(); this.waiting = []; this.tell(); }
}
