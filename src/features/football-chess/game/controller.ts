import {
  FORM_BY, FORMATIONS, GKI, LINEUP, MOVES, RULES, SIDE, TS, W, applyKickoff, applyRaw, botAnswer, botKickoff, clone, kickoff, KNOW,
  koPasses, legalFor, mkMatch, numOf, planAhead, resolveRound, typeOf,
} from "../engine/engine";
import type { AiClient } from "../engine/aiClient";
import type { Answer, FormationId, Knowledge, Lineup, MatchEvent, MatchState, Move, Plan, Tactics } from "../engine/types";
import type { ChessQuestion } from "../questions";
import type { Copy } from "./copy";
import {
  CPU, HUMAN, KO_T, PLAN_T, QUIZ_T, ROUNDS, allowed, humanModel, isTarget, minute, planShotTimes, rowMaxOf, shuffle, validPos,
  type MatchStats,
} from "./helpers";

export type Mode = "lobby" | "match" | "over";
export type Phase = "plan" | "quiz" | "resolve" | "done";
export type TipKey = "ko" | "start" | "select" | "shoot" | "tackle" | "gold" | "more" | "drib1" | "dead";
export type TrayMark = "" | "lost" | "ok" | "late" | "gone" | "cut";
export type Hit = { f: number; r: number; gf?: undefined } | { gf: number; f?: undefined; r?: undefined };
export interface Trail { side: number; st: MatchState; m: Move; n: number }
export interface FeedEntry {
  min: number;
  who?: number;
  text?: string;
  big?: boolean;
  round?: { n: number; you: Answer; rival: Answer; counts: [string, string] };
}
export interface Banner { key: number; txt: string; sub: string; cls: "" | "big" | "card" | "red" | "cardplay" }
export interface QuizView {
  key: number;
  q: ChessQuestion;
  opts: Array<{ a: string; ok: boolean }>;
  marks: number[];
  ns: [number, number];
  round: number;
  start: number;
  picked: number | null;
  verdict: { you: Answer; cpu: Answer; at: number } | null;
}
interface Drag { i: number; x: number; y: number; moved: boolean; wasSel: boolean; onTarget: boolean; pid: number }
interface PointerLike { button?: number; clientX: number; clientY: number; pointerId: number }

const STORE = { lineup: "qb.footballChess.lineup", rival: "qb.footballChess.rival", tips: "qb.footballChess.tips" };
const store = {
  get<T>(k: string): T | null { try { return JSON.parse(localStorage.getItem(k) ?? "null") as T; } catch { return null; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const KNOWS: Knowledge[] = ["rookie", "pro", "legend", "mirror"];
const TACTS: Tactics[] = ["basic", "solid", "smart", "master"];
const ABORT = Symbol("abort");
const BAN: Partial<Record<string, [string, Banner["cls"]?]>> = {
  header: ["ban.header"], goal: ["ban.goal", "big"], int: ["ban.int"], tackle: ["ban.tackle"], yellow: ["ban.yellow", "card"], red: ["ban.red", "red"],
  free: ["set.free"], pen: ["set.pen"], corner: ["set.corner"], throw: ["set.throw"], block: ["ban.block"], save: ["ban.save"], parry: ["ban.save"], wide: ["ban.wide"],
};

/**
 * One local match against the computer, exactly as the prototype runs it: line-up, kick-off, plan (30 s), the question
 * (12 s), then the round played back beat by beat. Holds all game state; the React screens only draw it and forward input.
 */
export class ChessController {
  // what the screens read
  mode: Mode = "lobby";
  s: MatchState | null = null;
  form: { id: FormationId; pos: Array<[number, number]> };
  know: Knowledge = "pro";
  tact: Tactics = "smart";
  kick = 0;
  editSel: number | null = null;
  tipSeen: Partial<Record<TipKey, 1>>;
  tip: TipKey | null = null;
  plan: Move[] = [];
  ps: MatchState | null = null;
  planS: MatchState | null = null;
  phase: Phase = "plan";
  sel: number | null = null;
  inspect: number | null = null;
  legal: Move[] = [];
  trails: Trail[] = [];
  feed: FeedEntry[] = [];
  space = false;
  stats: MatchStats | null = null;
  busy = false;
  committed = false;
  cpuReady = false;
  ko: false | "plan" | "play" = false;
  koSide = -1;
  koMove: { m: Move; st: MatchState } | null = null;
  timeUp = false;
  beat = -1;
  trayMark: TrayMark[] | null = null;
  youOk: boolean | null = null;
  view: MatchState;
  quiz: QuizView | null = null;
  banner: Banner | null = null;
  burst: { key: number; side: number; parts: Array<{ x: number; y: number; r: number; d: number; c: string }> } | null = null;
  goalBall: { gf: number; side: number } | null = null;
  planClock: { tok: number; secs: number; start: number } | null = null;
  preview: { i: number; m: Move; st: MatchState } | null = null;
  hov: string | null = null;
  readonly reducedMotion: boolean;
  version = 0;

  private rt = 0;
  private cpuPlanP: Promise<Plan> | null = null;
  private questions: ChessQuestion[] = [];
  private nextQuestions: ChessQuestion[] | null = null;
  /** Matches started on this page. */
  matches = 0;
  private order: number[] = [];
  private qi = 0;
  private bnrTok = 0;
  private burstTok = 0;
  private drag: Drag | null = null;
  private tapGuard: { i: number; wasSel: boolean } | null = null;
  private swallow = false;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private quizResolve: ((r: [Answer, Answer]) => void) | null = null;
  private quizCpu: Answer | null = null;
  private verdictDone: (() => void) | null = null;
  private listeners = new Set<() => void>();
  private lobbyCache: { key: string; s: MatchState } | null = null;

  private aiClient: AiClient | null = null;

  constructor(private makeAi: () => AiClient, public copy: Copy, questions: ChessQuestion[], private rng: () => number = Math.random) {
    this.questions = questions;
    const saved = store.get<{ id: FormationId; pos: unknown }>(STORE.lineup);
    if (saved && FORM_BY[saved.id]) this.form = { id: saved.id, pos: validPos(saved.pos, saved.id) ? saved.pos : this.defaultPos(saved.id) };
    else this.form = { id: "balanced", pos: this.defaultPos("balanced") };
    const rival = store.get<{ know: Knowledge; tact: Tactics }>(STORE.rival);
    if (rival && KNOWS.includes(rival.know) && TACTS.includes(rival.tact)) { this.know = rival.know; this.tact = rival.tact; }
    this.tipSeen = store.get<Partial<Record<TipKey, 1>>>(STORE.tips) || {};
    this.reducedMotion = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this.view = this.setupState();
  }

  /* ---------- store plumbing ---------- */
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
  getVersion = () => this.version;
  private emit() { this.version++; for (const fn of this.listeners) fn(); }
  /** The page's language changed: new lines use it (lines already in the feed stay as they were). */
  setCopy(copy: Copy) { if (copy !== this.copy) { this.copy = copy; this.emit(); } }
  /** Stops every timer and the computer's worker; the match can't continue after this. */
  dispose() {
    this.rt++;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    this.aiClient?.dispose();
    this.aiClient = null;
  }
  private get ai() { return (this.aiClient ??= this.makeAi()); }
  private later(fn: () => void, ms: number) { const t = setTimeout(() => { this.timers.delete(t); fn(); }, ms); this.timers.add(t); return t; }
  private sleep(ms: number) { return new Promise<void>((res) => { this.later(res, ms); }); }

  /* ---------- helpers ---------- */
  private defaultPos(id: FormationId) { return FORM_BY[id].pos.map((a) => [a[0], a[1]] as [number, number]); }
  myForm(): Lineup { const f = FORM_BY[this.form.id]; return { id: f.id, roles: f.roles.slice(), nums: f.nums.slice(), pos: this.form.pos.map((a) => [a[0], a[1]] as [number, number]) }; }
  private setupState() {
    const key = this.form.id + JSON.stringify(this.form.pos);
    if (this.lobbyCache?.key === key) return this.lobbyCache.s;
    const s = mkMatch(this.myForm(), LINEUP, 0); kickoff(s, 0, true);
    this.lobbyCache = { key, s };
    return s;
  }
  private humanModel() { return humanModel(this.stats); }
  // the rival's own knowledge; "Like me" copies your record
  private botKnowledge() { return this.know === "mirror" ? this.humanModel() : KNOW[this.know]; }
  planning() { return this.mode === "match" && this.phase === "plan" && !this.committed && !this.busy; }
  /** The board you plan on: the real one with your planned moves already played. */
  PS() { return this.planning() && this.ps ? this.ps : this.s!; }
  canPlanMore() { return this.planning() && this.plan.length < MOVES && !!this.ps && this.ps.goal < 0; }
  get usesWorker() { return this.ai.usesWorker; }
  /** States before each planned move (where each arrow starts). */
  planStates() {
    const out: MatchState[] = []; let cur = clone(this.planS || this.s!); cur.turn = HUMAN; cur.tA = [0, 0];
    for (const m of this.plan) { out.push(cur); const r = applyRaw(cur, m); cur = r.n; cur.turn = HUMAN; cur.prot = -1; }
    return out;
  }
  // the move a tap or drop on (f,r) means; a dribble or run wins over a pass into the same square, and a pass into space that would be cut out isn't offered
  pickMove(i: number, f: number, r: number) {
    const s = this.PS();
    const c = this.legal.filter((x) => x.i === i && isTarget(s, x, f, r) && !(x.k === "P" && x.j < 0 && x.x >= 0));
    return c.find((x) => x.k === "D" || x.k === "M") || c[0] || null;
  }
  dropMove(i: number, hit: Hit | null): Move | null {
    if (!hit) return null;
    if (hit.gf != null) return this.legal.find((x) => x.i === i && x.k === "S" && x.gf === hit.gf) || null;
    return this.pickMove(i, hit.f, hit.r);
  }

  /* ---------- tips ---------- */
  seen(k: TipKey) { if (!this.tipSeen[k]) { this.tipSeen[k] = 1; store.set(STORE.tips, this.tipSeen); } }
  dismissTip() { if (this.tip) this.seen(this.tip); this.render(); }
  private maybeTip() {
    let k: TipKey | null = null;
    const T = this.tipSeen;
    if (this.canPlanMore()) {
      const mine = this.sel != null ? this.legal.filter((m) => m.i === this.sel) : [];
      const ps = this.ps;
      if (this.ko) { if (!T.ko) k = "ko"; }
      else if (!T.dead && !this.plan.length && ps && ((ps.rs && SIDE(ps.rs.i) === HUMAN && ps.rs.t !== "ko") || ps.bh === GKI[HUMAN])) k = "dead";
      else if (!T.start && this.sel == null && !this.plan.length) k = "start";
      else if (this.sel != null && !T.select) k = "select";
      else if (!T.drib1 && this.sel != null && ps && ps.bh === this.sel && (ps.drb >> this.sel) & 1) k = "drib1";
      else if (!T.shoot && mine.some((m) => m.k === "S")) k = "shoot";
      else if (!T.gold && mine.some((m) => m.k === "P" && m.v && m.x < 0)) k = "gold";
      else if (!T.tackle && mine.some((m) => m.k === "K" || m.k === "F")) k = "tackle";
      else if (!T.more && this.plan.length === 1) k = "more";
    }
    this.tip = k;
  }

  /* ---------- render: work out what the screens show, then tell them ---------- */
  render(o?: { goal?: { gf: number; side: number } }) {
    const lobby = this.mode === "lobby";
    const showPlan = this.mode === "match" && (this.phase === "plan" || this.phase === "quiz") && this.ps;
    const s = lobby ? this.setupState() : showPlan ? this.ps! : this.s!;
    this.view = s;
    const legal = this.canPlanMore() ? legalFor(s, HUMAN) : [];
    this.legal = legal;
    if (this.sel != null && !legal.some((m) => m.i === this.sel)) this.sel = null;
    if (this.canPlanMore() && this.sel == null) {
      if (s.rs && SIDE(s.rs.i) === HUMAN && legal.some((m) => m.i === s.rs!.i)) this.sel = s.rs.i;
      else if (s.bh === GKI[HUMAN] && legal.some((m) => m.i === GKI[HUMAN])) this.sel = GKI[HUMAN];
    }
    this.goalBall = o?.goal ?? null;
    if (lobby) this.tip = null; else this.maybeTip();
    this.emit();
  }

  /* ---------- line-up ---------- */
  pickFormation(id: FormationId) {
    if (!FORM_BY[id]) return;
    this.form = { id, pos: this.defaultPos(id) }; this.editSel = null; store.set(STORE.lineup, this.form); this.render();
  }
  resetPositions() { this.form = { id: this.form.id, pos: this.defaultPos(this.form.id) }; this.editSel = null; store.set(STORE.lineup, this.form); this.render(); }
  setKnow(v: Knowledge) { this.know = v; store.set(STORE.rival, { know: this.know, tact: this.tact }); this.render(); }
  setTact(v: Tactics) { this.tact = v; store.set(STORE.rival, { know: this.know, tact: this.tact }); this.render(); }
  setKick(v: number) { this.kick = v; this.render(); }
  toggleSpace() { this.space = !this.space; this.render(); }
  rowMax() { return this.editSel != null ? rowMaxOf(this.form.id, this.editSel) : 4; }
  private editClick(f: number, r: number) {
    const s = this.view; const g = s.grid[f + r * W];
    if (g >= 1 && g < TS) { this.editSel = this.editSel === g - 1 ? null : g - 1; this.render(); return; }
    if (this.editSel != null && g < 0 && r >= 1 && r <= rowMaxOf(this.form.id, this.editSel)) {
      this.form.pos[this.editSel] = [f, r]; this.form = { ...this.form, pos: this.form.pos.slice() }; this.editSel = null; store.set(STORE.lineup, this.form); this.render(); return;
    }
    this.editSel = null; this.render();
  }

  /* ---------- planning input: each drop or tap adds the next move ---------- */
  clearPreview() { if (this.preview || this.hov) { this.preview = null; this.hov = null; this.emit(); } }
  private showPreview(s: MatchState, i: number, m: Move | null, hovKey: string | null) {
    const same = this.preview?.m === m && this.hov === hovKey;
    this.preview = m ? { i, m, st: s } : null; this.hov = m ? hovKey : null;
    if (!same) this.emit();
  }
  hover(hit: Hit | null) {
    if (this.drag) return;
    if (!this.canPlanMore() || this.sel == null) { this.clearPreview(); return; }
    this.showPreview(this.PS(), this.sel, this.dropMove(this.sel, hit), null);
  }
  unhover() { if (!this.drag) this.clearPreview(); }
  docPointerDown() { this.swallow = false; }
  pointerDown(ev: PointerLike, f: number, r: number) {
    if (this.mode === "lobby" || !this.canPlanMore()) return;
    if (ev.button != null && ev.button !== 0) return;
    const s = this.PS(), g = s.grid[f + r * W];
    if (g < 0 || SIDE(g) !== HUMAN || !this.legal.some((m) => m.i === g)) return;
    // pressing a teammate who is a target of the selected player: a tap means "pass to him", a drag means "move him"
    const onTarget = this.sel != null && this.sel !== g && !!this.pickMove(this.sel, f, r);
    this.drag = { i: g, x: ev.clientX, y: ev.clientY, moved: false, wasSel: this.sel === g, onTarget, pid: ev.pointerId };
    if (!onTarget) { this.sel = g; this.inspect = null; this.render(); }
  }
  pointerMove(ev: PointerLike, hit: Hit | null, hitKey: string | null) {
    const d = this.drag;
    if (!d || ev.pointerId !== d.pid) return;
    if (!this.canPlanMore()) { this.drag = null; this.clearPreview(); return; }
    if (!d.moved) {
      if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) <= 9) return;
      d.moved = true;
      if (this.sel !== d.i) { this.sel = d.i; this.inspect = null; this.render(); }
    }
    const m = this.dropMove(d.i, hit);
    this.showPreview(this.PS(), d.i, m, m ? hitKey : null);
  }
  pointerUp(ev: PointerLike, hit: Hit | null) {
    const d = this.drag;
    if (!d || ev.pointerId !== d.pid) return;
    this.drag = null; this.clearPreview();
    if (!d.moved) { if (!d.onTarget) this.tapGuard = { i: d.i, wasSel: d.wasSel }; return; } // the click that follows does the rest
    this.swallow = true; // a click that comes straight after this drop belongs to the drag, not to a new tap
    if (!this.canPlanMore()) return;
    const m = this.dropMove(d.i, hit);
    if (m) this.addMove(m); else this.render();
  }
  pointerCancel() { this.drag = null; this.clearPreview(); }
  get dragging() { return this.drag?.moved ? this.drag.i : null; }
  cellClick(f: number, r: number) {
    if (this.swallow) { this.swallow = false; return; }
    if (this.mode === "lobby") { this.editClick(f, r); return; }
    if (!this.canPlanMore()) return;
    const s = this.PS(), g = s.grid[f + r * W];
    const guard = this.tapGuard; this.tapGuard = null;
    if (guard && guard.i === g) { this.sel = guard.wasSel ? null : g; this.inspect = null; if (this.sel != null) this.seen("start"); this.preview = null; this.hov = null; this.render(); return; }
    if (this.sel != null) { const m = this.pickMove(this.sel, f, r); if (m) { this.addMove(m); return; } }
    if (g >= 0 && SIDE(g) === HUMAN) { this.sel = this.sel === g ? null : g; this.inspect = null; if (this.sel != null) this.seen("start"); }
    else if (g >= 0) { this.inspect = this.inspect === g ? null : g; }
    else { this.sel = null; this.inspect = null; }
    this.preview = null; this.hov = null; this.render();
  }
  goalClick(gf: number) {
    if (this.swallow) { this.swallow = false; return; }
    if (!this.canPlanMore()) return;
    const s = this.PS(), who = this.sel != null ? this.sel : s.bh;
    const m = this.legal.find((x) => x.i === who && x.k === "S" && x.gf === gf);
    if (m) this.addMove(m);
  }
  // add a move to the plan; the third move (or a planned shot that ends the attack) locks the plan in
  addMove(m: Move) {
    if (!this.canPlanMore()) return;
    if (this.ko === "plan") { void this.doKickoff(m, HUMAN); return; }
    const ps = this.ps;
    if (ps && ((ps.rs && SIDE(ps.rs.i) === HUMAN) || ps.bh === GKI[HUMAN])) this.seen("dead");
    if (ps && (ps.drb >> m.i) & 1) this.seen("drib1");
    this.plan.push(m);
    this.seen("start"); this.seen("select");
    if (m.k === "S") this.seen("shoot"); if (m.k === "K" || m.k === "F") this.seen("tackle"); if (m.k === "P" && m.v) this.seen("gold"); if (this.plan.length >= 2) this.seen("more");
    this.ps = planAhead(this.s!, HUMAN, this.plan);
    const s = this.ps;
    this.sel = null; this.inspect = null; this.tapGuard = null; this.preview = null; this.hov = null;
    if (m.k === "P" && m.j >= 0 && s.bh === m.j && typeOf(s, m.j) !== "GK") this.sel = m.j;
    else if ((m.k === "D" || m.k === "K") && s.bh === m.i) this.sel = m.i;
    if (this.plan.length >= MOVES || s.goal >= 0) { this.lockPlan(); return; }
    this.render();
  }
  undoMove() {
    if (!this.planning() || !this.plan.length) return;
    this.plan.pop(); this.ps = planAhead(this.s!, HUMAN, this.plan); this.sel = null; this.inspect = null; this.tapGuard = null; this.preview = null; this.hov = null;
    this.render();
  }
  deselect() { this.sel = null; this.inspect = null; this.preview = null; this.hov = null; this.render(); }
  onKey(e: { key: string; preventDefault(): void }) {
    if (this.phase === "quiz" && this.quiz) {
      const k = ["1", "2", "3", "4"].indexOf(e.key);
      if (!this.quiz.verdict && this.quiz.picked == null) { if (k >= 0) { e.preventDefault(); this.answer(k); } }
      else if (this.quiz.verdict && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); this.skipVerdict(); }
      return;
    }
    if (!this.planning()) return;
    if (e.key === "h" || e.key === "H" || e.key === "Enter") { e.preventDefault(); this.lockPlan(); }
    else if (e.key === "Backspace" || e.key === "z" || e.key === "Z") { e.preventDefault(); this.undoMove(); }
    else if (e.key === "Escape") this.deselect();
  }

  /* ---------- match flow ---------- */
  leaveMatch() {
    this.rt++; this.closeQuiz();
    this.banner = null; this.burst = null; this.drag = null; this.preview = null; this.hov = null; this.planClock = null;
    this.mode = "lobby"; this.busy = false; this.committed = false; this.phase = "plan"; this.ko = false; this.koMove = null; this.timeUp = false;
    this.trails = []; this.sel = null; this.inspect = null; this.plan = []; this.ps = null; this.beat = -1;
    this.render();
  }
  /** The questions of the next match (the one being played keeps its own). */
  setNextQuestions(questions: ChessQuestion[]) { if (questions.length) this.nextQuestions = questions; }
  /** Drops a waiting set (it was loaded for another language). */
  clearNextQuestions() { this.nextQuestions = null; }
  startMatch() {
    this.closeQuiz();
    this.matches++;
    if (this.nextQuestions) { this.questions = this.nextQuestions; this.nextQuestions = null; }
    const cpuForm = FORMATIONS[Math.floor(this.rng() * FORMATIONS.length)];
    this.s = mkMatch(this.myForm(), cpuForm, this.kick);
    this.order = shuffle(this.questions.map((_, i) => i), this.rng); this.qi = 0;
    const c = this.copy;
    this.feed = [{ min: 0, text: `${c.g("feed.start", { you: c.formName(this.form.id), ys: FORM_BY[this.form.id].shape, rival: c.formName(cpuForm.id), rs: cpuForm.shape })} ${c.g(this.kick === HUMAN ? "feed.youKick" : "feed.rivalKick")}` }];
    this.trails = []; this.timeUp = false; this.stats = { right: 0, asked: 0, time: 0, moves: 0, cpuRight: 0, shots: 0 }; this.editSel = null;
    this.mode = "match"; this.nextRound();
  }
  backToLobby() { this.closeQuiz(); this.mode = "lobby"; this.busy = false; this.render(); }
  // the rival plans at the same moment you do; with a worker that happens in the background from the start of the round
  private cpuPlanFor(tok: number): Promise<Plan | null> {
    if (tok !== this.rt) return Promise.resolve(null);
    if (!this.cpuPlanP) {
      const k = this.botKnowledge(), h = this.humanModel();
      const p = this.ai.plan(clone(this.s!), CPU, { tact: this.tact, acc: k.acc, t: k.t, oppAcc: h.acc, oppT: h.t });
      this.cpuPlanP = p;
      void p.then(() => { if (this.rt === tok && this.phase === "plan") { this.cpuReady = true; this.emit(); } });
    }
    return this.cpuPlanP;
  }
  private newRound() {
    const tok = ++this.rt;
    this.plan = []; this.planS = this.s; this.ps = planAhead(this.s!, HUMAN, []); this.phase = "plan"; this.sel = null; this.inspect = null; this.busy = false; this.committed = false; this.tapGuard = null; this.beat = -1;
    this.cpuReady = false; this.cpuPlanP = null; this.trayMark = null; this.youOk = null;
    if (this.ai.usesWorker) void this.cpuPlanFor(tok);
    this.startPlanClock(tok);
    this.render();
  }
  // kick-off: one pass back into your own half, with no question, before the round starts
  private nextRound() { if (RULES.koBack && this.s!.rs && this.s!.rs.t === "ko") this.beginKickoff(); else this.newRound(); }
  private beginKickoff() {
    const s = this.s!; const ks = SIDE(s.rs!.i);
    if (!koPasses(s).length) { s.rs = null; this.newRound(); return; }
    if (ks !== HUMAN) { void this.doKickoff(botKickoff(s, ks, { tact: this.tact }, this.rng)!, ks); return; }
    const tok = ++this.rt;
    this.ko = "plan"; this.koSide = ks; this.koMove = null; this.trails = [];
    this.plan = []; this.planS = s; this.ps = planAhead(s, HUMAN, []); this.phase = "plan"; this.sel = s.rs!.i; this.inspect = null; this.busy = false; this.committed = false; this.tapGuard = null; this.beat = -1;
    this.cpuReady = false; this.cpuPlanP = null; this.trayMark = null; this.youOk = null;
    this.startPlanClock(tok, KO_T);
    this.render();
  }
  private async doKickoff(m: Move, side: number) {
    const tok = ++this.rt, live = () => tok === this.rt && this.mode === "match";
    this.planClock = null;
    if (side === HUMAN) this.seen("ko");
    const st = this.s!;
    this.ko = "play"; this.koSide = side; this.koMove = null; this.phase = "resolve"; this.committed = true; this.busy = true;
    this.plan = []; this.ps = null; this.trayMark = null; this.beat = -1; this.trails = []; this.sel = null; this.inspect = null; this.tapGuard = null; this.preview = null; this.hov = null;
    if (side !== HUMAN) { this.render(); await this.sleep(this.reducedMotion ? 150 : 550); if (!live()) return; }
    const r = applyKickoff(st, m);
    this.trails = [{ side, st, m, n: 0 }]; this.s = r.n; this.koMove = { m, st };
    const c = this.copy;
    if (m.k === "P") this.feed.push({ min: minute(st.ply), who: side, text: c.g(m.lf ? "feed.koLoft" : "feed.koPass", { p: c.ref(st, m.i), q: c.ref(st, m.j) }) });
    this.render();
    await this.sleep(this.reducedMotion ? 250 : 900);
    if (!live()) return;
    this.ko = false; this.koMove = null; this.trails = [];
    this.newRound();
  }
  private startPlanClock(tok: number, secs = PLAN_T) {
    this.planClock = { tok, secs, start: performance.now() };
    this.later(() => {
      if (this.rt !== tok || this.phase !== "plan" || this.committed || this.mode !== "match") return;
      if (this.drag) { this.drag = null; this.preview = null; this.hov = null; }
      this.lockPlan();
    }, secs * 1000);
  }
  lockPlan() {
    if (!this.planning()) return;
    if (this.ko === "plan") {
      const m = botKickoff(this.s!, HUMAN, { tact: "smart" }, this.rng);
      if (m) void this.doKickoff(m, HUMAN); else { this.ko = false; this.s!.rs = null; this.newRound(); }
      return;
    }
    this.committed = true; this.sel = null; this.inspect = null; this.tapGuard = null; this.planClock = null; this.preview = null; this.hov = null;
    if (this.plan.length) this.seen("more");
    void this.roundAfterCommit(this.rt);
  }
  private drawQ() { const k = this.order[this.qi % this.order.length]; this.qi++; return this.questions[k]; }
  private async roundAfterCommit(tok: number) {
    const live = () => tok === this.rt && this.mode === "match";
    this.busy = true;
    const s = this.s!;
    const hp: Plan = { moves: this.plan.slice() };
    this.render();
    const cp: Plan = { moves: [], ...(await this.cpuPlanFor(tok)) };
    if (!live()) return;
    this.phase = "quiz"; this.render();
    const res = await this.runQuiz([hp.moves.length, cp.moves.length], planShotTimes(hp.moves));
    if (!live()) return;
    this.phase = "resolve"; this.ps = null; this.render();
    try { await this.playRound(s, [hp, cp], res, () => { if (tok !== this.rt || this.mode !== "match") throw ABORT; }); }
    catch (e) { if (e !== ABORT) throw e; }
  }

  /* ---------- the question: over the pitch, one tap to answer, the result shows inline ---------- */
  private runQuiz(ns: [number, number], marks: number[]) {
    return new Promise<[Answer, Answer]>((resolve) => {
      const kn = this.botKnowledge();
      this.quizCpu = botAnswer(kn.acc, kn.t, this.rng);
      const q = this.drawQ();
      const opts = shuffle([q.correct, ...q.wrong].map((a, k) => ({ a, ok: k === 0 })), this.rng);
      this.quiz = { key: this.rt * 100 + this.qi, q, opts, marks, ns, round: this.s!.ply + 1, start: performance.now(), picked: null, verdict: null };
      this.quizResolve = resolve;
      const key = this.quiz.key;
      this.later(() => { if (this.quiz?.key === key && this.quiz.picked == null) this.finishQuiz(-1, QUIZ_T); }, QUIZ_T * 1000);
      this.emit();
    });
  }
  answer(k: number) {
    const q = this.quiz;
    if (!q || q.picked != null || q.verdict) return;
    this.finishQuiz(k, Math.min(QUIZ_T, (performance.now() - q.start) / 1000));
  }
  private finishQuiz(k: number, el: number) {
    const q = this.quiz; if (!q || q.verdict) return;
    q.picked = k;
    const ok = k >= 0 && q.opts[k].ok;
    const st = this.stats!;
    st.asked++;
    const t = Math.round(el * 10) / 10;
    if (ok) { st.right++; st.time += t; }
    const cpu = this.quizCpu!;
    if (cpu.ok) st.cpuRight++;
    const you: Answer = { ok, t };
    q.verdict = { you, cpu, at: performance.now() };
    const resolve = this.quizResolve; this.quizResolve = null;
    const key = q.key;
    let fin = false;
    const done = () => {
      if (fin) return; fin = true; this.verdictDone = null;
      if (this.quiz?.key !== key) return;
      this.quiz = null;
      resolve?.([you, cpu]);
    };
    this.verdictDone = done;
    this.later(done, this.reducedMotion ? 900 : you.ok || cpu.ok ? 1600 : 1100);
    this.emit();
  }
  /** Tap (after a beat) or Enter skips the verdict. */
  skipVerdict() { const v = this.quiz?.verdict; if (v && performance.now() - v.at > 150) this.verdictDone?.(); }
  private closeQuiz() { this.quiz = null; this.quizResolve = null; this.verdictDone = null; }

  /* ---------- banners ---------- */
  private async showBanner(txt: string, sub: string, cls: Banner["cls"], ms?: number) {
    const k = ++this.bnrTok;
    this.banner = { key: k, txt, sub, cls }; this.emit();
    await this.sleep(this.reducedMotion ? 400 : ms || 650);
    if (k === this.bnrTok) { this.banner = null; this.emit(); }
  }
  private celebrate(side: number) {
    if (this.reducedMotion) return;
    const cols = side === HUMAN ? ["#1645FF", "#8FA6FF", "#FFFFFF", "#FFE500"] : ["#FF4B4B", "#FF8A8A", "#FFFFFF", "#FFE500"];
    const parts = Array.from({ length: 34 }, (_, k) => {
      const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 170;
      return { x: Math.round(Math.cos(a) * d), y: Math.round(Math.sin(a) * d - 40), r: Math.round(Math.random() * 720 - 360), d: +(Math.random() * 0.12).toFixed(2), c: cols[k % cols.length] };
    });
    const key = ++this.burstTok;
    this.burst = { key, side, parts };
    this.later(() => { if (this.burst?.key === key) { this.burst = null; this.emit(); } }, 1500);
  }
  private async eventBanners(st: MatchState, ev: MatchEvent[]) {
    const c = this.copy;
    const pri = ["goal", "red", "yellow", "pen", "wide", "parry", "save", "block", "header", "corner", "throw", "free", "int", "tackle"];
    let list = pri.filter((t) => ev.some((e) => e.t === t));
    if (list.includes("goal")) list = ["goal"];
    if (list.includes("header")) list = ["header"];
    if (list.includes("parry")) list = list.filter((t) => t !== "corner");
    for (const t of list.slice(0, 2)) {
      const e = ev.find((x) => x.t === t)!; const [key, cls] = BAN[t]!;
      let sub = "";
      const who = c.cap1(c.ref(st, e.i));
      if (t === "goal") { sub = c.g(e.side === HUMAN ? "ban.goalYou" : "ban.goalRival", { num: numOf(st, e.i), role: c.roleName(typeOf(st, e.i)) }); this.celebrate(e.side!); }
      else if (t === "wide") sub = e.side === HUMAN ? c.g("ban.wideYou", { s: e.need ?? 0 }) : c.g("ban.wideRival");
      else if (t === "parry") sub = c.g("ban.parry");
      else if (t === "header") sub = c.g("ban.headerSub", { p: who });
      else if (t === "block" && ev.some((x) => x.t === "corner")) sub = c.g("ban.blockCorner", { p: who });
      else if (t === "save") sub = c.g("ban.saveSub");
      else if (["yellow", "red", "int", "tackle", "block"].includes(t)) sub = who;
      else if (["free", "pen", "corner", "throw"].includes(t)) sub = c.g(e.side === HUMAN ? "ban.yourBall" : "ban.theirBall");
      await this.showBanner(c.g(key as Parameters<Copy["g"]>[0]), sub, cls ?? "", t === "goal" ? 1600 : t === "wide" ? 1000 : 600);
    }
  }

  /* ---------- resolution: three beats, faster answer first in each ---------- */
  private async playRound(s0: MatchState, plans: [Plan, Plan], res: [Answer, Answer], chk: () => void) {
    const c = this.copy, RM = this.reducedMotion;
    const r = resolveRound(s0, plans, res);
    const rd = s0.ply, al2 = allowed(res[0], res[1]);
    this.feed.push({ min: minute(rd), round: { n: rd + 1, you: res[0], rival: res[1], counts: [c.moveCount(res[0], al2[0], plans[0].moves.length), c.moveCount(res[1], al2[1], plans[1].moves.length)] } });
    this.trails = []; this.beat = -1; this.youOk = !!res[0].ok;
    this.trayMark = this.plan.map(() => (res[0].ok ? "" : "lost"));
    let st = s0, shown3 = false;
    this.s = s0; this.render();
    for (const step of r.steps) {
      const mine = step.side === HUMAN;
      if (step.kind === "auto") {
        const a = step.ev!.find((e) => e.t === "auto" || e.t === "penmiss")!, m = step.move;
        if (mine) this.seen("dead");
        this.beat = -1; this.timeUp = true;
        if (m) this.trails.push({ side: step.side, st, m, n: 0 });
        this.s = step.state!; this.render();
        let sub: string, line: string;
        if (a.t === "penmiss") { sub = c.g(mine ? "ban.penMissYou" : "ban.penMissRival"); line = c.g("feed.penMiss"); }
        else if (!m || m.k !== "P") {
          const what = c.what(a.set === "keeper" || !a.set ? "keeper" : a.set);
          sub = c.g("ban.playsOn", { p: c.cap1(c.ref(st, a.i)) }); line = c.g("feed.playsOn", { what, p: c.ref(st, a.i) });
        } else {
          const what = c.what(a.set ?? "keeper");
          const cut = m.x >= 0;
          sub = cut ? c.g("ban.autoCut", { what: c.cap1(what), p: c.ref(st, m.x) }) : c.g("ban.autoShort", { what: c.cap1(what), p: c.ref(st, m.j) });
          line = cut ? c.g("feed.autoCut", { what, p: c.ref(st, m.i), q: c.ref(st, m.x) }) : c.g("feed.autoShort", { what, p: c.ref(st, m.i), q: c.ref(st, m.j) });
        }
        this.feed.push({ min: minute(rd), who: step.side, text: line });
        await this.showBanner(c.g("ban.timeUp"), sub, "", RM ? 400 : 1100); chk();
        const more = step.ev!.filter((e) => e.t !== "auto" && e.t !== "penmiss" && e.t !== "int" && e.t !== "gkick");
        if (more.length) { await this.eventBanners(st, more); chk(); }
        this.timeUp = false; st = step.state!; continue;
      }
      if (step.beat !== this.beat) { this.beat = step.beat; this.emit(); }
      if (mine && this.trayMark) { this.trayMark[step.beat] = step.kind === "move" ? "ok" : step.kind === "fizzle" ? "late" : step.kind === "cut" ? "gone" : "cut"; this.emit(); }
      if (step.kind === "cut") continue;
      if (step.kind === "cut3") {
        if (!shown3) { shown3 = true; await this.showBanner(c.g("ban.tooSlow"), c.g(mine ? "ban.cut3You" : "ban.cut3Rival"), "cardplay", 650); chk(); }
        this.feed.push({ min: minute(rd), who: step.side, text: c.g("feed.cut3") });
        continue;
      }
      if (step.kind === "fizzle") {
        await this.showBanner(c.g("ban.tooLate"), c.g(mine ? "ban.lateYou" : "ban.lateRival", { n: step.beat + 1 }), "", 650); chk();
        this.feed.push({ min: minute(rd), who: step.side, text: c.g("feed.late", { text: c.shortText(st, step.move!, st) }) });
        continue;
      }
      const m = step.move!;
      this.trails.push({ side: step.side, st, m, n: step.beat + 1 });
      if (mine) this.stats!.moves++;
      const goal = step.ev!.find((e) => e.t === "goal");
      this.s = step.state!;
      this.render(goal ? { goal: { gf: step.state!.bf, side: step.side } } : undefined);
      this.feed.push({ min: minute(rd), who: step.side, text: c.describe(st, m, step.ev!), big: !!goal || step.ev!.some((e) => e.t === "red" || e.t === "pen") });
      if (step.ev!.length) await this.eventBanners(st, step.ev!); else await this.sleep(RM ? 120 : 440);
      chk();
      st = step.state!;
    }
    if (!r.steps.some((x) => x.kind === "move")) { await this.sleep(RM ? 100 : 300); chk(); }
    this.beat = -1;
    this.s = r.state;
    const s = this.s;
    if (s.goal >= 0) {
      const sc = s.goal;
      if (s.ply < ROUNDS) kickoff(s, 1 - sc);
      s.goal = -1; this.trails = [];
    }
    if (s.ply === ROUNDS / 2 && s.half === 1) {
      this.render(); await this.showBanner(c.g("ban.halfTime"), `${s.sc[0]} – ${s.sc[1]}`, "cardplay", 1300); chk();
      s.half = 2; kickoff(s, 1 - s.kick); this.trails = [];
      this.feed.push({ min: 45, text: `${c.g("feed.halfTime", { a: s.sc[0], b: s.sc[1] })} ${c.g(s.kick === HUMAN ? "feed.secondHalfRival" : "feed.secondHalfYou")}`, big: true });
    }
    if (s.ply >= ROUNDS) { this.endMatch(); return; }
    this.nextRound();
  }
  private endMatch() {
    this.rt++; this.mode = "over"; this.ko = false; this.koMove = null; this.busy = true; this.phase = "done"; this.ps = null; this.plan = []; this.trayMark = null; this.committed = false; this.planClock = null;
    this.render();
  }
}
