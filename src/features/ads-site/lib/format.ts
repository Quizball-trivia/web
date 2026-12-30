/** Formatting for the advertiser site. Money arrives from the API in integer US cents. */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

/** Whole number with thousands separators. */
export function num(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "–";
  return Math.round(value).toLocaleString("en-US");
}

/** Cents → "$1,250" or "$12.50": budgets and list prices. */
export function usd(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) return "–";
  const rounded = Math.round(cents);
  const whole = rounded % 100 === 0;
  return `${rounded < 0 ? "−" : ""}$${(Math.abs(rounded) / 100).toLocaleString("en-US", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** An estimated amount: whole dollars from $10 up, since cents would claim an accuracy an estimate does not have. */
export const aboutUsd = (cents: number): string => `about ${usd(cents >= 1000 ? Math.round(cents / 100) * 100 : cents)}`;

/** Cents → "$1,250.00": an amount that was charged, paid or is left, so a column of them lines up. */
export function money(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) return "–";
  const rounded = Math.round(cents);
  return `${rounded < 0 ? "−" : ""}$${(Math.abs(rounded) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Signed cents for a ledger column: "+$50.00", "−$12.50", empty for zero. */
export function signedUsd(cents: number | null | undefined): string {
  if (!cents) return "";
  return `${cents > 0 ? "+" : "−"}${money(Math.abs(cents))}`;
}

/** Two significant figures, for estimates that should not look more exact than they are. */
export function sig(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value < 100) return Math.round(value);
  const step = Math.pow(10, Math.floor(Math.log10(value)) - 1);
  return Math.round(value / step) * step;
}

export type Range = { low: number; high: number };

/** "12,000 – 17,000" from a range the API already worked out. */
export function rangeText(range: Range | null | undefined): string {
  if (!range) return "–";
  return `${num(sig(range.low))}–${num(sig(range.high))}`;
}

export function hours(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "–";
  if (value >= 10) return `${num(value)} h`;
  if (value >= 1) return `${value.toFixed(1)} h`;
  return `${Math.round(value * 60)} min`;
}

export function compactMillions(value: number): string {
  return value >= 1_000_000 ? `${(value / 1_000_000).toFixed(2)}M` : num(value);
}

/** Parses a `YYYY-MM-DD` day (or the day part of a timestamp) as UTC midnight. */
export function parseDay(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(day: string, days: number): string {
  const parsed = parseDay(day);
  return parsed ? isoDay(new Date(parsed.getTime() + days * DAY_MS)) : day;
}

/** "4 Jan" */
export function dayLabel(value: string | null | undefined): string {
  const parsed = parseDay(value);
  if (!parsed) return value ?? "–";
  return `${parsed.getUTCDate()} ${MONTHS[parsed.getUTCMonth()]}`;
}

/** "4 Jan 2027" */
export function dayYearLabel(value: string | null | undefined): string {
  const parsed = parseDay(value);
  if (!parsed) return value ?? "–";
  return `${parsed.getUTCDate()} ${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
}

export function dayRange(start: string | null | undefined, end: string | null | undefined): string {
  if (!start && !end) return "–";
  return `${dayLabel(start)} – ${dayLabel(end)}`;
}

/** "4 Jan – 17 Jan 2027": a campaign's dates with the year, for places where it matters. */
export function dayRangeYear(start: string | null | undefined, end: string | null | undefined): string {
  if (!start && !end) return "–";
  return `${dayLabel(start)} – ${dayYearLabel(end)}`;
}

/** Days from `start` to `end`, both counted: 4 Jan to 10 Jan is 7. Zero when either is missing or they are the wrong way round. */
export function daysInclusive(start: string | null | undefined, end: string | null | undefined): number {
  const from = parseDay(start), to = parseDay(end);
  if (!from || !to) return 0;
  const days = Math.round((to.getTime() - from.getTime()) / DAY_MS) + 1;
  return days > 0 ? days : 0;
}

/** True for a real calendar day written `YYYY-MM-DD`. */
export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseDay(value);
  return !!parsed && isoDay(parsed) === value;
}

export function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/** One decimal, always, so a column of shares lines up; nothing and everything are written plainly. */
export function percent(share: number): string {
  const value = share * 100;
  return value === 0 || value === 100 ? `${value}%` : `${value.toFixed(1)}%`;
}
