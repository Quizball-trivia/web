/**
 * The sums the site does itself around a budget and a price per 1,000 viewable impressions: what the public pages
 * show before anybody is signed in, and the small helpers of the campaign builder. Everything an advertiser is
 * charged or told to expect for a real campaign comes from the API's quote; nothing here replaces it.
 */
import type { Catalogue, CataloguePlacement, Market, Pricing, Quote, QuoteDates, QuoteProblem, QuoteProblemCode } from "../api/adsTypes";
import { addDays, daysInclusive, isoDay } from "./format";

/** The lowest price per 1,000 of one placement across the countries, or null when it has none. */
export function fromCpm(placement: CataloguePlacement): number | null {
  const prices = Object.values(placement.cpmCents).filter((price) => price > 0);
  return prices.length ? Math.min(...prices) : null;
}

/** The lowest price per 1,000 in the whole catalogue. */
export function lowestCpm(catalogue: Catalogue | null | undefined): number | null {
  const prices = (catalogue?.placements ?? []).map(fromCpm).filter((price): price is number => price !== null);
  return prices.length ? Math.min(...prices) : null;
}

/** Whole impressions a budget buys at a price per 1,000. */
export function impressionsFor(budgetCents: number, cpmCents: number): number {
  if (!(budgetCents > 0) || !(cpmCents > 0)) return 0;
  return Math.floor((budgetCents * 1000) / cpmCents);
}

/** What a number of impressions costs at a price per 1,000, in whole cents. */
export function costOf(impressions: number, cpmCents: number): number {
  if (!(impressions > 0) || !(cpmCents > 0)) return 0;
  return Math.floor((impressions * cpmCents) / 1000);
}

/** Viewable impressions a placement produced in a country in the last complete week: times shown × the in-view rate. */
export function weeklyViewable(placement: CataloguePlacement, market: string, inViewRate: number): number {
  const shown = placement.weeklyImpressions[market] ?? 0;
  return Math.max(0, Math.floor(shown * (inViewRate > 0 ? inViewRate : 1)));
}

export type BudgetEstimate = {
  cpmCents: number;
  /** What the budget buys at the price. */
  impressions: number;
  /** What the country produced last week. */
  weekly: number;
  /** Days of last week's audience the budget would take if it had the placement to itself; null when there is no audience. */
  days: number | null;
};

/** The home-page calculator: one placement, one country, one budget. An estimate from last week's traffic. */
export function budgetEstimate(placement: CataloguePlacement, market: string, budgetCents: number, inViewRate: number): BudgetEstimate | null {
  const cpmCents = placement.cpmCents[market];
  if (!(cpmCents > 0)) return null;
  const impressions = impressionsFor(budgetCents, cpmCents);
  const weekly = weeklyViewable(placement, market, inViewRate);
  return { cpmCents, impressions, weekly, days: weekly > 0 ? Math.max(1, Math.ceil((impressions / weekly) * 7)) : null };
}

export type PriceGroup = { cpmCents: number; markets: Market[] };

/** The countries a placement is sold in, grouped by price, dearest first; inside a group the bigger audience comes first and "every other country" last. */
export function priceGroups(placement: CataloguePlacement, markets: Market[]): PriceGroup[] {
  const groups = new Map<number, Market[]>();
  for (const market of markets) {
    const cpm = placement.cpmCents[market.code];
    if (!(cpm > 0)) continue;
    groups.set(cpm, [...(groups.get(cpm) ?? []), market]);
  }
  return [...groups.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([cpmCents, list]) => ({ cpmCents, markets: [...list].sort((a, b) => Number(a.code === "row") - Number(b.code === "row") || b.weekVisitors - a.weekVisitors) }));
}

const PRESETS = [5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000];

/** Up to five round budgets inside the allowed range, smallest first. */
export function budgetPresets(pricing: Pick<Pricing, "minBudgetCents" | "maxBudgetCents"> | null | undefined): number[] {
  const min = pricing?.minBudgetCents || 0;
  const max = pricing?.maxBudgetCents || Number.MAX_SAFE_INTEGER;
  return PRESETS.filter((preset) => preset >= min && preset <= max).slice(0, 5);
}

/** What a budget is checked against before the API answers: null when it is fine or the limits are not known. */
export function budgetProblem(budgetCents: number, pricing: Pick<Pricing, "minBudgetCents" | "maxBudgetCents"> | null | undefined): "BUDGET_TOO_LOW" | "BUDGET_TOO_HIGH" | null {
  if (!pricing) return null;
  if (pricing.minBudgetCents > 0 && budgetCents < pricing.minBudgetCents) return "BUDGET_TOO_LOW";
  if (pricing.maxBudgetCents > 0 && budgetCents > pricing.maxBudgetCents) return "BUDGET_TOO_HIGH";
  return null;
}

const FALLBACK_DATES = { leadDays: 2, horizonDays: 90, minDays: 3, maxDays: 56 };

/** The earliest start and the latest end the catalogue's rules allow today (UTC). The quote's own `dates` win once it has answered. */
export function dateLimits(pricing: Pricing | null | undefined, today: Date): QuoteDates {
  const day = isoDay(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())));
  const rules = {
    leadDays: pricing?.leadDays || FALLBACK_DATES.leadDays,
    horizonDays: pricing?.horizonDays || FALLBACK_DATES.horizonDays,
    minDays: pricing?.minDays || FALLBACK_DATES.minDays,
    maxDays: pricing?.maxDays || FALLBACK_DATES.maxDays,
  };
  return { minStart: addDays(day, rules.leadDays), maxEnd: addDays(day, rules.horizonDays), minDays: rules.minDays, maxDays: rules.maxDays };
}

const earlier = (a: string, b: string) => (a < b ? a : b);
const later = (a: string, b: string) => (a > b ? a : b);

/** The last day a campaign that starts on `startsOn` may end on. */
export function latestEnd(startsOn: string, limits: QuoteDates): string {
  return later(startsOn, earlier(limits.maxEnd, addDays(startsOn, Math.max(1, limits.maxDays) - 1)));
}

/** The first day a campaign that starts on `startsOn` may end on. */
export function earliestEnd(startsOn: string, limits: QuoteDates): string {
  return addDays(startsOn, Math.max(1, limits.minDays) - 1);
}

/** An end date that gives `days` days from `startsOn`, kept inside the limits. */
export function endFor(startsOn: string, days: number, limits: QuoteDates): string {
  return earlier(latestEnd(startsOn, limits), later(earliestEnd(startsOn, limits), addDays(startsOn, days - 1)));
}

/** The dates a new campaign opens with: the earliest start, two weeks long. */
export function defaultFlight(limits: QuoteDates): { startsOn: string; endsOn: string } {
  return { startsOn: limits.minStart, endsOn: endFor(limits.minStart, 14, limits) };
}

/**
 * When the audience cannot use the whole budget: the end date at which it roughly could, since a longer campaign has
 * more audience to show to. Null when the campaign is already as long as it may be, or nothing would change.
 */
export function suggestedEnd(quote: Pick<Quote, "budgetCents" | "expectedSpendCents" | "days">, startsOn: string, endsOn: string, limits: QuoteDates): string | null {
  const days = quote.days || daysInclusive(startsOn, endsOn);
  if (!days || !(quote.expectedSpendCents > 0) || quote.expectedSpendCents >= quote.budgetCents) return null;
  const wanted = Math.ceil((days * quote.budgetCents) / quote.expectedSpendCents);
  const end = endFor(startsOn, wanted, limits);
  return end > endsOn ? end : null;
}

/** What is wrong with a pair of dates, by the same codes the API's quote uses, so the builder can say so before the API answers. */
export function flightProblems(startsOn: string, endsOn: string, limits: QuoteDates): QuoteProblemCode[] {
  const out: QuoteProblemCode[] = [];
  if (!startsOn || !endsOn) return out;
  const days = daysInclusive(startsOn, endsOn);
  if (startsOn < limits.minStart) out.push("START_TOO_SOON");
  if (endsOn > limits.maxEnd) out.push("END_TOO_FAR");
  if (days < limits.minDays) out.push("TOO_SHORT");
  else if (limits.maxDays > 0 && days > limits.maxDays) out.push("TOO_LONG");
  return out;
}

export type ProblemField = "budget" | "start" | "end" | "inventory" | "other";

/** The field of the builder a quote problem belongs next to. */
export function problemField(code: string): ProblemField {
  if (code === "BUDGET_TOO_LOW" || code === "BUDGET_TOO_HIGH") return "budget";
  if (code === "START_TOO_SOON") return "start";
  if (code === "END_TOO_FAR" || code === "TOO_SHORT" || code === "TOO_LONG") return "end";
  if (code === "NO_INVENTORY") return "inventory";
  return "other";
}

export function problemsFor(problems: QuoteProblem[] | undefined, field: ProblemField): QuoteProblem[] {
  return (problems ?? []).filter((problem) => problemField(problem.code) === field);
}

/** How much of a budget is used, 0 to 1. */
export function spendShare(spentCents: number, budgetCents: number): number {
  if (!(budgetCents > 0) || !(spentCents > 0)) return 0;
  return Math.min(1, spentCents / budgetCents);
}
