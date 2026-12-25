/** Formatting for the advertiser site. Money arrives from the API in integer US cents. */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

/** Whole number with thousands separators. */
export function num(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "–";
  return Math.round(value).toLocaleString("en-US");
}

/** Cents → "$1,250" or "$12.50". */
export function usd(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) return "–";
  const rounded = Math.round(cents);
  const whole = rounded % 100 === 0;
  return `${rounded < 0 ? "−" : ""}$${(Math.abs(rounded) / 100).toLocaleString("en-US", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Signed cents for a ledger column: "+$50", "−$12.50", empty for zero. */
export function signedUsd(cents: number | null | undefined): string {
  if (!cents) return "";
  return `${cents > 0 ? "+" : "−"}${usd(Math.abs(cents))}`;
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
  return `${num(sig(range.low))} – ${num(sig(range.high))}`;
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

/** A week is named by its Monday and runs to Sunday. */
export function weekLabel(weekStart: string): string {
  return dayRange(weekStart, addDays(weekStart, 6));
}

/** The next `count` Mondays after today (UTC), for asking the API about weeks before any is chosen. */
export function upcomingMondays(today: Date, count: number): string[] {
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const toMonday = (8 - start.getUTCDay()) % 7 || 7;
  const first = new Date(start.getTime() + toMonday * DAY_MS);
  return Array.from({ length: count }, (_, index) => isoDay(new Date(first.getTime() + index * 7 * DAY_MS)));
}

export function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

export function percent(share: number): string {
  const value = share * 100;
  return `${Number.isInteger(Math.round(value * 10) / 10) ? Math.round(value) : (Math.round(value * 10) / 10).toFixed(1)}%`;
}
