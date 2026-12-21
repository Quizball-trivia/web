"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { C, GL, GR, H, MID, N, SIDE, TS, W, al, dn, numOf, typeOf, zoneMap } from "../engine/engine";
import css from "../chess.module.css";
import type { ChessController, Hit } from "../game/controller";
import type { Copy, Rich } from "../game/copy";
import { CPU, FILES, HUMAN, moveTarget, sq } from "../game/helpers";
import { ARROW, Arrow, ArrowDefs, MoveArrow, PitchMarkings } from "./Arrows";

const ROWS = H + 1; // the board is 11 rows of squares plus half a row of goal at each end
const pct = (v: number, d: number) => `${(v / d) * 100}%`;
const place = (f: number, r: number): CSSProperties => ({ left: pct(f, W), top: pct(0.5 + (H - 1 - r), ROWS) });
function ballPos(f: number, r: number, mode: "goal" | "held" | "loose"): CSSProperties {
  let x: number, y: number;
  if (mode === "goal") { x = f + 0.34; y = r >= H ? 0.09 : ROWS - 0.41; }
  else if (mode === "held") { x = f + 0.6; y = 0.5 + (H - 1 - r) + 0.6; }
  else { x = f + 0.34; y = 0.5 + (H - 1 - r) + 0.34; }
  return { left: pct(x, W), top: pct(y, ROWS) };
}

/** Text with its highlighted part in bold. */
export function RichText({ r }: { r: Rich }) {
  const [a, b] = r.tpl.split("{em}");
  if (b === undefined) return <>{a}</>;
  return <>{a}<b>{r.em}</b>{b}</>;
}

function hitAt(x: number, y: number, field: HTMLElement | null): { hit: Hit; key: string } | null {
  const el = document.elementFromPoint(x, y) as HTMLElement | null;
  if (!el) return null;
  const c = el.closest<HTMLElement>("[data-cell]");
  if (c && field?.contains(c)) { const f = +c.dataset.f!, r = +c.dataset.r!; return { hit: { f, r }, key: `c${f},${r}` }; }
  const g = el.closest<HTMLElement>("[data-gf]");
  if (g) { const gf = +g.dataset.gf!; return { hit: { gf }, key: `g${gf}` }; }
  return null;
}

export function Board({ ctl, copy }: { ctl: ChessController; copy: Copy }) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const G = ctl;
  const lobby = G.mode === "lobby";
  const s = G.view;
  const canPlan = G.canPlanMore();
  const planning = G.planning();

  // drag: the pointer is followed across the whole page so a drop just off the pitch still clears cleanly
  useEffect(() => {
    const down = () => ctl.docPointerDown();
    const move = (ev: PointerEvent) => { const h = hitAt(ev.clientX, ev.clientY, fieldRef.current); ctl.pointerMove(ev, h?.hit ?? null, h?.key ?? null); };
    const up = (ev: PointerEvent) => { const h = hitAt(ev.clientX, ev.clientY, fieldRef.current); ctl.pointerUp(ev, h?.hit ?? null); };
    const cancel = () => ctl.pointerCancel();
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", cancel);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", cancel);
    };
  }, [ctl]);

  // what each square shows
  const cls: string[][] = Array.from({ length: N }, () => []);
  const chip: Array<string | undefined> = new Array(N);
  // what a square offers, for tests and assistive tech: own, sel, run, dribble, pass, space, tackle, foul
  const mark: string[][] = Array.from({ length: N }, () => []);
  const goals: Array<{ cls: string[]; label?: string }> = [0, 1, 2].map(() => ({ cls: [] }));
  let bands: { mr: number } | null = null;
  const arrows: React.ReactNode[] = [];
  if (lobby) {
    const mr = G.rowMax();
    bands = { mr };
    for (let k = 1; k < TS; k++) cls[s.pf[k] + s.pr[k] * W].push(css.own);
    if (G.editSel != null) for (let r = 1; r <= mr; r++) for (let f = 0; f < W; f++) if (s.grid[f + r * W] < 0) cls[f + r * W].push(css.t, css.editOk);
  } else {
    // the round playing out: the latest move bright and numbered, the earlier ones faded
    if (G.phase === "resolve") {
      G.trails.forEach((t, k) => {
        const last = k === G.trails.length - 1, col = t.side === HUMAN ? ARROW.you : ARROW.rival;
        arrows.push(<g key={`t${k}`} opacity={last ? 1 : 0.38}><MoveArrow st={t.st} m={t.m} col={col} head={t.side === HUMAN ? "b" : "r"} n={t.n} w={last ? 0.95 : 0.7} /></g>);
        if (last) {
          const [tf, tr] = moveTarget(t.st, t.m);
          for (const p of [[t.st.pf[t.m.i], t.st.pr[t.m.i]], [tf, tr]]) if (p[0] >= 0 && p[0] < W && p[1] >= 0 && p[1] < H) cls[p[0] + p[1] * W].push(t.side === HUMAN ? css.last : css.lastr);
        }
      });
    }
    // your plan: one numbered arrow per move
    const showPlan = G.mode === "match" && (G.phase === "plan" || G.phase === "quiz") && G.ps;
    if (showPlan && G.plan.length) {
      const st = G.planStates();
      G.plan.forEach((m, k) => arrows.push(<MoveArrow key={`p${k}`} st={st[k]} m={m} col={ARROW.white} head="w" n={k + 1} w={1} />));
    }
    if (planning && G.space) { const Z = zoneMap(s, CPU); for (let k = 0; k < N; k++) if (Z[k]) cls[k].push(css.zr); }
    if (canPlan) {
      const movers = new Set(G.legal.map((m) => m.i));
      for (const i of movers) { cls[s.pf[i] + s.pr[i] * W].push(css.own); mark[s.pf[i] + s.pr[i] * W].push("own"); }
      if (G.sel != null) {
        cls[s.pf[G.sel] + s.pr[G.sel] * W].push(css.selc); mark[s.pf[G.sel] + s.pr[G.sel] * W].push("sel");
        const mine = G.legal.filter((m) => m.i === G.sel);
        const feet = new Set(mine.filter((m) => m.k === "M" || m.k === "D").map((m) => (m.k === "M" || m.k === "D" ? m.f + m.r * W : -1)));
        for (const m of mine) {
          if (m.k === "CL") continue;
          if (m.k === "S") {
            const gc = goals[m.gf - GL];
            gc.cls.push(css.sh, m.x < 0 ? css.shGoal : typeOf(s, m.x) === "GK" ? css.shSave : css.shBlock);
            if (m.x < 0 && (m.pen || m.lv >= 3)) gc.cls.push(css.sure);
            gc.label = m.x < 0 ? copy.lvLabel(m.lv, m.pen) : typeOf(s, m.x) === "GK" ? copy.g("aim.goalSave") : copy.g("aim.goalBlock");
            continue;
          }
          const [tf, tr] = moveTarget(s, m), k = tf + tr * W, c = cls[k];
          if (m.k === "M") { c.push(css.t, css.mv); mark[k].push("run"); }
          else if (m.k === "D") { c.push(css.t, css.dr); mark[k].push("dribble"); }
          else if (m.k === "K") { c.push(css.t, css.tk); chip[k] = copy.g("aim.chipTackle"); mark[k].push("tackle"); }
          else if (m.k === "F") { c.push(css.t, css.fl); chip[k] = copy.g("aim.chipFoul"); mark[k].push("foul"); }
          else if (m.k === "P") {
            if (m.j < 0 && (feet.has(k) || m.x >= 0)) continue;
            c.push(css.t, m.j >= 0 ? css.rc : css.ps); mark[k].push(m.j >= 0 ? (m.x >= 0 ? "pass-cut" : "pass") : "space");
            if (m.x >= 0) c.push(css.bad); else if (m.v) c.push(css.vl);
          }
        }
      }
    }
  }
  if (G.hov?.startsWith("c")) { const [f, r] = G.hov.slice(1).split(",").map(Number); cls[f + r * W].push(css.hov); }

  // the ball
  let ball: CSSProperties;
  if (G.goalBall) ball = ballPos(G.goalBall.gf, G.goalBall.side === 0 ? H : -1, "goal");
  else if (lobby) ball = ballPos(C, MID, "loose");
  else if (s.goal >= 0) ball = ballPos(s.bf, s.goal === 0 ? H : -1, "goal");
  else if (s.bh >= 0) ball = ballPos(s.pf[s.bh], s.pr[s.bh], "held");
  else ball = ballPos(s.bf, s.br, "loose");

  // the preview: the arrow and a plain-words label for the target under the pointer or finger
  const pv = G.preview;
  let chipEl: React.ReactNode = null;
  if (pv) {
    const m = pv.m, ps = pv.st;
    const bad = (m.k === "P" || m.k === "S") && m.x >= 0;
    arrows.push(<Arrow key="pv" a={[ps.pf[pv.i], ps.pr[pv.i]]} b={moveTarget(ps, m)} col={bad ? ARROW.bad : m.k === "S" ? ARROW.gold : ARROW.white} head={bad ? "r" : m.k === "S" ? "g" : "w"} w={1} dash="1.6 1.1" bend={m.k === "P" && m.lf ? 0.32 : 0.12} />);
    const [tf, tr] = moveTarget(ps, m);
    const style: CSSProperties = { left: pct(Math.min(W - 1.1, Math.max(1.1, tf + 0.5)), W), top: tr >= H ? pct(1.25, ROWS) : pct(0.5 + (H - 1 - tr), ROWS) };
    chipEl = <div className={cn(css.hchip, bad && css.chipBad, tr >= H && css.hchipDown)} style={style} data-chess-chip><RichText r={copy.actionText(ps, m)} /></div>;
  }

  const tokens = [];
  for (let i = 0; i < 2 * TS; i++) {
    if (!al(s, i)) continue;
    tokens.push(
      <div key={i} className={cn(css.token, SIDE(i) === 0 ? css.home : css.away, typeOf(s, i) === "GK" && css.gk, !lobby && dn(s, i) && css.down, !lobby && s.bh === i && css.carry, (G.sel === i || G.inspect === i || (lobby && G.editSel === i - 1)) && css.sel)}
        style={place(s.pf[i], s.pr[i])} data-chess-token={i}>
        <span className={css.puck}><b>{numOf(s, i)}</b></span>
        <span className={css.tag}>{copy.abbr(typeOf(s, i))}</span>
        {(s.yel >> i) & 1 ? <span className={css.yc} /> : null}
      </div>,
    );
  }

  const cells = [];
  for (let r = H - 1; r >= 0; r--) for (let f = 0; f < W; f++) {
    const k = f + r * W;
    cells.push(
      <button key={k} type="button" className={cn(css.cell, ...cls[k])} data-cell data-f={f} data-r={r} data-chip={chip[k]} data-mark={mark[k].join(" ") || undefined} aria-label={sq(f, r)}
        style={{ gridRow: String(H - r), gridColumn: String(f + 1) }}
        onClick={() => ctl.cellClick(f, r)}
        onPointerDown={(ev) => ctl.pointerDown(ev, f, r)}
        onMouseEnter={() => ctl.hover({ f, r })}
        onMouseLeave={() => ctl.unhover()}>
        {f === 0 && <span className={cn(css.co, css.rk)}>{r + 1}</span>}
        {r === 0 && <span className={cn(css.co, css.fl2)}>{FILES[f]}</span>}
      </button>,
    );
  }

  const banner = G.banner, burst = G.burst;
  return (
    <div className={cn(css.stage, burst && css.shake)}>
      <div className={cn(css.board, G.mode === "match" && css.live)} data-chess-board>
        <svg className={css.pitch} viewBox="0 0 90 120" aria-hidden="true">
          <PitchMarkings />
          <ArrowDefs />
          <g>{arrows}</g>
        </svg>
        {bands && (
          <div className={css.bands}>
            <div className={css.bandDim} style={{ top: 0, height: pct(0.5 + (H - 1 - bands.mr), ROWS) }} />
            <div className={css.bandMine} style={{ top: pct(0.5 + (H - 1 - bands.mr), ROWS), height: pct(bands.mr, ROWS) }} />
          </div>
        )}
        <div className={cn(css.gstrip, css.top)}>
          {[GL, GL + 1, GR].map((gf, k) => (
            <button key={gf} type="button" className={cn(css.gcell, ...goals[k].cls, G.hov === `g${gf}` && css.hov)} data-gf={gf} data-t={goals[k].label}
              aria-label={copy.g("aim.goalSquare", { f: FILES[gf] })}
              onClick={() => ctl.goalClick(gf)} onMouseEnter={() => ctl.hover({ gf })} onMouseLeave={() => ctl.unhover()} />
          ))}
        </div>
        <div className={cn(css.gstrip, css.bot)}>{[0, 1, 2].map((k) => <div key={k} className={css.gcell} />)}</div>
        {tokens}
        <div className={css.field} ref={fieldRef}>{cells}</div>
        {chipEl}
        <div className={css.ball} style={ball}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9.2" fill="#fbfbf8" stroke="#1a1a1a" strokeWidth="1" /><polygon points="10,6.3 13.5,8.9 12.2,13 7.8,13 6.5,8.9" fill="#1a1a1a" /><path d="M10 6.3V1.4M13.5 8.9l4.6-1.6M12.2 13l2.9 4M7.8 13l-2.9 4M6.5 8.9L1.9 7.3" stroke="#1a1a1a" strokeWidth="1" fill="none" /></svg>
        </div>
      </div>
      {burst && (
        <div className={css.burst} aria-hidden="true">
          {burst.parts.map((p, k) => (
            <i key={k} style={{ background: p.c, ["--x" as string]: `${p.x}px`, ["--y" as string]: `${p.y}px`, ["--r" as string]: `${p.r}deg`, animationDelay: `${p.d}s` }} />
          ))}
        </div>
      )}
      {banner && (
        <div key={banner.key} className={cn(css.bnr, css.go, banner.cls && css[banner.cls])} data-chess-banner>
          <b>{banner.txt}</b>{banner.sub && <span>{banner.sub}</span>}
        </div>
      )}
    </div>
  );
}
