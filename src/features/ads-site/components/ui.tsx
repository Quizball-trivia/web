"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { CampaignStatus } from "../api/adsTypes";
import { CAMPAIGN_STATUS, type Tone } from "../lib/copy";
import { dayLabel, num } from "../lib/format";

export function Pill({ tone = "mute", plain, children }: { tone?: Tone | "plain"; plain?: boolean; children: ReactNode }) {
  return <span className={`pill ${tone === "mute" ? "" : tone}${plain ? " plain" : ""}`}>{children}</span>;
}

export function StatusPill({ status }: { status: CampaignStatus }) {
  const meta = CAMPAIGN_STATUS[status] ?? CAMPAIGN_STATUS.draft;
  return <Pill tone={meta.tone}>{meta.label}</Pill>;
}

export function Kpi({ label, value, hint, small }: { label: string; value: ReactNode; hint?: ReactNode; small?: boolean }) {
  return (
    <div className="kpi">
      <span>{label}</span>
      <b style={small ? { fontSize: 26 } : undefined}>{value}</b>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}

export function Bars({ rows, format = num }: { rows: { key: string; value: number }[]; format?: (value: number) => string }) {
  if (!rows.length) return <p className="muted small">Nothing to show yet.</p>;
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <div className="bars">
      {rows.map((row) => (
        <div className="bar" key={row.key}>
          <span>{row.key}</span>
          <div className="track"><div className="fill" style={{ width: `${(row.value / max) * 100}%` }} /></div>
          <b>{format(row.value)}</b>
        </div>
      ))}
    </div>
  );
}

/** A filled bar for a part of a whole (budget spent, impressions against the estimate). `label` is read out in full. */
export function Meter({ share, tone, label }: { share: number; tone?: "good" | "warn"; label: string }) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(share) ? share : 0)) * 100;
  return <div className={`meter${tone ? ` ${tone}` : ""}`} role="img" aria-label={label}><i style={{ width: `${pct}%` }} /></div>;
}

/** A message under a field, tied to it with `aria-describedby`. */
export function FieldNote({ id, tone = "bad", children }: { id?: string; tone?: "bad" | "mute"; children: ReactNode }) {
  return <p id={id} className={`fieldnote${tone === "bad" ? " bad" : ""}`} role={tone === "bad" ? "alert" : undefined}>{children}</p>;
}

type ChartRow = { date: string; value: number };
type ChartProps = { rows: ChartRow[]; label: string; unit: string; guide?: { value: number; label: string } };

const W = 720, H = 220, L = 46, R = 12, T = 12, B = 26;

/** One series by day, with a hover read-out and an optional dashed guide line (an even daily pace). */
export function AreaChart({ rows, label, unit, guide }: ChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  if (!rows.length) return <p className="muted small">No days to chart yet.</p>;
  const max = Math.max(...rows.map((row) => row.value), guide?.value ?? 0, 1) * 1.12;
  const step = Math.pow(10, Math.floor(Math.log10(max / 3)));
  const tick = [1, 2, 5, 10].map((mult) => mult * step).find((size) => max / size <= 4) ?? step * 10;
  const last = rows.length - 1;
  const x = (index: number) => L + (rows.length === 1 ? (W - L - R) / 2 : (index * (W - L - R)) / last);
  const y = (value: number) => H - B - (value / max) * (H - T - B);
  const points = rows.map((row, index) => `${x(index).toFixed(1)},${y(row.value).toFixed(1)}`).join(" ");
  const ticks: number[] = [];
  for (let value = 0; value <= max; value += tick) ticks.push(value);
  const labelled = [0, Math.floor(last / 2), last].filter((value, index, all) => all.indexOf(value) === index);
  const shown = hover === null ? null : rows[hover];

  return (
    <div className="chart">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${label}. Latest: ${num(rows[last].value)} ${unit} on ${dayLabel(rows[last].date)}.`}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const px = ((event.clientX - box.left) / box.width) * W;
          setHover(Math.max(0, Math.min(last, Math.round(((px - L) / (W - L - R)) * last))));
        }}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((value) => (
          <g key={value}>
            <line x1={L} x2={W - R} y1={y(value)} y2={y(value)} stroke="#e6eaf3" />
            <text x={L - 8} y={y(value) + 4} textAnchor="end" fontSize="11" fill="#56617f">{value >= 1000 ? `${value / 1000}k` : value}</text>
          </g>
        ))}
        {guide ? (
          <g>
            <line x1={L} x2={W - R} y1={y(guide.value)} y2={y(guide.value)} stroke="#0b1430" strokeDasharray="4 4" />
            <text x={W - R} y={y(guide.value) - 6} textAnchor="end" fontSize="11" fill="#0b1430">{guide.label}</text>
          </g>
        ) : null}
        <polygon points={`${L},${H - B} ${points} ${x(last)},${H - B}`} fill="var(--series-1)" opacity="0.12" />
        <polyline points={points} fill="none" stroke="var(--series-1)" strokeWidth="2" strokeLinejoin="round" />
        <circle cx={x(last)} cy={y(rows[last].value)} r="4.5" fill="var(--series-1)" stroke="#fff" strokeWidth="2" />
        {hover !== null ? (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#0b1430" strokeWidth="1" opacity="0.35" />
            <circle cx={x(hover)} cy={y(rows[hover].value)} r="4.5" fill="var(--series-1)" stroke="#fff" strokeWidth="2" />
          </g>
        ) : null}
        {labelled.map((index) => (
          <text key={index} x={x(index)} y={H - 6} textAnchor={index === 0 ? "start" : index === last ? "end" : "middle"} fontSize="11" fill="#56617f">
            {dayLabel(rows[index].date)}
          </text>
        ))}
        <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="transparent" />
      </svg>
      {shown && hover !== null ? (
        <div className="tip" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(shown.value) / H) * 100}%`, opacity: 1 }}>
          <b>{num(shown.value)}</b> {unit} · {dayLabel(shown.date)}
        </div>
      ) : null}
    </div>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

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
      <button type="button" className="btn sm" onClick={onClose}>Close</button>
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
  return <div className="card"><h3>{title}</h3>{children ? <div className="muted">{children}</div> : null}</div>;
}

/** Shown on public pages when the API cannot be reached: the page keeps its words, the figures wait. */
export function NumbersUnavailable() {
  return <div className="note warn" role="status">Numbers are unavailable right now. The rest of this page is up to date; prices and traffic figures will be back shortly.</div>;
}
