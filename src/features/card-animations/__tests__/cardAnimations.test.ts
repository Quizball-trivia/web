import { describe, expect, it } from "vitest";
import de from "@/messages/de.json";
import el from "@/messages/el.json";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import fr from "@/messages/fr.json";
import ka from "@/messages/ka.json";
import pt from "@/messages/pt.json";
import ru from "@/messages/ru.json";
import tr from "@/messages/tr.json";
import { FOOT, GROUND_Y, groundPoints } from "@/features/zone-match/zoneMatch.fullBody";
import {
  CARD_ANIMATIONS,
  CARD_ANIMATION_BUNDLE_ITEMS,
  CARD_ANIMATION_FREE_DEFAULT,
  CARD_ANIMATION_IDS,
  cardAnimationSlug,
  isCardAnimationId,
} from "../catalog";
import { BALL_R, idleFrame, legJoints, moveFor, nearLegOverlap, partPoint, playFrame, POSTER, REST_BALL, toWorld, upperPoint, type CardFrame, type Part } from "../moves";

const LOCALES = { de, el, en, es, fr, ka, pt, ru, tr };
const STEP = 0.01;
const times = (duration: number) => Array.from({ length: Math.floor(duration / STEP) + 1 }, (_, i) => i * STEP);
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ankle = (f: CardFrame, side: "L" | "R") => toWorld(f, legJoints(f.body, side).ankle);

describe("card animation catalogue", () => {
  it("one free default; paid ones in the economy bands; slugs match the backend seed", () => {
    expect(CARD_ANIMATIONS.filter((d) => d.rarity === "free").map((d) => d.id)).toEqual([CARD_ANIMATION_FREE_DEFAULT]);
    const band = { common: 1500, rare: 3000, epic: 5000, legendary: 8000 } as const;
    for (const def of CARD_ANIMATIONS) if (def.rarity !== "free" && !def.earned) expect(def.price).toBe(band[def.rarity]);
    // Earned moves are never sold: no price on the web either.
    for (const def of CARD_ANIMATIONS) if (def.earned) expect(def.price).toBe(0);
    expect(cardAnimationSlug("keepy-ups")).toBe("card_anim_keepy_ups");
    expect(cardAnimationSlug("somersault")).toBe("card_anim_somersault");
    expect(CARD_ANIMATION_BUNDLE_ITEMS.every((id) => isCardAnimationId(id))).toBe(true);
    expect(isCardAnimationId("backflip")).toBe(false);
  });

  it("every move is named in all nine locales", () => {
    for (const id of CARD_ANIMATION_IDS) {
      const key = id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
      for (const [locale, messages] of Object.entries(LOCALES)) {
        expect((messages.cardAnimations.names as Record<string, string>)[key], `${locale} ${key}`).toBeTruthy();
      }
    }
  });
});

describe("card animation moves", () => {
  it("each lasts 2–4 s and starts and ends standing by the ball at rest", () => {
    for (const id of CARD_ANIMATION_IDS) {
      const move = moveFor(id);
      expect(move.duration, id).toBeGreaterThanOrEqual(2);
      expect(move.duration, id).toBeLessThanOrEqual(4);
      for (const t of [0, move.duration]) {
        const f = move.frame(t);
        expect(dist([f.ball.x, f.ball.y], REST_BALL), `${id} ball at ${t}`).toBeLessThan(0.5);
        expect(Math.abs(f.lift) + Math.abs(f.shift) + Math.abs(f.tilt), `${id} figure at ${t}`).toBeLessThan(0.01);
        expect(dist(ankle(f, "L"), [FOOT.L, 793]), `${id} left foot at ${t}`).toBeLessThan(2);
        expect(dist(ankle(f, "R"), [FOOT.R, 793]), `${id} right foot at ${t}`).toBeLessThan(2);
      }
    }
  });

  /** What each trick is about: the touches it must make (at least this many of each). */
  const DEFINING: Record<string, Partial<Record<Part, number>>> = {
    "idle-bounce": { soleR: 3, soleL: 3 },
    nod: { soleR: 2 },
    "keepy-ups": { toeR: 1, lacesR: 3, lacesL: 1, thighR: 1 },
    "big-wave": { soleR: 2 },
    groove: { lacesR: 3, lacesL: 1 },
    "header-juggle": { head: 3, shoulderR: 1, lacesR: 2 },
    flex: { soleR: 2 },
    headphones: { head: 1, neck: 2 },
    "finger-spin": { thighR: 1, fingerR: 2 },
    "rainbow-flick": { soleR: 2, calfL: 2, lacesR: 1 },
    somersault: { lacesR: 4 },
    "trophy-polish": { soleR: 2 },
    "rainbow-header": { soleR: 2, calfL: 2, head: 3, lacesR: 1 },
    "golden-juggle": { toeR: 1, lacesR: 2, head: 2, shoulderR: 1, neck: 3 },
    "knee-juggle": { toeR: 1, thighR: 3, thighL: 2, lacesR: 1 },
    "laces-stall": { toeR: 1, lacesR: 5 },
    "chest-trap": { lacesR: 2, chest: 3, thighR: 1 },
    "rabona-lift": { soleR: 2, toeL: 1, head: 1, lacesR: 1 },
    "shoulder-roll": { head: 1, shoulderR: 2, shoulderL: 1, lacesR: 1 },
    "scorpion-kick": { lacesR: 4, soleR: 1, chest: 3 },
  };

  it("each trick makes its defining touches", () => {
    for (const id of CARD_ANIMATION_IDS) {
      const count: Partial<Record<Part, number>> = {};
      for (const c of moveFor(id).contacts) count[c.part] = (count[c.part] ?? 0) + 1;
      for (const [part, n] of Object.entries(DEFINING[id])) expect(count[part as Part] ?? 0, `${id} ${part}`).toBeGreaterThanOrEqual(n!);
    }
  });

  it("as drawn (blend included), the ball is on the body part at every touch and all along every carry", () => {
    for (const id of CARD_ANIMATION_IDS) {
      const move = moveFor(id);
      const checks = [
        ...move.contacts,
        ...move.carried.flatMap((c) => times(c.t1 - c.t0).map((d) => ({ t: c.t0 + d, part: c.part }))),
      ];
      for (const headTop of [undefined, -60, -4]) {
        for (const c of checks) {
          const f = playFrame(id, c.t, 3.7, headTop);
          expect(dist([f.ball.x, f.ball.y], partPoint(f, c.part, headTop)), `${id} ${c.part} @${c.t.toFixed(2)} hair ${headTop}`).toBeLessThan(4);
        }
      }
    }
  });

  it("Around the World: the boot really goes round the ball — across its front, then round behind it", () => {
    const move = moveFor("groove");
    const spells = { front: false, back: false };
    for (const t of times(move.duration)) {
      const f = move.frame(t);
      if (t < 1.15 || t > 1.65 || nearLegOverlap(f, [f.ball.x, f.ball.y]) <= 10) continue;
      if (f.ball.behind) spells.front = true;
      else spells.back = true;
    }
    expect(spells).toEqual({ front: true, back: true });
  });

  it("nothing goes into the grass: not the ball, a stud, a knee or the head", () => {
    for (const id of CARD_ANIMATION_IDS) {
      const move = moveFor(id);
      for (const t of times(move.duration)) {
        const f = move.frame(t);
        expect(Number.isFinite(f.ball.x) && Number.isFinite(f.ball.y) && Number.isFinite(f.ball.rot), `${id} @${t}`).toBe(true);
        expect(f.ball.y + BALL_R, `${id} ball @${t}`).toBeLessThanOrEqual(GROUND_Y + 1);
        const low = Math.max(...groundPoints(f.body).map((p) => toWorld(f, p)[1]));
        expect(low, `${id} legs @${t}`).toBeLessThanOrEqual(GROUND_Y + 2);
        expect(toWorld(f, upperPoint(f.body, [244, 120]))[1] + 110, `${id} head @${t}`).toBeLessThanOrEqual(GROUND_Y + 2);
      }
    }
  });

  it("the ball never passes through his head, except where it touches it (default hair, a tall afro, a buzz cut)", () => {
    for (const [id, headTop] of CARD_ANIMATION_IDS.flatMap((id) => [undefined, -60, -4].map((h) => [id, h] as const))) {
      const move = moveFor(id, headTop);
      const near = (t: number) => move.contacts.some((c) => ["head", "shoulderR", "shoulderL", "neck", "fingerR"].includes(c.part) && Math.abs(c.t - t) < 0.06);
      for (const t of times(move.duration)) {
        const f = move.frame(t);
        if (f.ball.behind || near(t) || f.ball.opacity < 0.5) continue;
        const head = toWorld(f, upperPoint(f.body, [244, 120]));
        // The head's art is ~112 across its half-width: the ball may graze the hair, never sit inside the face.
        expect(dist([f.ball.x, f.ball.y], head), `${id} @${t.toFixed(2)}`).toBeGreaterThan(BALL_R + 60);
      }
    }
  });

  it("the ball's depth doesn't flicker, and goes behind him where a leg or his body covers it", () => {
    const behindSomewhere = new Set<string>();
    for (const id of CARD_ANIMATION_IDS) {
      const move = moveFor(id);
      const seq = times(move.duration).map((t) => move.frame(t).ball.behind);
      if (seq.some(Boolean)) behindSomewhere.add(id);
      // Every spell between two changes lasts at least 0.1 s.
      const changes = seq.flatMap((v, i) => (i > 0 && v !== seq[i - 1] ? [i] : []));
      for (let k = 1; k < changes.length; k += 1) expect(changes[k] - changes[k - 1], `${id} spell @${(changes[k - 1] * STEP).toFixed(2)}`).toBeGreaterThanOrEqual(10);
      expect(seq[0], `${id} starts in front`).toBe(false);
      expect(seq[seq.length - 1], `${id} ends in front`).toBe(false);
    }
    // A step-over plants the near boot beside it; the rainbow goes up his back; around the world circles behind it.
    for (const id of ["big-wave", "rainbow-flick", "groove", "keepy-ups"]) expect(behindSomewhere.has(id), id).toBe(true);
  });

  it("blends out of the idle and back into it", () => {
    for (const id of CARD_ANIMATION_IDS) {
      const move = moveFor(id);
      const now = 12.3;
      for (const t of [0, move.duration]) {
        const a = playFrame(id, t, now).body;
        const b = idleFrame(now).body;
        for (const k of ["hipL", "kneeL", "hipR", "kneeR", "lean", "bodyX", "bodyY"] as const) expect(a[k], `${id} ${k} @${t}`).toBeCloseTo(b[k], 1);
      }
    }
  });

  it("the idle breathes and shifts its weight but keeps both boots planted and the ball still", () => {
    const a = idleFrame(0);
    const b = idleFrame(1.2);
    expect(a.body.bodyX).not.toBeCloseTo(b.body.bodyX, 1);
    for (const f of [a, b, POSTER]) {
      expect(dist(ankle(f, "L"), [FOOT.L, 793])).toBeLessThan(1);
      expect(dist(ankle(f, "R"), [FOOT.R, 793])).toBeLessThan(1);
      expect([f.ball.x, f.ball.y]).toEqual(REST_BALL);
    }
  });
});
