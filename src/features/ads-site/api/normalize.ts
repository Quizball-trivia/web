/**
 * Reads API answers into the site's types. The names here are the backend's wire names, one for one
 * (`src/modules/ads` in quizball-backend): camelCase objects, lists under their own key. A field that is missing or of
 * the wrong type becomes an empty value, so a screen shows a dash instead of crashing, but no second spelling is tried:
 * a renamed field must show up as a visible gap, not be papered over.
 */
import type { Range } from "../lib/format";
import type {
  Advertiser, AdvertiserAccount, AdvertiserStatus, AdvertiserSummary, Billing, Campaign, CampaignCell, CampaignDetail, CampaignLine,
  CampaignStatus, CardSpec, Catalogue, Creative, CreativeSpec, CreativeStatus, Estimate, Goal, Invite, Lead, LedgerRow, Me,
  Member, PaceState, Proposal, Quote, QuoteDates, QuoteProblem, QuoteRow, Report, ReportDay, ReportSpendSplit, ReportSplit, Role, Topup,
  TopupResult, Wallet,
} from "./adsTypes";

type Bag = Record<string, unknown>;

const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null && !Array.isArray(value);
const bag = (value: unknown): Bag => (isBag(value) ? value : {});

function str(source: Bag, key: string): string {
  const value = source[key];
  return typeof value === "string" ? value : "";
}

function strOrNull(source: Bag, key: string): string | null {
  return str(source, key) || null;
}

function numberOf(source: Bag, key: string): number {
  const value = source[key];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function numberOrNull(source: Bag, key: string): number | null {
  const value = source[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** An array field. List endpoints wrap theirs under their own key: `listOf(bag(answer).campaigns)`. */
export function listOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** The list a list endpoint answers with, e.g. `listUnder(answer, "campaigns")` for `{campaigns:[…]}`. */
export function listUnder(value: unknown, key: string): unknown[] {
  return listOf(bag(value)[key]);
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function numberMap(value: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, item] of Object.entries(bag(value))) {
    if (typeof item === "number" && Number.isFinite(item)) out[key] = item;
  }
  return out;
}

function range(value: unknown): Range | null {
  const source = bag(value);
  const low = numberOrNull(source, "low");
  const high = numberOrNull(source, "high");
  return low === null || high === null ? null : { low, high };
}

const ZERO_RANGE: Range = { low: 0, high: 0 };

export function toCreativeSpec(value: unknown): CreativeSpec {
  const source = bag(value);
  return {
    text: str(source, "text"),
    line: str(source, "line"),
    bg: str(source, "bg") || "#0B1430",
    fg: str(source, "fg") || "#FFFFFF",
  };
}

/** Null when the answer is not a catalogue at all, so pages fall back to their static content. */
export function toCatalogue(value: unknown): Catalogue | null {
  const source = bag(value);
  if (!isBag(source.traffic) || !Array.isArray(source.markets) || !Array.isArray(source.placements)) return null;
  const traffic = bag(source.traffic);
  const loop = bag(source.loop);
  const pricing = bag(source.pricing);
  const credits = bag(source.credits);
  const estimate = bag(source.estimate);
  return {
    traffic: {
      asOf: str(traffic, "asOf"),
      visitors7: numberOf(traffic, "visitors7"),
      visitors30: numberOf(traffic, "visitors30"),
      views7: numberOf(traffic, "views7"),
      views30: numberOf(traffic, "views30"),
      perDay: numberOf(traffic, "perDay"),
      viewsPerDay: numberOf(traffic, "viewsPerDay"),
      daily: listOf(traffic.daily).map((item) => {
        const day = bag(item);
        return { date: str(day, "date"), visitors: numberOf(day, "visitors"), pageviews: numberOf(day, "pageviews") };
      }).filter((day) => day.date),
      countries: listOf(traffic.countries).map((item) => {
        const country = bag(item);
        return {
          market: str(country, "market"),
          name: str(country, "name"),
          visitors30: numberOf(country, "visitors30"),
          visitors7: numberOf(country, "visitors7"),
        };
      }),
    },
    markets: source.markets.map((item) => {
      const market = bag(item);
      return { code: str(market, "code"), name: str(market, "name"), tier: numberOf(market, "tier"), weekVisitors: numberOf(market, "weekVisitors") };
    }).filter((market) => market.code),
    placements: source.placements.map((item) => {
      const placement = bag(item);
      return {
        id: str(placement, "id"),
        name: str(placement, "name"),
        kind: oneOf(placement.kind, ["board", "card", "custom"] as const, "card"),
        mode: oneOf(placement.mode, ["self", "assist"] as const, "self"),
        cpmCents: numberMap(placement.cpmCents),
        weeklyImpressions: numberMap(placement.weeklyImpressions),
      };
    }).filter((placement) => placement.id),
    loop: { slots: numberOf(loop, "slots") || 8, seconds: numberOf(loop, "seconds") || 6 },
    pricing: {
      minBudgetCents: numberOf(pricing, "minBudgetCents"),
      maxBudgetCents: numberOf(pricing, "maxBudgetCents"),
      minDays: numberOf(pricing, "minDays"),
      maxDays: numberOf(pricing, "maxDays"),
      leadDays: numberOf(pricing, "leadDays"),
      horizonDays: numberOf(pricing, "horizonDays"),
    },
    credits: {
      pilotDefaultCents: numberOf(credits, "pilotDefaultCents"),
      matchCapCents: numberOf(credits, "matchCapCents"),
      validDays: numberOf(credits, "validDays"),
    },
    estimate: { low: numberOf(estimate, "low"), high: numberOf(estimate, "high"), inViewRate: numberOf(estimate, "inViewRate") },
  };
}

export function toInvite(value: unknown): Invite | null {
  const source = bag(value);
  const company = str(source, "company");
  if (!company) return null;
  return {
    company,
    market: str(source, "market"),
    creditCents: numberOf(source, "creditCents"),
    brand: isBag(source.brand) ? toCreativeSpec(source.brand) : null,
  };
}

const ROLES = ["owner", "manager", "creative", "billing", "viewer"] as const;
const ADVERTISER_STATUSES = ["pending", "active", "blocked"] as const;

export function toMe(value: unknown): Me {
  const source = bag(value);
  const user = bag(source.user);
  return {
    user: { id: str(user, "id"), email: str(user, "email") },
    advertisers: listOf(source.advertisers).map((item): AdvertiserSummary => {
      const advertiser = bag(item);
      return {
        id: str(advertiser, "id"),
        name: str(advertiser, "name"),
        status: oneOf<AdvertiserStatus>(advertiser.status, ADVERTISER_STATUSES, "pending"),
        role: oneOf<Role>(advertiser.role, ROLES, "viewer"),
      };
    }).filter((advertiser) => advertiser.id),
  };
}

export function toAdvertiser(value: unknown): Advertiser {
  const source = bag(value);
  return {
    id: str(source, "id"),
    name: str(source, "name"),
    country: strOrNull(source, "country"),
    industry: str(source, "industry"),
    website: strOrNull(source, "website"),
    taxId: strOrNull(source, "taxId"),
    status: oneOf<AdvertiserStatus>(source.status, ADVERTISER_STATUSES, "pending"),
  };
}

export function toWallet(value: unknown): Wallet {
  const source = bag(value);
  return {
    cashCents: numberOf(source, "cashCents"),
    creditCents: numberOf(source, "creditCents"),
    creditExpiresOn: strOrNull(source, "creditExpiresOn"),
    matchCapCents: numberOf(source, "matchCapCents"),
    matchUsedCents: numberOf(source, "matchUsedCents"),
  };
}

export function toAccount(value: unknown): AdvertiserAccount {
  const source = bag(value);
  return {
    advertiser: toAdvertiser(source.advertiser),
    role: oneOf<Role>(source.role, ROLES, "viewer"),
    wallet: toWallet(source.wallet),
    pendingPilotCreditCents: numberOf(source, "pendingPilotCreditCents"),
  };
}

export function toCreative(value: unknown): Creative {
  const source = bag(value);
  return {
    id: str(source, "id"),
    name: str(source, "name"),
    spec: toCreativeSpec(source.spec),
    imageUrl: strOrNull(source, "imageUrl"),
    status: oneOf<CreativeStatus>(source.status, ["draft", "review", "approved", "rejected"] as const, "draft"),
    reviewNote: strOrNull(source, "reviewNote"),
    createdAt: strOrNull(source, "createdAt"),
  };
}

function toLines(value: unknown): CampaignLine[] {
  return listOf(value).map((item) => {
    const line = bag(item);
    return { placementId: str(line, "placementId") };
  }).filter((line) => line.placementId);
}

function toCard(value: unknown): CardSpec {
  const source = bag(value);
  return { headline: str(source, "headline"), line: str(source, "line"), code: str(source, "code"), url: str(source, "url") };
}

export function toEstimate(value: unknown): Estimate {
  const source = bag(value);
  return { impressions: range(source.impressions), people: range(source.people), expectedSpendCents: numberOrNull(source, "expectedSpendCents"), limited: source.limited === true };
}

const CAMPAIGN_STATUSES = ["draft", "review", "scheduled", "running", "paused", "done", "rejected", "cancelled"] as const;

export function toCampaign(value: unknown): Campaign {
  const source = bag(value);
  return {
    id: str(source, "id"),
    name: str(source, "name"),
    goal: oneOf<Goal>(source.goal, ["seen", "moment", "visit"] as const, "seen"),
    status: oneOf<CampaignStatus>(source.status, CAMPAIGN_STATUSES, "draft"),
    creativeId: strOrNull(source, "creativeId"),
    card: toCard(source.card),
    markets: strings(source.markets),
    startsOn: strOrNull(source, "startsOn"),
    endsOn: strOrNull(source, "endsOn"),
    budgetCents: numberOf(source, "budgetCents"),
    spentCents: numberOf(source, "spentCents"),
    creditCents: numberOf(source, "creditCents"),
    cashCents: numberOf(source, "cashCents"),
    impressions: numberOf(source, "impressions"),
    plannedImpressions: numberOf(source, "plannedImpressions"),
    blendedCpmCents: numberOf(source, "blendedCpmCents"),
    reviewNote: strOrNull(source, "reviewNote"),
    submittedAt: strOrNull(source, "submittedAt"),
    createdAt: strOrNull(source, "createdAt"),
    lines: toLines(source.lines),
    estimate: toEstimate(source.estimate),
  };
}

function toCells(value: unknown): CampaignCell[] {
  return listOf(value).map((item): CampaignCell => {
    const cell = bag(item);
    return {
      placementId: str(cell, "placementId"),
      market: str(cell, "market"),
      cpmCents: numberOf(cell, "cpmCents"),
      budgetCents: numberOf(cell, "budgetCents"),
      plannedImpressions: numberOf(cell, "plannedImpressions"),
      impressions: numberOf(cell, "impressions"),
      spentCents: numberOf(cell, "spentCents"),
    };
  }).filter((cell) => cell.placementId && cell.market);
}

/** `{campaign, lines, creative, estimate, cells}`: what every single-campaign endpoint answers (get, create, patch, submit, pause…). */
export function toCampaignDetail(value: unknown): CampaignDetail {
  const source = bag(value);
  const lines = toLines(source.lines);
  const estimate = toEstimate(source.estimate);
  return {
    // The campaign object itself carries no lines; the list endpoint's rows do.
    campaign: { ...toCampaign(source.campaign), lines, estimate },
    lines,
    creative: isBag(source.creative) ? toCreative(source.creative) : null,
    estimate,
    cells: toCells(source.cells),
  };
}

function toQuoteDates(value: unknown): QuoteDates | null {
  const source = bag(value);
  const minStart = str(source, "minStart");
  const maxEnd = str(source, "maxEnd");
  if (!minStart || !maxEnd) return null;
  return { minStart, maxEnd, minDays: numberOf(source, "minDays"), maxDays: numberOf(source, "maxDays") };
}

export function toQuote(value: unknown): Quote {
  const source = bag(value);
  return {
    rows: listOf(source.rows).map((item): QuoteRow => {
      const row = bag(item);
      return {
        placementId: str(row, "placementId"),
        market: str(row, "market"),
        cpmCents: numberOf(row, "cpmCents"),
        budgetCents: numberOf(row, "budgetCents"),
        boughtImpressions: numberOf(row, "boughtImpressions"),
        forecastImpressions: numberOf(row, "forecastImpressions"),
        openImpressions: numberOf(row, "openImpressions"),
        plannedImpressions: numberOf(row, "plannedImpressions"),
      };
    }).filter((row) => row.placementId && row.market),
    budgetCents: numberOf(source, "budgetCents"),
    expectedSpendCents: numberOf(source, "expectedSpendCents"),
    limited: source.limited === true,
    maxUsefulBudgetCents: numberOf(source, "maxUsefulBudgetCents"),
    blendedCpmCents: numberOf(source, "blendedCpmCents"),
    days: numberOf(source, "days"),
    impressions: range(source.impressions) ?? ZERO_RANGE,
    people: range(source.people) ?? ZERO_RANGE,
    dates: toQuoteDates(source.dates),
    problems: listOf(source.problems).map((item): QuoteProblem => {
      const problem = bag(item);
      return { code: str(problem, "code"), message: str(problem, "message"), placementId: strOrNull(problem, "placementId"), market: strOrNull(problem, "market") };
    }).filter((problem) => problem.code),
  };
}

function toSplits(value: unknown): ReportSplit[] {
  return listOf(value).map((item) => ({ key: str(bag(item), "key"), impressions: numberOf(bag(item), "impressions") }));
}

function toSpendSplits(value: unknown): ReportSpendSplit[] {
  return listOf(value).map((item) => {
    const row = bag(item);
    return { key: str(row, "key"), impressions: numberOf(row, "impressions"), spentCents: numberOf(row, "spentCents"), cpmCents: numberOf(row, "cpmCents") };
  });
}

const PACE_STATES = ["ahead", "on_track", "behind", "not_started", "finished"] as const;

export function toReport(value: unknown): Report {
  const source = bag(value);
  const totals = bag(source.totals);
  const pace = bag(source.pace);
  return {
    totals: {
      people: numberOf(totals, "people"),
      impressions: numberOf(totals, "impressions"),
      shows: numberOf(totals, "shows"),
      secondsInView: numberOf(totals, "secondsInView"),
      clicks: numberOf(totals, "clicks"),
      codeCopies: numberOf(totals, "codeCopies"),
    },
    budgetCents: numberOf(source, "budgetCents"),
    spentCents: numberOf(source, "spentCents"),
    remainingCents: numberOf(source, "remainingCents"),
    effectiveCpmCents: numberOf(source, "effectiveCpmCents"),
    plannedImpressions: numberOf(source, "plannedImpressions"),
    pace: {
      expectedByNow: numberOf(pace, "expectedByNow"),
      delivered: numberOf(pace, "delivered"),
      state: oneOf<PaceState>(pace.state, PACE_STATES, "not_started"),
    },
    daysElapsed: numberOf(source, "daysElapsed"),
    daysTotal: numberOf(source, "daysTotal"),
    daily: listOf(source.daily).map((item): ReportDay => {
      const day = bag(item);
      return {
        day: str(day, "day"),
        impressions: numberOf(day, "impressions"),
        shows: numberOf(day, "shows"),
        secondsInView: numberOf(day, "secondsInView"),
        clicks: numberOf(day, "clicks"),
        spendCents: numberOf(day, "spendCents"),
      };
    }).filter((day) => day.day),
    byGame: toSplits(source.byGame),
    byDevice: toSplits(source.byDevice),
    byMarket: toSpendSplits(source.byMarket),
    byPlacement: toSpendSplits(source.byPlacement),
  };
}

export function toTopup(value: unknown): Topup {
  const source = bag(value);
  return {
    id: str(source, "id"),
    amountCents: numberOf(source, "amountCents"),
    method: oneOf(source.method, ["card", "bank"] as const, "card"),
    status: oneOf(source.status, ["pending", "paid", "cancelled"] as const, "pending"),
    reference: str(source, "reference"),
    createdAt: strOrNull(source, "createdAt"),
    paidAt: strOrNull(source, "paidAt"),
  };
}

export function toTopupResult(value: unknown): TopupResult {
  const source = bag(value);
  return { topup: toTopup(source.topup), checkoutUrl: strOrNull(source, "checkoutUrl") };
}

export function toBilling(value: unknown): Billing {
  const source = bag(value);
  return {
    wallet: toWallet(source.wallet),
    ledger: listOf(source.ledger).map((item): LedgerRow => {
      const row = bag(item);
      return {
        id: str(row, "id"),
        kind: str(row, "kind"),
        cashCents: numberOf(row, "cashCents"),
        creditCents: numberOf(row, "creditCents"),
        note: str(row, "note"),
        campaignId: strOrNull(row, "campaignId"),
        createdAt: str(row, "createdAt"),
      };
    }),
    topups: listOf(source.topups).map(toTopup),
  };
}

/** `{members, invites}`: people in the account, then invitations still open (the owner alone is sent those). */
export function toMembers(value: unknown): Member[] {
  const source = bag(value);
  const members = listOf(source.members).map((item): Member => {
    const member = bag(item);
    return {
      userId: str(member, "userId"),
      email: str(member, "email"),
      name: strOrNull(member, "name"),
      role: oneOf<Role>(member.role, ROLES, "viewer"),
      pending: false,
    };
  });
  const invites = listOf(source.invites).map((item): Member => {
    const invite = bag(item);
    return { userId: "", email: str(invite, "email"), name: null, role: oneOf<Role>(invite.role, ROLES, "viewer"), pending: true };
  });
  return [...members, ...invites];
}

export function toProposals(value: unknown): Proposal[] {
  return listUnder(value, "proposals").map((item): Proposal => {
    const proposal = bag(item);
    return {
      id: str(proposal, "id"),
      title: str(proposal, "title"),
      items: strings(proposal.items),
      priceCents: numberOf(proposal, "priceCents"),
      state: oneOf(proposal.state, ["sent", "accepted", "declined"] as const, "sent"),
      createdAt: strOrNull(proposal, "createdAt"),
    };
  }).filter((proposal) => proposal.id);
}

const LEAD_STAGES = ["new", "proposal", "won", "lost"] as const;

export function toLeads(value: unknown): Lead[] {
  return listUnder(value, "leads").map((item): Lead => {
    const lead = bag(item);
    return {
      id: str(lead, "id"),
      wants: strings(lead.wants),
      budget: str(lead, "budget"),
      notes: str(lead, "notes"),
      stage: oneOf(lead.stage, LEAD_STAGES, "new"),
      createdAt: strOrNull(lead, "createdAt"),
    };
  }).filter((lead) => lead.id);
}
