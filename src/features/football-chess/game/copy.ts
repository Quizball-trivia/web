import type { MessageKey } from "@/lib/i18n/messages";
import { GKI, RULES, SHOT_LV, SIDE, numOf, typeOf } from "../engine/engine";
import type { Answer, FormationId, Knowledge, MatchEvent, MatchState, Move, Role, SetPieceKind, Tactics } from "../engine/types";
import { HUMAN, dirOf, openLines, tacklersOn } from "./helpers";

type GameSub<T> = T extends `footballChess.game.${infer K}` ? K : never;
export type GameKey = GameSub<MessageKey>;
export type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

const POSITION: Record<Role, "keeper" | "defender" | "playmaker" | "winger" | "striker"> = { GK: "keeper", DF: "defender", PM: "playmaker", WG: "winger", ST: "striker" };
const FORM_KEY: Record<FormationId, "balanced" | "fortress" | "counter" | "control" | "strikePair" | "allOut"> = {
  balanced: "balanced", fortress: "fortress", counter: "counter", control: "control", pair: "strikePair", allout: "allOut",
};
const cap = (k: string) => k.charAt(0).toUpperCase() + k.slice(1);

/** Text with one highlighted part: `tpl` holds "{em}" where `em` goes. */
export interface Rich { tpl: string; em?: string; bad?: boolean }
/** A bold lead-in and the rest. */
export interface Lead { b?: string; text: string }
export interface Read { c: "good" | "bad" | "info"; text: string }

/** Every Football Chess string the game builds, in the page's language. */
export function makeCopy(t: Translate, locale: string) {
  const g = (k: GameKey, p?: Record<string, string | number>) => t(`footballChess.game.${k}` as MessageKey, p);
  const cap1 = (x: string) => (x ? x.charAt(0).toLocaleUpperCase(locale) + x.slice(1) : x);
  const roleName = (r: Role) => t(`footballChess.positions.${POSITION[r]}.name` as MessageKey);
  const abbr = (r: Role) => g(`role.${r}.abbr` as GameKey);
  const lvLabel = (lv: number, pen?: boolean | number) => (pen || lv >= 3 ? g("lv.sure") : g("lv.within", { s: RULES.shotT[lv] }));
  const lvText = (lv: number, pen?: boolean | number) => (pen || lv >= 3 ? g("lv.sureText") : g("lv.withinText", { s: RULES.shotT[lv] }));
  const setName = (k: SetPieceKind) => g(`set.${k}` as GameKey);
  const what = (k: SetPieceKind | "keeper") => g(`what.${k}` as GameKey);
  const ref = (s: MatchState, i: number) => g(SIDE(i) === HUMAN ? "feed.yours" : "feed.theirs", { num: numOf(s, i) });
  const dir = (s: MatchState, m: Move & { r: number }) => g(`short.${dirOf(SIDE(m.i), m.r - s.pr[m.i])}` as GameKey);
  const knowName = (k: Knowledge) => g(k === "mirror" ? "know.mirrorShort" : (`know.${k}` as GameKey));
  const tactName = (k: Tactics) => g(`tact.${k}` as GameKey);

  function shotOutcome(s: MatchState, ev: MatchEvent[]) {
    if (ev.find((e) => e.t === "goal")) return g("feed.outGoal");
    const w = ev.find((e) => e.t === "wide"); if (w) return g("feed.outWide", { s: w.need ?? 0 });
    if (ev.find((e) => e.t === "parry")) return g("feed.outParry");
    if (ev.find((e) => e.t === "save")) return g("feed.outSave");
    const b = ev.find((e) => e.t === "block");
    if (b) return g(ev.some((e) => e.t === "corner") ? "feed.outBlockCorner" : "feed.outBlock", { p: ref(s, b.i) });
    return "";
  }

  return {
    g, cap1, roleName, abbr, lvLabel, lvText, setName, what, ref, knowName, tactName,
    title: t("playSeason3.chess.title"),
    back: t("footballChess.back"),
    formName: (id: FormationId) => t(`footballChess.formations.${FORM_KEY[id]}.name` as MessageKey),
    formIdea: (id: FormationId) => t(`footballChess.formations.${FORM_KEY[id]}.idea` as MessageKey),
    knowNote: (k: Knowledge) => g(`know.note${cap(k)}` as GameKey),
    tactNote: (k: Tactics) => g(`tact.note${cap(k)}` as GameKey),

    /** The plain-words label on the target under your finger or pointer. */
    actionText(s: MatchState, m: Move): Rich {
      const nm = (i: number) => numOf(s, i);
      switch (m.k) {
        case "M": return { tpl: g(m.grab ? "aim.grab" : "aim.run") };
        case "D": return { tpl: g("aim.dribble") };
        case "P":
          if (m.x >= 0) return { tpl: g("aim.cut", { num: nm(m.x) }), bad: true };
          if (m.j < 0) return { tpl: g(m.lf ? "aim.over" : "aim.space") };
          if (m.v) return { tpl: g(m.lf ? "aim.loftShot" : "aim.passShot", { num: nm(m.j) }), em: lvText(m.v.lv) };
          return { tpl: g(m.lf ? "aim.loft" : "aim.pass", { num: nm(m.j) }) };
        case "S":
          if (m.x >= 0) return { tpl: typeOf(s, m.x) === "GK" ? g("aim.saved") : g("aim.blocked", { num: nm(m.x) }), bad: true };
          return { tpl: g("aim.shoot"), em: lvText(m.lv, m.pen) };
        case "K": return { tpl: g("aim.tackle", { num: nm(m.j) }) };
        case "F": return { tpl: g("aim.foul", { num: nm(m.j) }) };
        case "CL": return { tpl: g("aim.clear") };
      }
    },

    /** The short line for a planned move in the tray. `st` is the board before it. */
    shortText(s: MatchState, m: Move, st?: MatchState) {
      const n = numOf(s, m.i);
      switch (m.k) {
        case "M": return m.grab ? g("short.grab", { n }) : g("short.run", { n, dir: st ? dir(st, m) : "" }).trim();
        case "D": return g("short.dribble", { n, dir: st ? dir(st, m) : "" }).trim();
        case "P": return m.j >= 0 ? (m.v && m.x < 0 ? g("short.passShot", { n, m: numOf(s, m.j), lv: lvLabel(m.v.lv) }) : g("short.pass", { n, m: numOf(s, m.j) })) : g("short.space", { n });
        case "S": return m.x < 0 ? g("short.shoot", { n, lv: lvLabel(m.lv, m.pen) }) : g(typeOf(s, m.x) === "GK" ? "short.shootSaved" : "short.shootBlocked", { n });
        case "K": return g("short.tackle", { n, m: numOf(s, m.j) });
        case "F": return g("short.foul", { n, m: numOf(s, m.j) });
        case "CL": return g("short.clear", { n });
      }
    },

    /** The match feed's line for a move that happened. */
    describe(s: MatchState, m: Move, ev: MatchEvent[]) {
      const has = (k: string) => ev.some((e) => e.t === k);
      const p = ref(s, m.i);
      let x = "";
      switch (m.k) {
        case "M": x = m.grab ? g("feed.grab", { p }) : g("feed.run", { p, dir: dir(s, m) }); break;
        case "D": x = g("feed.dribble", { p, dir: dir(s, m) }); break;
        case "P": {
          if (m.x >= 0) x = g(has("header") ? "feed.passCutHeader" : "feed.passCut", { p, q: ref(s, m.x) });
          else if (m.j >= 0) { x = g(m.lf ? "feed.loft" : "feed.pass", { p, q: ref(s, m.j) }); if (m.v) x = g("feed.firstTime", { text: x, outcome: shotOutcome(s, ev) }); }
          else x = g("feed.space", { p });
          if (s.rs) x = g("feed.setPrefix", { set: setName(s.rs.t), text: x });
          break;
        }
        case "S": x = g(m.pen ? "feed.penalty" : "feed.shoot", { p, outcome: shotOutcome(s, ev) }); break;
        case "K": x = g("feed.tackle", { p, q: ref(s, m.j) }); break;
        case "F": x = g(has("red") ? "feed.foulRed" : "feed.foulYellow", { p, q: ref(s, m.j) }); break;
        case "CL": x = g("feed.clear", { p }); break;
      }
      if (has("pen")) x = g("feed.penaltyAwarded", { text: x });
      return cap1(x);
    },

    moveCount(a: Answer, allow: number, planned: number) {
      if (!a.ok) return planned ? g("feed.noMoves") : g("feed.holding");
      if (!planned) return g("feed.holding");
      const n = Math.min(allow, planned);
      return n < planned ? g("feed.someMoves", { n, m: planned }) : n === 1 ? g("feed.oneMove") : g("feed.nMoves", { n });
    },

    roleShots(r: Role) {
      if (r === "GK") return g("role.noShots");
      const sh = SHOT_LV[r], lab = (z: number) => (sh[z] >= 0 ? lvLabel(sh[z]) : g("role.noChance"));
      return g("role.shots", { box: lab(0), edge: lab(1), long: lab(2) });
    },

    /** Up to two lines on what matters now. */
    reads(s: MatchState): Read[] {
      const out: Read[] = []; const c = s.bh;
      const nums = (list: number[]) => list.map((x) => g("num", { num: numOf(s, x) })).join(g("reads.or"));
      if (c >= 0 && SIDE(c) !== HUMAN) {
        const ol = openLines(s, c);
        if (ol.length) out.push({ c: "bad", text: g(Math.max(...ol) >= 2 ? "reads.theyShootGood" : "reads.theyShoot", { num: numOf(s, c) }) });
        if (s.rs) out.push({ c: "bad", text: g("reads.theirSet", { set: setName(s.rs.t) }) });
        else if (s.prot !== c) { const th = tacklersOn(s, c); if (th.length) out.push({ c: "good", text: g("reads.canWin", { list: nums(th) }) }); }
      }
      if (c >= 0 && SIDE(c) === HUMAN) {
        if (openLines(s, c).length) out.push({ c: "good", text: g("reads.shotOn", { num: numOf(s, c) }) });
        const th = tacklersOn(s, c);
        if (th.length && !s.rs && s.prot !== c) out.push({ c: "bad", text: g("reads.careful", { list: nums(th), num: numOf(s, c) }) });
      }
      if (c < 0 && s.goal < 0) out.push({ c: "info", text: g("reads.loose") });
      return out.slice(0, 2);
    },

    /** The line under your move tray while you plan. */
    planText(s: MatchState, plan: Move[], sel: number | null): Lead {
      const setp = s.rs && SIDE(s.rs.i) === HUMAN ? s.rs.t : null;
      const n = plan.length + 1, short = " " + g("plan.short");
      if (setp === "pen") return { b: g("plan.penB"), text: g("plan.pen") };
      if (setp === "corner") return { b: g("plan.cornerB"), text: g("plan.corner", { n: typeOf(s, s.rs!.i) === "PM" ? 7 : 6 }) + short };
      if (setp === "free") return { b: g("plan.freeB"), text: g("plan.free") + short };
      if (setp === "throw") return { b: g("plan.throwB"), text: g("plan.throw") + short };
      if (setp === "gk") return { b: g("plan.gkB"), text: g("plan.gk") + short };
      if (s.bh === GKI[HUMAN] && !plan.length) return { b: g("plan.keeperB"), text: g("plan.keeper") + short };
      if (sel != null) {
        const role = roleName(typeOf(s, sel));
        // German capitalises nouns; elsewhere the role reads as a common noun after the number.
        const b = g("plan.playerB", { num: numOf(s, sel), role: locale === "de" ? role : role.toLocaleLowerCase(locale) });
        if (s.bh === sel && (s.drb >> sel) & 1) return { b, text: g("plan.dribbleUsed") };
        return { b, text: g("plan.selected") };
      }
      return n === 1 ? { b: g("plan.startB"), text: g("plan.start") } : { b: g("plan.moveB", { n }), text: g("plan.move") };
    },
  };
}
export type Copy = ReturnType<typeof makeCopy>;
