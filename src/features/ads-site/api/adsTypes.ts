/** Wire shapes of the QuizBall Ads API (`/api/v1/ads`), as the advertiser site uses them. Money is integer US cents. */
import type { Range } from "../lib/format";

export type MarketCode = string;

export type Market = { code: MarketCode; name: string; tier: number; weekVisitors: number };

export type PlacementKind = "board" | "card" | "custom";
export type PlacementMode = "self" | "assist";

export type CataloguePlacement = {
  id: string;
  name: string;
  kind: PlacementKind;
  mode: PlacementMode;
  /** Price per 1,000 viewable impressions, by market. */
  cpmCents: Record<MarketCode, number>;
  /** Times the placement was shown in the last complete week, by market (before the in-view rate). */
  weeklyImpressions: Record<MarketCode, number>;
};

export type TrafficDay = { date: string; visitors: number; pageviews: number };
export type TrafficCountry = { market: MarketCode; name: string; visitors30: number; visitors7: number };

export type Traffic = {
  asOf: string;
  visitors7: number;
  visitors30: number;
  views7: number;
  views30: number;
  perDay: number;
  viewsPerDay: number;
  daily: TrafficDay[];
  countries: TrafficCountry[];
};

/** The limits a campaign must keep: budget in cents, length in days, how soon it may start and how far ahead it may end. */
export type Pricing = { minBudgetCents: number; maxBudgetCents: number; minDays: number; maxDays: number; leadDays: number; horizonDays: number };

export type Catalogue = {
  traffic: Traffic;
  markets: Market[];
  placements: CataloguePlacement[];
  loop: { slots: number; seconds: number };
  pricing: Pricing;
  credits: { pilotDefaultCents: number; matchCapCents: number; validDays: number };
  estimate: { low: number; high: number; inViewRate: number };
};

export type CreativeSpec = { text: string; line: string; bg: string; fg: string };
/** What the stage preview draws: a spec plus an optional finished image (a URL or a local data URL). */
export type CreativeDraft = CreativeSpec & { imageUrl?: string | null };

export type Invite = { company: string; market: MarketCode; creditCents: number; brand: CreativeSpec | null };

export type Role = "owner" | "manager" | "creative" | "billing" | "viewer";
export type AdvertiserStatus = "pending" | "active" | "blocked";

export type AdvertiserSummary = { id: string; name: string; status: AdvertiserStatus; role: Role };
export type Me = { user: { id: string; email: string }; advertisers: AdvertiserSummary[] };

export type Advertiser = {
  id: string;
  name: string;
  country: string | null;
  industry: string;
  website: string | null;
  taxId: string | null;
  status: AdvertiserStatus;
};

export type Wallet = {
  cashCents: number;
  creditCents: number;
  creditExpiresOn: string | null;
  matchCapCents: number;
  matchUsedCents: number;
};

export type AdvertiserAccount = {
  advertiser: Advertiser;
  role: Role;
  wallet: Wallet;
  /** The pilot credit the business check will add; 0 once the company is checked. */
  pendingPilotCreditCents: number;
};

export type CreativeStatus = "draft" | "review" | "approved" | "rejected";
export type Creative = {
  id: string;
  name: string;
  spec: CreativeSpec;
  imageUrl: string | null;
  status: CreativeStatus;
  reviewNote: string | null;
  createdAt: string | null;
};

export type Goal = "seen" | "moment" | "visit";
export type CampaignStatus = "draft" | "review" | "scheduled" | "running" | "paused" | "done" | "rejected" | "cancelled";
export type CampaignLine = { placementId: string };
export type CardSpec = { headline: string; line: string; code: string; url: string };

export type Estimate = {
  impressions: Range | null;
  people: Range | null;
  /** What the audience was expected to use of the budget when the campaign was last saved; null when the API did not say. */
  expectedSpendCents: number | null;
  /** The audience was expected to use clearly less than the budget. */
  limited: boolean;
};

export type Campaign = {
  id: string;
  name: string;
  goal: Goal;
  status: CampaignStatus;
  creativeId: string | null;
  card: CardSpec;
  markets: MarketCode[];
  startsOn: string | null;
  endsOn: string | null;
  /** The amount held for the campaign. */
  budgetCents: number;
  /** What counted impressions have cost so far; final once the campaign has ended. */
  spentCents: number;
  /** How the held budget was split between ad credit and cash. */
  creditCents: number;
  cashCents: number;
  /** Viewable impressions counted so far. */
  impressions: number;
  /** The impressions the budget was expected to buy when it was submitted (an estimate). */
  plannedImpressions: number;
  blendedCpmCents: number;
  reviewNote: string | null;
  submittedAt: string | null;
  createdAt: string | null;
  lines: CampaignLine[];
  estimate: Estimate;
};

/** One placement in one country: its locked price, its part of the budget and what it has delivered. */
export type CampaignCell = {
  placementId: string;
  market: MarketCode;
  cpmCents: number;
  budgetCents: number;
  plannedImpressions: number;
  impressions: number;
  spentCents: number;
};

export type CampaignDetail = { campaign: Campaign; lines: CampaignLine[]; creative: Creative | null; estimate: Estimate; cells: CampaignCell[] };

export type CampaignInput = {
  name: string;
  goal: Goal;
  lines: CampaignLine[];
  markets: MarketCode[];
  startsOn: string;
  endsOn: string;
  budgetCents: number;
  creativeId: string | null;
  card: CardSpec;
};

export type QuoteInput = { lines: CampaignLine[]; markets: MarketCode[]; startsOn: string; endsOn: string; budgetCents: number };
export type QuoteRow = {
  placementId: string;
  market: MarketCode;
  cpmCents: number;
  /** This row's part of the budget. */
  budgetCents: number;
  /** What that part would buy at the price. */
  boughtImpressions: number;
  /** What the audience is expected to produce over the dates. */
  forecastImpressions: number;
  /** What is still free of other campaigns. */
  openImpressions: number;
  /** The smaller of bought and open: what the campaign is expected to deliver. */
  plannedImpressions: number;
};
export type QuoteProblemCode = "BUDGET_TOO_LOW" | "BUDGET_TOO_HIGH" | "START_TOO_SOON" | "END_TOO_FAR" | "TOO_SHORT" | "TOO_LONG" | "NO_INVENTORY";
export type QuoteProblem = { code: QuoteProblemCode | string; message: string; placementId: string | null; market: MarketCode | null };
export type QuoteDates = { minStart: string; maxEnd: string; minDays: number; maxDays: number };
export type Quote = {
  rows: QuoteRow[];
  budgetCents: number;
  expectedSpendCents: number;
  /** The audience can use clearly less than the budget. */
  limited: boolean;
  /** The budget at which every row is exactly full. */
  maxUsefulBudgetCents: number;
  blendedCpmCents: number;
  days: number;
  impressions: Range;
  people: Range;
  dates: QuoteDates | null;
  problems: QuoteProblem[];
};

/** `spendCents` is what the day's impressions cost at their prices per 1,000, before the budget's cap. */
export type ReportDay = { day: string; impressions: number; shows: number; secondsInView: number; clicks: number; spendCents: number };
export type ReportSplit = { key: string; impressions: number };
/** A split that carries money: by country and by placement. `cpmCents` is the price fixed at submit, averaged by budget when the row covers several; what was paid per 1,000 is `spentCents` over `impressions`. */
export type ReportSpendSplit = ReportSplit & { spentCents: number; cpmCents: number };
export type PaceState = "ahead" | "on_track" | "behind" | "not_started" | "finished";
export type Report = {
  totals: { people: number; impressions: number; shows: number; secondsInView: number; clicks: number; codeCopies: number };
  budgetCents: number;
  spentCents: number;
  remainingCents: number;
  /** Spend per 1,000 counted impressions; 0 when nothing was counted. */
  effectiveCpmCents: number;
  plannedImpressions: number;
  pace: { expectedByNow: number; delivered: number; state: PaceState };
  daysElapsed: number;
  daysTotal: number;
  daily: ReportDay[];
  byGame: ReportSplit[];
  byDevice: ReportSplit[];
  byMarket: ReportSpendSplit[];
  byPlacement: ReportSpendSplit[];
};

export type LedgerKind =
  | "topup" | "pilot_credit" | "match_credit" | "goodwill_credit" | "shortfall_credit"
  | "hold" | "release" | "refund" | "credit_expiry";
export type LedgerRow = {
  id: string;
  kind: LedgerKind | string;
  cashCents: number;
  creditCents: number;
  note: string;
  campaignId: string | null;
  createdAt: string;
};

export type TopupMethod = "card" | "bank";
export type Topup = {
  id: string;
  amountCents: number;
  method: TopupMethod;
  status: "pending" | "paid" | "cancelled";
  reference: string;
  createdAt: string | null;
  paidAt: string | null;
};
export type Billing = { wallet: Wallet; ledger: LedgerRow[]; topups: Topup[] };
export type TopupResult = { topup: Topup; checkoutUrl: string | null };

export type Member = { userId: string; email: string; name: string | null; role: Role; pending: boolean };

export type Proposal = {
  id: string;
  title: string;
  items: string[];
  priceCents: number;
  state: "sent" | "accepted" | "declined";
  createdAt: string | null;
};

/** A custom-deal request this company sent, and where it stands. */
export type Lead = {
  id: string;
  wants: string[];
  budget: string;
  notes: string;
  stage: "new" | "proposal" | "won" | "lost";
  createdAt: string | null;
};

export type LeadInput = { company: string; email: string; wants: string[]; budget: string; notes: string };
export type NewAdvertiserInput = { name: string; country: string; industry: string; website?: string; inviteSlug?: string };
