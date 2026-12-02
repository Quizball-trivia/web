import { describe, expect, it } from "vitest";
import { HEAD_TOP } from "@/features/card-animations/moves";
import { HOME_FACING, partPx, planPodiumPlay, podiumIdle, toPx, type Facings, type PodiumLayout, type Rank } from "../podiumPlay";

/** The podium as the browser lays it out: phone (390) and desktop (1440) widths. */
function layout(phone: boolean): PodiumLayout {
  const w = phone ? 44 : 64;
  const h = (w * 1520) / 744;
  const col = phone ? 114 : 138.7;
  const gap = phone ? 8 : 16;
  const heights: Record<Rank, number> = phone ? { 1: 160, 2: 128, 3: 96 } : { 1: 208, 2: 160, 3: 128 };
  const order: Record<Rank, number> = { 2: 0, 1: 1, 3: 2 };
  const base = 400;
  const figures: PodiumLayout["figures"] = {};
  const blocks: PodiumLayout["blocks"] = {};
  for (const r of [1, 2, 3] as Rank[]) {
    const left = order[r] * (col + gap);
    const top = base - heights[r];
    blocks[r] = { left, right: left + col, top };
    figures[r] = { left: left + (col - w) / 2, top: top + (phone ? 3 : 4) - h, w, h };
  }
  return { figures, blocks };
}

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEEDS = Array.from({ length: 120 }, (_, i) => i + 1);

describe("podium play", () => {
  for (const phone of [true, false]) {
    const lay = layout(phone);
    const label = phone ? "390" : "1440";

    it(`${label}: varied plays, every touch on its body part, the ball never jumps`, () => {
      const names = new Set<string>();
      let facing: Facings = { ...HOME_FACING };
      for (const seed of SEEDS) {
        const seq = planPodiumPlay(lay, facing, seed * 3.1, rng(seed))!;
        names.add(seq.name);
        expect(seq.duration).toBeGreaterThan(4);
        expect(seq.duration).toBeLessThan(12);
        for (const c of seq.contacts) {
          const ball = seq.frame(c.t).ball!;
          const part = partPx(seq, lay, c.rank, c.t, c.part);
          expect(Math.hypot(ball.x - part[0], ball.y - part[1]), `${seq.name} ${c.part}@${c.t}`).toBeLessThan(ball.d * 0.2);
        }
        let prev = seq.frame(0).ball!;
        for (let t = 1 / 60; t <= seq.duration; t += 1 / 60) {
          const b = seq.frame(t).ball!;
          expect(Math.hypot(b.x - prev.x, b.y - prev.y), `${seq.name} @${t.toFixed(2)}`).toBeLessThan(prev.d * 0.9);
          prev = b;
        }
        // Starts and ends standing by the ball at #1's feet.
        const idle0 = podiumIdle(lay, facing, seed * 3.1).ball!;
        expect(Math.hypot(seq.frame(0).ball!.x - idle0.x, seq.frame(0).ball!.y - idle0.y)).toBeLessThan(0.5);
        facing = seq.facing;
        const idle1 = podiumIdle(lay, facing, 0).ball!;
        const end = seq.frame(seq.duration).ball!;
        expect(Math.hypot(end.x - idle1.x, end.y - idle1.y), seq.name).toBeLessThan(0.5);
        expect(facing[2]).toBe(1);
        expect(facing[3]).toBe(-1);
      }
      expect(names.size).toBeGreaterThan(40);
    }, 30_000);

    it(`${label}: passes arc over the blocks, from one figure to the other, and face the receiver`, () => {
      for (const seed of SEEDS) {
        const seq = planPodiumPlay(lay, HOME_FACING, 0, rng(seed))!;
        expect(seq.passes.length).toBe(2);
        for (const pass of seq.passes) {
          const receiver = pass.to === 1 ? pass.from : pass.to;
          // #1 faces the side it plays with.
          expect(Math.sign(seq.frame(pass.t0).figures[1]!.c)).toBe(receiver === 2 ? -1 : 1);
          for (let t = pass.t0; t <= pass.t1; t += 0.01) {
            const b = seq.frame(t).ball!;
            for (const r of [1, 2, 3] as Rank[]) {
              const block = lay.blocks[r]!;
              if (b.x < block.left || b.x > block.right) continue;
              expect(b.y + b.d / 2, `${seq.name} into block ${r} @${t.toFixed(2)}`).toBeLessThan(block.top + 2.5);
            }
          }
          // Mid-flight it is between the blocks' figures, not inside the one watching.
          const watcher = ([2, 3] as Rank[]).find((r) => r !== receiver)!;
          const box = lay.figures[watcher]!;
          const mid = seq.frame((pass.t0 + pass.t1) / 2).ball!;
          expect(mid.x < box.left || mid.x > box.left + box.w).toBe(true);
        }
      }
    }, 30_000);
  }

  it("a rainbow goes up behind the receiver, over his hair, and is volleyed back as it drops in front", () => {
    for (const phone of [true, false]) {
      const lay = layout(phone);
      let seen = 0;
      for (let seed = 1; seed <= 300; seed += 1) {
        const seq = planPodiumPlay(lay, HOME_FACING, 0, rng(seed))!;
        if (!seq.name.includes("rainbow")) continue;
        seen += 1;
        const [there, back] = seq.passes;
        const kicker = there.to;
        const flick = seq.contacts.filter((c) => c.rank === kicker && c.part === "calfL").at(-1)!;
        const f = seq.frame(flick.t).figures[kicker]!;
        const head = toPx(lay.figures[kicker]!, f.c, [248, HEAD_TOP]);
        expect(seq.frame(flick.t).ball!.behind).toBe(true);
        let top = Number.POSITIVE_INFINITY;
        for (let t = flick.t; t < back.t0; t += 0.01) top = Math.min(top, seq.frame(t).ball!.y + seq.frame(t).ball!.d / 2);
        expect(top, seq.name).toBeLessThan(head[1]);
        expect(seq.frame(back.t0).ball!.behind).toBe(false);
        expect(seq.contacts.some((c) => c.rank === kicker && c.part === "lacesR" && Math.abs(c.t - back.t0) < 1e-6)).toBe(true);
      }
      expect(seen).toBeGreaterThan(5);
    }
  }, 30_000);

  it("with only #1 and #2, every play goes to #2; no random path breaks the keys' order", () => {
    const lay = layout(false);
    const pair: PodiumLayout = { figures: { 1: lay.figures[1], 2: lay.figures[2] }, blocks: { 1: lay.blocks[1], 2: lay.blocks[2] } };
    let facing: Facings = { ...HOME_FACING };
    for (let seed = 1; seed <= 400; seed += 1) {
      const seq = planPodiumPlay(pair, facing, seed, rng(seed))!;
      expect(seq.passes.every((p) => p.from === 2 || p.to === 2)).toBe(true);
      expect(seq.frame(seq.duration / 2).figures[3]).toBeUndefined();
      facing = seq.facing;
    }
    expect(facing[1]).toBe(-1);
    for (let seed = 1; seed <= 600; seed += 1) planPodiumPlay(lay, seed % 2 ? HOME_FACING : { 1: -1, 2: 1, 3: -1 }, seed, rng(seed * 7));
  }, 30_000);

  it("alone on the podium, #1 juggles and finishes", () => {
    const lay = layout(true);
    const solo: PodiumLayout = { figures: { 1: lay.figures[1] }, blocks: { 1: lay.blocks[1] } };
    const seq = planPodiumPlay(solo, HOME_FACING, 0, rng(4))!;
    expect(seq.passes).toEqual([]);
    expect(seq.contacts.length).toBeGreaterThan(3);
  }, 30_000);
});
