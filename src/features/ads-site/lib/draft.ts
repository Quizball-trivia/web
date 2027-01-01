import type { AdvertiserAccount, Campaign, CampaignLine, CardSpec, Catalogue, Creative, CreativeDraft, Goal } from "../api/adsTypes";
import type { Draft, Plan } from "../context";
import { budgetPresets, dateLimits, defaultFlight, endFor } from "./budget";
import { marketForCountry } from "./countries";
import { addDays, isDay } from "./format";
import { boardName } from "./wallet";

const EMPTY_CARD: CardSpec = { headline: "", line: "", code: "", url: "" };
const EMPTY_CREATIVE: CreativeDraft = { text: "", line: "", bg: "#E4002B", fg: "#FFFFFF", imageUrl: null };

/** The builder's steps, in order. */
export const STEP = { goal: 0, placements: 1, where: 2, budget: 3, creative: 4, review: 5 } as const;
export const LAST_STEP = STEP.review;

const DEFAULT_BUDGET_CENTS = 10_000;

/** The budget a new campaign opens with: $100, or the nearest the catalogue allows. */
export function defaultBudgetCents(catalogue: Catalogue | null | undefined): number {
  const presets = budgetPresets(catalogue?.pricing);
  return presets.find((preset) => preset >= 10_000) ?? presets[presets.length - 1] ?? DEFAULT_BUDGET_CENTS;
}

/**
 * A fresh campaign: the advertiser's own country, the brand typed on the home page as the creative. The dates are left
 * empty: the builder fills them in from the catalogue's rules as soon as it has them.
 */
export function newDraft(options: {
  account: AdvertiserAccount;
  catalogue: Catalogue | null | undefined;
  brand: CreativeDraft;
  lines?: CampaignLine[];
  step?: number;
}): Draft {
  const { account, catalogue, brand } = options;
  const home = marketForCountry(account.advertiser.country, catalogue?.markets.map((market) => market.code) ?? []);
  return {
    campaignId: null,
    name: "",
    goal: "seen",
    lines: options.lines ?? [],
    markets: home ? [home] : [],
    startsOn: "",
    endsOn: "",
    budgetCents: defaultBudgetCents(catalogue),
    creative: { ...brand, text: brand.text || boardName(account.advertiser.name) },
    creativeId: null,
    card: { ...EMPTY_CARD },
    agree: false,
    step: options.step ?? STEP.goal,
  };
}

/** A fresh campaign from what was worked out on a public page; anything the catalogue no longer offers is left at its default. */
export function draftFromPlan(plan: Plan, options: { account: AdvertiserAccount; catalogue: Catalogue | null | undefined; brand: CreativeDraft; today: Date }): Draft {
  const { catalogue } = options;
  // As long as the estimate said the budget needs, when that is longer than a new campaign's two weeks.
  const limits = dateLimits(catalogue?.pricing, options.today);
  const flight = defaultFlight(limits);
  const endsOn = plan.days ? endFor(flight.startsOn, plan.days, limits) : flight.endsOn;
  const onSale = !catalogue || catalogue.placements.some((placement) => placement.id === plan.placementId);
  const draft = newDraft({ ...options, lines: onSale ? [{ placementId: plan.placementId }] : [], step: onSale && plan.market ? STEP.where : STEP.placements });
  const market = plan.market && (!catalogue || catalogue.markets.some((item) => item.code === plan.market)) ? plan.market : null;
  return { ...draft, startsOn: flight.startsOn, endsOn: endsOn > flight.endsOn ? endsOn : flight.endsOn, ...(market ? { markets: [market] } : {}), ...(plan.budgetCents ? { budgetCents: plan.budgetCents } : {}) };
}

/** "Run it again", "fix and resubmit" and "continue this draft": the same placements, countries, budget and creative. */
export function draftFromCampaign(campaign: Campaign, creative: Creative | null, keep: { id: boolean; dates: boolean }): Draft {
  return {
    campaignId: keep.id ? campaign.id : null,
    name: keep.id ? campaign.name : "",
    goal: campaign.goal,
    lines: campaign.lines.map((line) => ({ placementId: line.placementId })),
    markets: [...campaign.markets],
    startsOn: keep.dates && campaign.startsOn ? campaign.startsOn : "",
    endsOn: keep.dates && campaign.endsOn ? campaign.endsOn : "",
    budgetCents: campaign.budgetCents,
    creative: creative ? { ...creative.spec, imageUrl: creative.imageUrl } : { ...EMPTY_CREATIVE },
    creativeId: creative?.id ?? null,
    card: { ...EMPTY_CARD, ...campaign.card },
    agree: false,
    step: STEP.where,
  };
}

const isBag = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number): string => (typeof value === "string" ? value.slice(0, max) : "");
const GOALS: Goal[] = ["seen", "moment", "visit"];

/**
 * Reads a draft kept in the browser. A draft of today's shape comes back cleaned; one kept from the weekly-price
 * version (`{lines:[{placementId,slots}], weeks}`) is carried over: its placements, countries and creative stay, its
 * weeks become a start and an end date, and it opens with the starting budget for the advertiser to change. Anything that is not a draft at all is dropped: null.
 */
export function migrateDraft(stored: unknown): Draft | null {
  if (!isBag(stored) || !Array.isArray(stored.lines)) return null;
  const lines: CampaignLine[] = [];
  for (const item of stored.lines) {
    const id = isBag(item) && typeof item.placementId === "string" ? item.placementId : "";
    if (id && !lines.some((line) => line.placementId === id)) lines.push({ placementId: id });
  }
  const markets = Array.isArray(stored.markets) ? [...new Set(stored.markets.filter((code): code is string => typeof code === "string" && !!code))] : [];
  const old = !("budgetCents" in stored) || "weeks" in stored;
  const weeks = Array.isArray(stored.weeks) ? stored.weeks.filter(isDay).sort() : [];
  let startsOn = isDay(stored.startsOn) ? stored.startsOn : "";
  let endsOn = isDay(stored.endsOn) ? stored.endsOn : "";
  if (old && !startsOn && weeks.length) { startsOn = weeks[0]; endsOn = addDays(weeks[weeks.length - 1], 6); }
  if (!startsOn || !endsOn || endsOn < startsOn) { startsOn = ""; endsOn = ""; }
  const budget = typeof stored.budgetCents === "number" && Number.isFinite(stored.budgetCents) && stored.budgetCents > 0 ? Math.round(stored.budgetCents) : 0;
  const creative = isBag(stored.creative) ? stored.creative : {};
  const card = isBag(stored.card) ? stored.card : {};
  const step = typeof stored.step === "number" && Number.isInteger(stored.step) ? Math.min(Math.max(stored.step, 0), LAST_STEP) : 0;
  return {
    campaignId: typeof stored.campaignId === "string" && stored.campaignId ? stored.campaignId : null,
    name: text(stored.name, 80),
    goal: GOALS.includes(stored.goal as Goal) ? (stored.goal as Goal) : "seen",
    lines,
    markets,
    startsOn,
    endsOn,
    budgetCents: old && !budget ? DEFAULT_BUDGET_CENTS : budget,
    creative: {
      text: text(creative.text, 18),
      line: text(creative.line, 26),
      bg: text(creative.bg, 9) || EMPTY_CREATIVE.bg,
      fg: text(creative.fg, 9) || EMPTY_CREATIVE.fg,
      imageUrl: typeof creative.imageUrl === "string" && creative.imageUrl ? creative.imageUrl : null,
    },
    creativeId: typeof stored.creativeId === "string" && stored.creativeId ? stored.creativeId : null,
    card: { headline: text(card.headline, 40), line: text(card.line, 70), code: text(card.code, 14), url: text(card.url, 300) },
    // The old steps were numbered differently and had no budget: an old draft reopens no later than its dates.
    agree: old ? false : stored.agree === true,
    step: old ? Math.min(step, STEP.where) : step,
  };
}

export const CARD_PLACEMENTS = ["result", "home"];

export function needsCard(lines: CampaignLine[]): boolean {
  return lines.some((line) => CARD_PLACEMENTS.includes(line.placementId));
}
