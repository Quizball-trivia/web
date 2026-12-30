"use client";

import { Circle, CircleCheck, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { CampaignStatus } from "../api/adsTypes";
import { CAMPAIGN_STATUS, type Tone } from "../lib/copy";
import { dayLabel, num, percent } from "../lib/format";

export function Pill({ tone = "mute", plain, children }: { tone?: Tone | "plain"; plain?: boolean; children: ReactNode }) {
  return <span className={`pill ${tone === "mute" ? "" : tone}${plain ? " plain" : ""}`}>{children}</span>;
}

export function StatusPill({ status }: { status: CampaignStatus }) {
  const meta = CAMPAIGN_STATUS[status] ?? CAMPAIGN_STATUS.draft;
  return <Pill tone={meta.tone}>{meta.label}</Pill>;
}

export function Kpi({ label, value, hint, small }: { label: string; value: ReactNode; hint?: ReactNode; small?: boolean }) {
  return (
    <div className={`kpi${small ? " sm" : ""}`}>
      <span>{label}</span>
      <b>{value}</b>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}

/** One choice out of a few that changes what is shown next to it (a view, a metric, a breakdown). */
export function Segmented<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: { id: T; label: string }[]; onPick: (id: T) => void }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button type="button" key={option.id} aria-pressed={option.id === value} onClick={() => onPick(option.id)}>{option.label}</button>
      ))}
    </div>
  );
}

/** A part of a whole inside a table cell: a thin bar and its percentage. */
export function Share({ share, max = share }: { share: number; /** The biggest share in the column, which fills the cell. */ max?: number }) {
  const width = max > 0 ? Math.max(0, Math.min(1, share / max)) * 100 : 0;
  return <div className="share"><i style={{ width: `${width}%` }} aria-hidden="true" /><span>{percent(share)}</span></div>;
}

/** A filled bar for a part of a whole (budget spent, impressions against the estimate). `label` is read out in full. */
export function Meter({ share, tone, label, large }: { share: number; tone?: "good" | "warn"; label: string; large?: boolean }) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(share) ? share : 0)) * 100;
  return <div className={`meter${tone ? ` ${tone}` : ""}${large ? " lg" : ""}`} role="img" aria-label={label}><i style={{ width: `${pct}%` }} /></div>;
}

/** A message under a field, tied to it with `aria-describedby`. */
export function FieldNote({ id, tone = "bad", children }: { id?: string; tone?: "bad" | "mute"; children: ReactNode }) {
  return <p id={id} className={`fieldnote${tone === "bad" ? " bad" : ""}`} role={tone === "bad" ? "alert" : undefined}>{children}</p>;
}

type ChartRow = { date: string; value: number };
type ChartProps = {
  rows: ChartRow[];
  label: string;
  unit: string;
  height?: number;
  /** How a value is written on the axis and in the read-out; plain numbers when omitted. */
  format?: (value: number) => string;
  guide?: { value: number; label: string };
  /** What the line is called beside the guide; the unit when omitted. */
  series?: string;
};

const T = 14, B = 28, R = 8;
const axisText = (value: number) => (value >= 1000 ? `${Math.round(value / 100) / 10}k` : String(Math.round(value * 100) / 100));

/** The width the chart is drawn at, so its lettering keeps one size on every screen. */
function useWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => { if (node.clientWidth) setWidth(node.clientWidth); });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/** One series by day, with a read-out under the pointer or the arrow keys, and an optional dashed guide (an even daily pace). */
export function AreaChart({ rows, label, unit, height = 240, format, guide, series }: ChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  /** The day was picked with the arrow keys: it is also read out. */
  const [byKey, setByKey] = useState(false);
  const [host, width] = useWidth();
  if (!rows.length) return <p className="muted small">No days to chart yet.</p>;
  const write = format ?? num;
  const top = Math.max(...rows.map((row) => row.value), guide?.value ?? 0, 1) * 1.08;
  const step = Math.pow(10, Math.floor(Math.log10(top / 3)));
  const tick = [1, 2, 2.5, 5, 10].map((mult) => mult * step).find((size) => top / size <= 4) ?? step * 10;
  const max = Math.ceil(top / tick) * tick;
  const ticks: number[] = [];
  for (let value = 0; value <= max + tick / 2; value += tick) ticks.push(value);
  const axis = (value: number) => (format ? format(value) : axisText(value));
  const L = Math.max(...ticks.map((value) => axis(value).length)) * 7 + 12;
  const last = rows.length - 1;
  const x = (index: number) => L + (rows.length === 1 ? (width - L - R) / 2 : (index * (width - L - R)) / last);
  const y = (value: number) => height - B - (value / max) * (height - T - B);
  const points = rows.map((row, index) => `${x(index).toFixed(1)},${y(row.value).toFixed(1)}`).join(" ");
  const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((width - L) / 90))));
  const labelled = rows.map((_, index) => index).filter((index) => index === last || (index % every === 0 && last - index >= every * 0.7));
  const shown = hover === null ? null : rows[Math.min(hover, last)];
  const at = hover === null ? last : Math.min(hover, last);

  return (
    <div className="chart" ref={host}>
      {guide ? <div className="legend" aria-hidden="true"><span><i />{series ?? unit}</span><span><i className="dash" />{guide.label}</span></div> : null}
      <svg
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        tabIndex={0}
        aria-label={`${label}. Latest: ${write(rows[last].value)} ${unit} on ${dayLabel(rows[last].date)}.`}
        onPointerMove={(event) => {
          setByKey(false);
          const px = event.clientX - event.currentTarget.getBoundingClientRect().left;
          setHover(Math.max(0, Math.min(last, Math.round(((px - L) / (width - L - R)) * last))));
        }}
        onPointerLeave={() => setHover(null)}
        onBlur={() => setHover(null)}
        onKeyDown={(event) => {
          const way = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
          if (!way) return;
          event.preventDefault();
          setByKey(true);
          setHover((current) => Math.max(0, Math.min(last, (current ?? last) + (current === null ? 0 : way))));
        }}
      >
        {ticks.map((value) => (
          <g key={value}>
            <line x1={L} x2={width - R} y1={y(value)} y2={y(value)} stroke={value === 0 ? "#c6ced9" : "#eceff3"} />
            <text x={L - 10} y={y(value) + 4} textAnchor="end">{axis(value)}</text>
          </g>
        ))}
        <polygon points={`${x(0)},${height - B} ${points} ${x(last)},${height - B}`} fill="var(--series-1)" opacity="0.08" />
        {guide ? (
          <g>
            <line x1={L} x2={width - R} y1={y(guide.value)} y2={y(guide.value)} stroke="#57657a" strokeDasharray="3 4" />
          </g>
        ) : null}
        <polyline points={points} fill="none" stroke="var(--series-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null ? <line x1={x(at)} x2={x(at)} y1={T} y2={height - B} stroke="#8b98a9" /> : null}
        <circle cx={x(at)} cy={y(rows[at].value)} r="4.5" fill="var(--series-1)" stroke="#fff" strokeWidth="2" />
        {labelled.map((index) => (
          <text key={index} x={x(index)} y={height - 6} textAnchor={rows.length === 1 ? "middle" : index === 0 ? "start" : index === last ? "end" : "middle"}>{dayLabel(rows[index].date)}</text>
        ))}
        <rect x={L} y={0} width={Math.max(0, width - L - R)} height={height - B} fill="transparent" />
      </svg>
      {shown ? (
        <div className="tip" style={{ left: Math.max(70, Math.min(width - 70, x(at))), top: Math.max(58, y(shown.value)) }}>
          <span>{dayLabel(shown.date)}</span><b>{write(shown.value)}</b> {unit}
        </div>
      ) : null}
      <span className="sr-only" role="status">{shown && byKey ? `${dayLabel(shown.date)}: ${write(shown.value)} ${unit}` : ""}</span>
    </div>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The mark in front of a step: a green tick once it is done, an empty ring until then. */
export function StepMark({ done, todo = "To do" }: { done: boolean; todo?: string }) {
  return done ? <CircleCheck size={18} className="stagedone" aria-label="Done" role="img" /> : <Circle size={18} className="stagenext" aria-label={todo} role="img" />;
}

/** A dialog: Escape and a click outside close it, focus stays inside and goes back where it was. */
export function Modal({ title, wide, onClose, children, as = "div", onSubmit }: {
  title: string; wide?: boolean; onClose: () => void; children: ReactNode; as?: "div" | "form"; onSubmit?: () => void;
}) {
  const ref = useRef<HTMLDivElement | HTMLFormElement | null>(null);
  const titleId = useId();
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = ref.current;
    (node?.querySelector<HTMLElement>("input, select, textarea") ?? node?.querySelector<HTMLElement>(FOCUSABLE))?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { close.current(); return; }
      if (event.key !== "Tab" || !node) return;
      const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) return;
      const first = items[0], lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); lastItem.focus(); }
      else if (!event.shiftKey && document.activeElement === lastItem) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  const shared = { className: `modal${wide ? " wide" : ""}`, role: "dialog", "aria-modal": true, "aria-labelledby": titleId } as const;
  const head = (
    <div className="row between">
      <h2 id={titleId}>{title}</h2>
      <button type="button" className="iconbtn" aria-label="Close" onClick={onClose}><X size={18} aria-hidden="true" /></button>
    </div>
  );
  return (
    <div className="scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      {as === "form" ? (
        <form {...shared} ref={ref as React.RefObject<HTMLFormElement>} onSubmit={(event) => { event.preventDefault(); onSubmit?.(); }}>{head}{children}</form>
      ) : (
        <div {...shared} ref={ref as React.RefObject<HTMLDivElement>}>{head}{children}</div>
      )}
    </div>
  );
}

/** Questions that open one at a time or together; the answers are in the page either way. */
export function Faq({ items }: { items: [string, ReactNode][] }) {
  return <div className="faq">{items.map(([question, answer]) => <details className="fold" key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>;
}

/* ── loading, empty, error ── */

export function Loading({ label = "Loading…", lines = 3 }: { label?: string; lines?: number }) {
  return (
    <div className="card skel" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, index) => <i key={index} style={{ width: `${90 - index * 18}%` }} />)}
    </div>
  );
}

export function ErrorNote({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div className="note bad" role="alert">
      <div className="row between">
        <span className="grow">{children}</span>
        {onRetry ? <button type="button" className="btn sm" onClick={onRetry}>Try again</button> : null}
      </div>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="card empty"><h3>{title}</h3>{children ? <div>{children}</div> : null}</div>;
}

/** Shown on public pages when the API cannot be reached: the page keeps its words, the figures wait. */
export function NumbersUnavailable() {
  return <div className="note warn" role="status">Numbers are unavailable right now. Prices and traffic figures will be back shortly. The rest of this page is up to date.</div>;
}
