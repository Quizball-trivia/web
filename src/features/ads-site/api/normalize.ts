/**
 * Reads API answers defensively. The contract fixes the names inside the documented shapes; for the parts it leaves
 * open (the campaign object, list wrappers) both camelCase and the database's snake_case are accepted, so a harmless
 * difference in the backend does not blank a screen.
 */
import type { Range } from "../lib/format";
import type {
  Advertiser, AdvertiserAccount, AdvertiserStatus, AdvertiserSummary, Billing, Campaign, CampaignDetail, CampaignLine,
  CampaignStatus, CardSpec, Catalogue, Creative, CreativeSpec, CreativeStatus, Estimate, Goal, Invite, LedgerRow, Me,
  Member, Proposal, Quote, QuoteRow, QuoteWeek, Report, ReportDay, ReportSplit, Role, Topup, TopupResult, Wallet,
} from "./adsTypes";

type Bag = Record<string, unknown>;

const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null && !Array.isArray(value);
const bag = (value: unknown): Bag => (isBag(value) ? value : {});
const snake = (key: string) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

function read(source: Bag, ...keys: string[]): unknown {
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) return source[key];
    const alt = snake(key);
    if (source[alt] !== undefined && source[alt] !== null) return source[alt];
  }
  return undefined;
}

function str(source: Bag, ...keys: string[]): string {
  const value = read(source, ...keys);
  return typeof value === "string" ? value : typeof value === "number" ? String(value) : "";
}

function strOrNull(source: Bag, ...keys: string[]): string | null {
  const value = str(source, ...keys);
  return value === "" ? null : value;
}

function numberOf(source: Bag, ...keys: string[]): number {
  const value = read(source, ...keys);
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : 0;
}

function numberOrNull(source: Bag, ...keys: string[]): number | null {
  const value = read(source, ...keys);
  if (value === undefined) return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** A list endpoint may answer with a bare array or wrap it (`{campaigns:[…]}`, `{items:[…]}`). */
export function listOf(value: unknown, ...keys: string[]): unknown[] {
  if (Array.isArray(value)) return value;
  const source = bag(value);
  for (const key of [...keys, "items", "data", "rows"]) {
    if (Array.isArray(source[key])) return source[key] as unknown[];
  }
  return [];
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function numberMap(value: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, item] of Object.entries(bag(value))) {
    const parsed = typeof item === "number" ? item : Number(item);
    if (Number.isFinite(parsed)) out[key] = parsed;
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
          market: str(country, "market", "code"),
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
        capacity: numberOf(placement, "capacity"),
        unitPrices: numberMap(placement.unitPrices),
        weeklyImpressions: numberMap(placement.weeklyImpressions),
      };
    }).filter((placement) => placement.id),
    loop: { slots: numberOf(loop, "slots") || 8, seconds: numberOf(loop, "seconds") || 6 },
    shares: listOf(source.shares).map((item) => ({ slots: numberOf(bag(item), "slots"), mult: numberOf(bag(item), "mult") })).filter((share) => share.slots > 0),
    pricing: {
      minCents: numberOf(pricing, "minCents"),
      roundCents: numberOf(pricing, "roundCents"),
      multiMarketMin: numberOf(pricing, "multiMarketMin"),
      multiMarketDiscount: numberOf(pricing, "multiMarketDiscount"),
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
    return { placementId: str(line, "placementId"), slots: numberOf(line, "slots") || 1 };
  }).filter((line) => line.placementId);
}

function toCard(value: unknown): CardSpec {
  const source = bag(value);
  return { headline: str(source, "headline"), line: str(source, "line"), code: str(source, "code"), url: str(source, "url") };
}

export function toEstimate(value: unknown): Estimate {
  const source = bag(value);
  return { impressions: range(source.impressions), people: range(source.people), hours: range(source.hours) };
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
    weeks: strings(source.weeks).map((week) => week.slice(0, 10)),
    startsOn: strOrNull(source, "startsOn")?.slice(0, 10) ?? null,
    endsOn: strOrNull(source, "endsOn")?.slice(0, 10) ?? null,
    priceCents: numberOf(source, "priceCents"),
    creditCents: numberOf(source, "creditCents"),
    cashCents: numberOf(source, "cashCents"),
    promiseImpressions: numberOf(source, "promiseImpressions"),
    reviewNote: strOrNull(source, "reviewNote"),
    submittedAt: strOrNull(source, "submittedAt"),
    createdAt: strOrNull(source, "createdAt"),
    deliveredImpressions: numberOrNull(source, "deliveredImpressions", "impressions"),
    lines: toLines(source.lines),
    estimate: toEstimate(source.estimate),
  };
}

export function toCampaignDetail(value: unknown): CampaignDetail {
  const source = bag(value);
  const campaign = toCampaign(isBag(source.campaign) ? source.campaign : source);
  const lines = toLines(source.lines);
  const estimate = toEstimate(source.estimate);
  return {
    campaign: { ...campaign, lines: lines.length ? lines : campaign.lines },
    lines: lines.length ? lines : campaign.lines,
    creative: isBag(source.creative) ? toCreative(source.creative) : null,
    estimate: estimate.impressions || estimate.people ? estimate : campaign.estimate,
  };
}

export function toQuote(value: unknown): Quote {
  const source = bag(value);
  return {
    rows: listOf(source.rows).map((item): QuoteRow => {
      const row = bag(item);
      return {
        placementId: str(row, "placementId"),
        slots: numberOf(row, "slots") || 1,
        market: str(row, "market"),
        weekPriceCents: numberOf(row, "weekPriceCents"),
        totalCents: numberOf(row, "totalCents"),
        impressions: numberOf(row, "impressions"),
        people: numberOf(row, "people"),
        hours: numberOf(row, "hours"),
      };
    }),
    grossCents: numberOf(source, "grossCents"),
    discountCents: numberOf(source, "discountCents"),
    totalCents: numberOf(source, "totalCents"),
    impressions: range(source.impressions) ?? ZERO_RANGE,
    people: range(source.people) ?? ZERO_RANGE,
    hours: range(source.hours) ?? ZERO_RANGE,
    promiseImpressions: numberOf(source, "promiseImpressions"),
    cpmCents: numberOf(source, "cpmCents"),
    weeks: listOf(source.weeks).map((item): QuoteWeek => {
      const week = bag(item);
      return {
        weekStart: str(week, "weekStart").slice(0, 10),
        bookable: week.bookable === true,
        reason: strOrNull(week, "reason"),
        boardSlotsOpen: numberOrNull(week, "boardSlotsOpen"),
      };
    }).filter((week) => week.weekStart),
  };
}

function toSplits(value: unknown): ReportSplit[] {
  return listOf(value).map((item) => ({ key: str(bag(item), "key"), impressions: numberOf(bag(item), "impressions") }));
}

export function toReport(value: unknown): Report {
  const source = bag(value);
  const totals = bag(source.totals);
  return {
    totals: {
      people: numberOf(totals, "people"),
      impressions: numberOf(totals, "impressions"),
      shows: numberOf(totals, "shows"),
      secondsInView: numberOf(totals, "secondsInView"),
      clicks: numberOf(totals, "clicks"),
      codeCopies: numberOf(totals, "codeCopies"),
    },
    promiseImpressions: numberOf(source, "promiseImpressions"),
    daysElapsed: numberOf(source, "daysElapsed"),
    daysTotal: numberOf(source, "daysTotal"),
    daily: listOf(source.daily).map((item): ReportDay => {
      const day = bag(item);
      return {
        day: str(day, "day").slice(0, 10),
        impressions: numberOf(day, "impressions"),
        shows: numberOf(day, "shows"),
        secondsInView: numberOf(day, "secondsInView"),
        clicks: numberOf(day, "clicks"),
      };
    }).filter((day) => day.day),
    byGame: toSplits(source.byGame),
    byDevice: toSplits(source.byDevice),
    byMarket: toSplits(source.byMarket),
    byPlacement: toSplits(source.byPlacement),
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
  return { topup: toTopup(isBag(source.topup) ? source.topup : source), checkoutUrl: strOrNull(source, "checkoutUrl") };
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

export function toMembers(value: unknown): Member[] {
  const source = bag(value);
  const members = listOf(value, "members").map((item): Member => {
    const member = bag(item);
    return {
      userId: str(member, "userId", "id"),
      email: str(member, "email"),
      name: strOrNull(member, "name", "nickname"),
      role: oneOf<Role>(member.role, ROLES, "viewer"),
      pending: member.pending === true,
    };
  });
  const invites = listOf(source.invites).map((item): Member => {
    const invite = bag(item);
    return { userId: "", email: str(invite, "email"), name: null, role: oneOf<Role>(invite.role, ROLES, "viewer"), pending: true };
  });
  return [...members, ...invites];
}

export function toProposals(value: unknown): Proposal[] {
  return listOf(value, "proposals").map((item): Proposal => {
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
