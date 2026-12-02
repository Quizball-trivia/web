"use client";

import type { ReactNode } from "react";
import { Check, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FORMATIONS, K8, MOVES, RULES, SIDE, numOf, typeOf } from "../engine/engine";
import type { Answer, Knowledge, MatchState, Role, Tactics } from "../engine/types";
import css from "../chess.module.css";
import type { ChessController, FeedEntry, TrayMark } from "../game/controller";
import type { Copy, Lead } from "../game/copy";
import { HUMAN, ROUNDS, minute } from "../game/helpers";

export const poppins = { fontFamily: "'Poppins', sans-serif" } as const;
export const panel = "rounded-[16px] bg-surface-page-alt p-4 ring-1 ring-white/[0.07]";
const h3 = "text-[15px] font-extrabold uppercase leading-tight text-white";
const ghost = "rounded-[10px] border border-white/15 px-3 py-2 text-[12.5px] font-semibold text-white/70 transition-colors hover:text-white disabled:opacity-35";

export function LeadText({ l }: { l: Lead }) {
  return <>{l.b && <b className="font-semibold text-white">{l.b} </b>}{l.text}</>;
}

/* ---------- scorebug ---------- */
export function Scorebug({ ctl, copy }: { ctl: ChessController; copy: Copy }) {
  const G = ctl, g = copy.g;
  const lobby = G.mode === "lobby";
  const sc = lobby || !G.s ? [0, 0] : G.s.sc; // the real score, never the one your plan would give
  const ply = lobby || !G.s ? 0 : G.s.ply;
  const phase = lobby ? g("phase.lineup") : G.mode === "over" ? g("phase.fullTime") : G.ko ? g("phase.kickoff") : G.timeUp ? g("phase.timeUp")
    : G.phase === "plan" ? (G.committed ? g("phase.lockedIn") : g("phase.move", { n: Math.min(MOVES, G.plan.length + 1) }))
    : G.phase === "quiz" ? g("phase.question") : G.beat >= 0 ? g("phase.replayMove", { n: G.beat + 1 }) : g("phase.replay");
  const planClock = G.mode === "match" && G.phase === "plan" && !G.committed ? G.planClock : null;
  const pips = G.mode === "match" && G.phase === "plan" && !G.ko ? G.plan.length : -1;
  const rivalState = G.mode === "match" && G.phase === "plan" && !G.ko && (G.usesWorker || G.cpuReady) ? (G.cpuReady ? "ready" : "think") : null;
  const youLocked = G.mode === "match" && G.phase === "plan" && G.committed && !G.ko;
  const pill = (on: boolean, text: string) => (
    <span className={cn("mt-0.5 w-fit whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-bold", on ? "bg-brand-green/20 text-brand-green-light" : "bg-white/10 text-white/70")}>{text}</span>
  );
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1 rounded-[14px] bg-surface-page-alt px-2.5 pb-1.5 pt-2 ring-1 ring-white/[0.08]" style={poppins} data-chess-scorebug>
      <div className="flex min-w-0 items-center gap-2">
        <i className="w-1.5 self-stretch rounded bg-brand-blue" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <b className="text-[15px] font-extrabold uppercase leading-none">{copy.cap1(g("feed.you"))}</b>
          {pips >= 0 && <span className="flex gap-[3px]" aria-hidden>{Array.from({ length: MOVES }, (_, k) => <i key={k} className={cn("h-1 w-3 rounded-sm", k < pips ? "bg-brand-blue-soft" : "bg-white/15")} />)}</span>}
          {youLocked && pill(true, g("bug.lockedIn"))}
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        <span className="min-w-[24px] text-center text-[32px] font-black leading-none tabular-nums" data-chess-score-you>{sc[0]}</span>
        <span className="min-w-[42px] rounded-md bg-brand-blue px-2 py-1 text-center text-[13px] font-extrabold tabular-nums">{minute(ply)}&apos;</span>
        <span className="min-w-[24px] text-center text-[32px] font-black leading-none tabular-nums" data-chess-score-rival>{sc[1]}</span>
      </div>
      <div className="flex min-w-0 items-center justify-end gap-2 text-right">
        <div className="flex min-w-0 flex-col items-end gap-0.5">
          <b className="text-[15px] font-extrabold uppercase leading-none">{copy.cap1(g("feed.rival"))}</b>
          {rivalState && pill(rivalState === "ready", g(rivalState === "ready" ? "bug.ready" : "bug.planning"))}
        </div>
        <i className="w-1.5 self-stretch rounded bg-brand-red-soft" />
      </div>
      <div className="col-span-3 flex flex-wrap items-center justify-center gap-x-2.5 text-[11.5px] text-white/55">
        <span>{lobby ? g("bug.lobby") : g("bug.roundOf", { n: Math.min(ROUNDS, ply + 1), total: ROUNDS })}</span>
        <span className="font-bold text-white" data-chess-phase>{phase}</span>
        <span className="truncate">{g("bug.rivalSub", { know: copy.knowName(G.know), tact: copy.tactName(G.tact) })}</span>
      </div>
      {planClock && (
        <div className="col-span-3 h-[3px] overflow-hidden rounded bg-white/10">
          <i key={planClock.tok} className={css.clockBar} style={{ animationDuration: `${planClock.secs}s, 0.01s`, animationDelay: `0s, ${Math.max(0, planClock.secs - 6)}s` }} />
        </div>
      )}
    </div>
  );
}

/* ---------- a position's card: how far he runs, what he is good at ---------- */
export function RunDiagram({ role, label }: { role: Role; label: string }) {
  const Cc = 9, c = 4, cell = 9, pad = 1, size = Cc * cell + pad * 2, R = role === "GK" ? 1 : RULES.run[role];
  const dots = new Set<string>(), zone = new Set<string>(), rx = c + 2, ry = 0;
  if (role !== "GK") for (const [dx, dy] of K8) { const x = rx + dx, y = ry + dy; if (x >= 0 && x < Cc && y >= 0 && y < Cc) zone.add(x + "," + y); }
  for (const [dx, dy] of K8) for (let k = 1; k <= R; k++) { const x = c + dx * k, y = c - dy * k; if (x < 0 || x >= Cc || y < 0 || y >= Cc || (role !== "GK" && x === rx && y === ry)) break; dots.add(x + "," + y); if (zone.has(x + "," + y)) break; }
  const rects = [];
  for (let y = 0; y < Cc; y++) for (let x = 0; x < Cc; x++) rects.push(<rect key={`${x}-${y}`} x={pad + x * cell} y={pad + y * cell} width={cell} height={cell} fill={(x + y) % 2 ? "#197038" : "#1e7e41"} />);
  const xy = (k: string) => k.split(",").map(Number);
  return (
    <svg className="block shrink-0 rounded-md" viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={label}>
      {rects}
      {[...zone].map((k) => { const [x, y] = xy(k); return <rect key={`z${k}`} x={pad + x * cell} y={pad + y * cell} width={cell} height={cell} fill="rgba(255,75,75,.38)" />; })}
      {role !== "GK" && <circle cx={pad + (rx + 0.5) * cell} cy={pad + (ry + 0.5) * cell} r="3.3" fill="#FF4B4B" stroke="#fff" strokeWidth=".8" />}
      {[...dots].map((k) => { const [x, y] = xy(k); return <circle key={`d${k}`} cx={pad + (x + 0.5) * cell} cy={pad + (y + 0.5) * cell} r="1.9" fill="#fff" />; })}
      <circle cx={pad + (c + 0.5) * cell} cy={pad + (c + 0.5) * cell} r="3.9" fill="#1645FF" stroke="#fff" strokeWidth="1" />
    </svg>
  );
}

export function RoleCard({ s, i, copy }: { s: MatchState; i: number; copy: Copy }) {
  const t = typeOf(s, i), g = copy.g, name = copy.roleName(t);
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3" data-chess-rolecard>
      <RunDiagram role={t} label={g("role.runs", { role: name })} />
      <div className="min-w-0">
        <h3 className={cn(h3, "flex flex-wrap items-baseline gap-x-2")}>{name}<small className="text-[12px] font-medium normal-case text-white/50">{g(SIDE(i) === HUMAN ? "role.yours" : "role.rivals", { num: numOf(s, i) })}</small></h3>
        <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-4 text-[13px] text-white/75">
          {(["plus1", "plus2", "plus3"] as const).map((k) => <li key={k}>{g(`role.${t}.${k}` as Parameters<Copy["g"]>[0])}</li>)}
        </ul>
        <p className="mt-1.5 text-[12.5px] text-white/50">{g(`role.${t}.minus` as Parameters<Copy["g"]>[0])}</p>
        <p className="mt-1 text-[12.5px] text-white/75">{copy.roleShots(t)}</p>
      </div>
    </div>
  );
}

/* ---------- line-up: formation, the computer's knowledge and tactics, kick-off ---------- */
function Seg<T extends string | number>({ value, options, onPick, label }: { value: T; options: Array<[T, string]>; onPick: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-1 rounded-xl bg-black/25 p-1 ring-1 ring-white/[0.07]" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={v === value} onClick={() => onPick(v)} data-chess-seg={String(v)}
          className={cn("min-w-0 truncate rounded-[9px] px-1 py-2 text-[12.5px] font-bold transition-colors", v === value ? "bg-brand-blue text-white" : "text-white/55 hover:text-white")}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function LineupPanel({ ctl, copy, onRules }: { ctl: ChessController; copy: Copy; onRules: () => void }) {
  const G = ctl, g = copy.g;
  const knows: Knowledge[] = ["rookie", "pro", "legend", "mirror"], tacts: Tactics[] = ["basic", "solid", "smart", "master"];
  const lbl = "mb-1.5 mt-3.5 text-[12px] font-semibold text-white/50";
  return (
    <div className="flex flex-col gap-3.5" style={poppins}>
      <section className={panel}>
        <h2 className="text-[20px] font-extrabold uppercase leading-tight">{g("lobby.formationTitle")}</h2>
        <div className="mt-2.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label={g("lobby.formationTitle")}>
          {FORMATIONS.map((f) => {
            const on = f.id === G.form.id;
            const parts = (["DF", "PM", "WG", "ST"] as Role[]).map((r) => [r, f.roles.filter((x) => x === r).length] as const).filter(([, n]) => n).map(([r, n]) => `${n} ${copy.abbr(r)}`).join(" · ");
            return (
              <button key={f.id} type="button" role="radio" aria-checked={on} onClick={() => ctl.pickFormation(f.id)} data-chess-form={f.id}
                className={cn("flex min-w-0 flex-col gap-0.5 rounded-xl p-2.5 text-left ring-1 transition-colors", on ? "bg-brand-blue/20 ring-brand-blue-soft" : "bg-black/20 ring-white/[0.08] hover:ring-white/25")}>
                <span className="flex items-baseline justify-between gap-1.5 text-[14px] font-extrabold text-white">{copy.formName(f.id)}<small className="text-[12px] font-extrabold text-brand-blue-light">{f.shape}</small></span>
                <span className="text-[10.5px] font-bold text-white/45">{parts}</span>
                <span className="text-[11.5px] leading-snug text-white/70">{copy.formIdea(f.id)}</span>
              </button>
            );
          })}
        </div>
        <ul className="mt-3 flex flex-col gap-1.5 text-[12.5px] text-white/70">
          {(["GK", "DF", "PM", "WG", "ST"] as Role[]).map((r) => (
            <li key={r} className="grid grid-cols-[30px_minmax(0,1fr)] items-baseline gap-2">
              <b className="rounded bg-white/10 py-0.5 text-center text-[11px] font-extrabold text-white">{copy.abbr(r)}</b>
              <span><strong className="font-semibold text-white">{copy.roleName(r)}:</strong> {g(`role.${r}.one` as Parameters<Copy["g"]>[0])}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2.5 text-[12.5px] leading-snug text-white/55">{g("lobby.formNote")}</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button type="button" className={ghost} onClick={() => ctl.resetPositions()}>{g("lobby.reset")}</button>
          <button type="button" className={ghost} onClick={onRules}>{g("rules")}</button>
        </div>
        {G.editSel != null && <div className="mt-3"><RoleCard s={G.view} i={1 + G.editSel} copy={copy} /></div>}
      </section>
      <section className={panel}>
        <div className={cn(lbl, "mt-0")}>{g("lobby.knowledge")} <span className="font-medium opacity-80">{g("lobby.knowledgeHint")}</span></div>
        <Seg label={g("lobby.knowledge")} value={G.know} onPick={(v) => ctl.setKnow(v)} options={knows.map((k) => [k, g(`know.${k}` as Parameters<Copy["g"]>[0])])} />
        <div className={lbl}>{g("lobby.tactics")} <span className="font-medium opacity-80">{g("lobby.tacticsHint")}</span></div>
        <Seg label={g("lobby.tactics")} value={G.tact} onPick={(v) => ctl.setTact(v)} options={tacts.map((k) => [k, copy.tactName(k)])} />
        <p className="mt-2 text-[12px] leading-snug text-white/50">{copy.knowNote(G.know)} {copy.tactNote(G.tact)}</p>
        <div className={lbl}>{g("lobby.kickoff")}</div>
        <div className="max-w-[220px]"><Seg label={g("lobby.kickoff")} value={G.kick} onPick={(v) => ctl.setKick(v)} options={[[0, copy.cap1(g("feed.you"))], [1, copy.cap1(g("feed.rival"))]]} /></div>
        <button type="button" onClick={() => ctl.startMatch()} data-chess-play
          className="mt-4 h-14 w-full rounded-[14px] bg-brand-green text-[20px] font-black uppercase tracking-wide text-white transition-colors hover:bg-brand-green-deep active:scale-[0.99]">
          {g("lobby.play")}
        </button>
      </section>
      <section className={panel}>
        <h2 className="text-[17px] font-extrabold uppercase">{g("lobby.howTitle")}</h2>
        <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-[13.5px] text-white/70">
          <li><LeadText l={{ b: g("lobby.howPlanB"), text: g("lobby.howPlan") }} /></li>
          <li><LeadText l={{ b: g("lobby.howAnswerB"), text: g("lobby.howAnswer") }} /></li>
          <li><LeadText l={{ b: g("lobby.howQuickB"), text: g("lobby.howQuick") }} /></li>
        </ol>
      </section>
    </div>
  );
}

/* ---------- your moves: the tray of three, Undo and Done/Hold, the line under it ---------- */
const MARK_KEY: Record<Exclude<TrayMark, "" | "ok">, Parameters<Copy["g"]>[0]> = { late: "panel.markLate", cut: "panel.markCut", lost: "panel.markLost", gone: "panel.markGone" };

export function MovePanel({ ctl, copy, docked }: { ctl: ChessController; copy: Copy; docked: boolean }) {
  const G = ctl, g = copy.g, s = G.view;
  const p = G.planning();
  let tray: ReactNode, line: Lead | null = null;
  let undoOff = !p || !G.plan.length, holdOff = !p, holdText = G.plan.length ? g("panel.done") : g("panel.hold"), holdTitle = g("panel.holdTitle");
  if (G.ko) {
    const you = G.koSide === HUMAN, km = G.koMove;
    const txt = G.ko === "plan" ? g("panel.koTray") : km ? (you ? copy.shortText(km.st, km.m, km.st) : g("panel.rivalPrefix", { text: copy.shortText(km.st, km.m, km.st) })) : g("panel.rivalKicks");
    tray = (
      <li className={cn(trayLi, "col-span-3", G.ko === "plan" ? trayNext : you ? trayDone : "")}>
        <span className="text-[13px] font-extrabold">{g("set.ko")}</span><span className="line-clamp-2">{txt}</span>
      </li>
    );
    undoOff = true; holdOff = G.ko !== "plan"; holdText = G.ko === "plan" ? g("panel.auto") : g("panel.hold");
    holdTitle = G.ko === "plan" ? g("panel.autoTitle") : holdTitle;
    line = G.ko === "plan" ? { b: g("plan.koB"), text: g("plan.ko") } : you ? { b: g("plan.koDoneB"), text: g("plan.koDone") } : { b: g("plan.koRivalB"), text: g("plan.koRival") };
  } else {
    const st = G.plan.length ? G.planStates() : [];
    tray = Array.from({ length: MOVES }, (_, k) => {
      const m = G.plan[k];
      const mk = G.phase === "resolve" && G.trayMark ? G.trayMark[k] || "" : "";
      const now = G.phase === "resolve" && G.beat === k && !!m;
      if (m) {
        const shot = m.k === "S" || (m.k === "P" && !!m.v);
        return (
          <li key={k} className={cn(trayLi, trayDone, shot && "border-brand-yellow/70 bg-brand-yellow/10", mk === "ok" && "border-brand-green-light/70 bg-brand-green/10", now && "shadow-[0_0_0_2px_rgba(255,229,0,.8)]")} data-chess-tray={k}>
            <span className={cn("text-[13px] font-extrabold", mk === "ok" ? "text-brand-green-light" : shot ? "text-brand-yellow" : "text-brand-blue-light")}>
              {k + 1}{mk && mk !== "ok" && <span className="ml-1.5 text-[10.5px] font-semibold text-white/50">{g(MARK_KEY[mk])}</span>}
            </span>
            <span className={cn("line-clamp-2", mk && mk !== "ok" && "line-through decoration-white/45 opacity-60")}>{copy.shortText(st[k] ?? s, m, st[k])}</span>
          </li>
        );
      }
      const next = p && k === G.plan.length && G.canPlanMore();
      const empty = G.mode === "match" && G.committed && !G.plan.length ? g("panel.noMove") : "";
      return (
        <li key={k} className={cn(trayLi, next && trayNext)} data-chess-tray={k}>
          <span className="text-[13px] font-extrabold text-white/45">{k + 1}</span><span className="line-clamp-2">{next ? g("panel.nextMove") : empty}</span>
        </li>
      );
    });
    if (G.mode === "over") line = { text: g("plan.fullTime") };
    else if (G.phase === "plan" && !G.committed) line = copy.planText(s, G.plan, G.sel);
    else if (G.committed && G.phase !== "resolve") line = G.plan.length ? { b: g("plan.lockedB"), text: G.plan.length === 1 ? g("plan.lockedOne") : g("plan.lockedMany", { n: G.plan.length }) } : { b: g("plan.holding"), text: "" };
    else if (G.phase === "resolve") line = G.youOk === false && G.plan.length ? { b: g("plan.wrongB"), text: g("plan.wrong") } : { text: g("plan.playing") };
  }
  const buttons = (
    <div className="flex shrink-0 gap-1.5">
      <button type="button" className={cn(ghost, "px-3 py-2.5 text-[13px] font-bold")} disabled={undoOff} onClick={() => ctl.undoMove()} title={g("panel.undoTitle")} data-chess-undo>{g("panel.undo")}</button>
      <button type="button" disabled={holdOff} onClick={() => ctl.lockPlan()} title={holdTitle} data-chess-hold
        className="rounded-[10px] bg-brand-green px-4 py-2.5 text-[14px] font-extrabold uppercase text-white transition-colors hover:bg-brand-green-deep disabled:bg-white/10 disabled:text-white/40">
        {holdText}
      </button>
    </div>
  );
  const tip = G.tip ? (
    <div className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-[10px] bg-brand-yellow/10 px-2.5 py-2 text-[12.5px] leading-snug text-white ring-1 ring-brand-yellow/40", docked && "col-span-2")} data-chess-tip>
      <Info className="size-4 text-brand-yellow" />
      <span>{g(`tip.${G.tip}` as Parameters<Copy["g"]>[0])}</span>
      <button type="button" onClick={() => ctl.dismissTip()} className="rounded-lg border border-white/25 px-2 py-1.5 text-[11.5px] font-bold">{g("panel.gotIt")}</button>
    </div>
  ) : null;
  const text = <div className={cn("min-w-0 text-[13px] leading-snug text-white/70", !docked && "min-h-[2.7em] text-[13.5px]")} data-chess-plantext>{line && <LeadText l={line} />}</div>;
  if (docked) {
    return (
      <div className={cn(panel, "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 px-3 py-2.5")} style={poppins} data-chess-movepanel>
        {text}{buttons}
        <ol className="col-span-2 grid grid-cols-3 gap-1.5" aria-label={g("panel.yourMoves")}>{tray}</ol>
        {tip}
      </div>
    );
  }
  return (
    <div className={cn(panel, "flex flex-col gap-2.5")} style={poppins} data-chess-movepanel>
      <div className="flex items-center justify-between gap-2.5"><h3 className={h3}>{g("panel.yourMoves")}</h3>{buttons}</div>
      <ol className="grid grid-cols-3 gap-1.5" aria-label={g("panel.yourMoves")}>{tray}</ol>
      {text}
      {tip}
    </div>
  );
}
const trayLi = "flex min-h-[52px] min-w-0 flex-col gap-1 rounded-[10px] border border-dashed border-white/[0.14] bg-black/20 px-2 py-1.5 text-[11.5px] leading-tight text-white/45";
const trayDone = "border-solid border-brand-blue-soft/55 bg-brand-blue/15 text-white";
const trayNext = "border-white/40 text-white/70";

/* ---------- the side of a match: who you tapped, what matters now, the feed ---------- */
function FeedLine({ e, copy }: { e: FeedEntry; copy: Copy }) {
  const g = copy.g;
  const who = e.who != null ? <span className={cn("font-bold", e.who === HUMAN ? "text-brand-blue-light" : "text-brand-red-pale")}>{copy.cap1(g(e.who === HUMAN ? "feed.you" : "feed.rival"))}: </span> : null;
  if (e.round) {
    const mark = (a: Answer, count: string) => a.ok
      ? <><span className="font-bold text-brand-green-light"><Check className="inline size-3.5" strokeWidth={3} /> {a.t.toFixed(1)}s</span> ({count})</>
      : <span className="font-bold text-brand-red-light"><X className="inline size-3.5" strokeWidth={3} /></span>;
    return <span><b className="text-white">{g("feed.round", { n: e.round.n })}</b>: {g("feed.you")} {mark(e.round.you, e.round.counts[0])}, {g("feed.rival")} {mark(e.round.rival, e.round.counts[1])}</span>;
  }
  return <span>{who}{e.text}</span>;
}

export function MatchSide({ ctl, copy }: { ctl: ChessController; copy: Copy }) {
  const G = ctl, g = copy.g, s = G.view;
  const i = G.inspect != null ? G.inspect : G.sel;
  const reads = G.mode === "match" ? copy.reads(s) : [];
  const watching = G.phase === "resolve" || G.mode === "over";
  return (
    <>
      <div className={panel} style={poppins}>
        {i != null ? <RoleCard s={s} i={i} copy={copy} /> : (
          <>
            <h3 className={h3}>{g("info.title")}</h3>
            <p className="mt-1.5 text-[13.5px] text-white/70">{g("info.text")}</p>
            <p className="mt-2 text-[13.5px] text-white/70">{g("info.tap")}</p>
          </>
        )}
      </div>
      <div className={panel} style={poppins} data-chess-reads>
        <h3 className={h3}>{g("reads.title")}</h3>
        {watching ? <p className="mt-1.5 text-[13.5px] text-white/70">{g("reads.watching")}</p> : reads.length ? (
          <ul className="mt-2 flex flex-col gap-2">
            {reads.map((x, k) => (
              <li key={k} className="grid grid-cols-[8px_minmax(0,1fr)] items-start gap-2.5 text-[13.5px] text-white/75">
                <i className={cn("mt-1.5 size-2 rounded-full", x.c === "bad" ? "bg-brand-red-light" : x.c === "good" ? "bg-brand-green-light" : "bg-white/40")} />
                <span>{x.text}</span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1.5 text-[13.5px] text-white/70">{g("reads.nothing")}</p>}
      </div>
      <div className={panel} style={poppins}>
        <h3 className={h3}>{g("feed.title")}</h3>
        <ol className="mt-2 flex max-h-[240px] flex-col gap-1.5 overflow-auto [scrollbar-width:thin]" data-chess-feed
          ref={(el) => { if (el) el.scrollTop = el.scrollHeight; }}>
          {(G.feed.length ? G.feed : [{ min: 0, text: g("feed.empty") } as FeedEntry]).map((e, k) => (
            <li key={k} className={cn("grid grid-cols-[30px_minmax(0,1fr)] gap-2 rounded-lg px-2 py-1.5 text-[12.5px] text-white/70", e.big ? "bg-brand-yellow/10 text-white" : "bg-white/[0.03]")}>
              <span className="text-[13px] font-extrabold tabular-nums text-white/45">{e.min}&apos;</span>
              <FeedLine e={e} copy={copy} />
            </li>
          ))}
        </ol>
      </div>
      <div className="flex flex-wrap gap-2" style={poppins}>
        <button type="button" className={ghost} aria-pressed={G.space} title={g("panel.spaceTitle")} onClick={() => ctl.toggleSpace()} data-chess-space>{g(G.space ? "panel.spaceOn" : "panel.spaceOff")}</button>
        <button type="button" className={ghost} onClick={() => ctl.leaveMatch()} data-chess-leave>{g("panel.leave")}</button>
      </div>
    </>
  );
}
