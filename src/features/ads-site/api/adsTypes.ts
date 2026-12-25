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
  capacity: number;
  /** Price of one unit for one week, by market. */
  unitPrices: Record<MarketCode, number>;
  /** Times the placement was shown in the last complete week, by market. */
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

export type Catalogue = {
  traffic: Traffic;
  markets: Market[];
  placements: CataloguePlacement[];
  loop: { slots: number; seconds: number };
  shares: { slots: number; mult: number }[];
  pricing: { minCents: number; roundCents: number; multiMarketMin: number; multiMarketDiscount: number };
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
export type CampaignLine = { placementId: string; slots: number };
export type CardSpec = { headline: string; line: string; code: string; url: string };

export type Estimate = { impressions: Range | null; people: Range | null; hours: Range | null };

export type Campaign = {
  id: string;
  name: string;
  goal: Goal;
  status: CampaignStatus;
  creativeId: string | null;
  card: CardSpec;
  markets: MarketCode[];
  weeks: string[];
  startsOn: string | null;
  endsOn: string | null;
  priceCents: number;
  creditCents: number;
  cashCents: number;
  promiseImpressions: number;
  reviewNote: string | null;
  submittedAt: string | null;
  createdAt: string | null;
  /** Viewable impressions delivered so far; null when the list did not say. */
  deliveredImpressions: number | null;
  lines: CampaignLine[];
  estimate: Estimate;
};

export type CampaignDetail = { campaign: Campaign; lines: CampaignLine[]; creative: Creative | null; estimate: Estimate };

export type CampaignInput = {
  name: string;
  goal: Goal;
  lines: CampaignLine[];
  markets: MarketCode[];
  weeks: string[];
  creativeId: string | null;
  card: CardSpec;
};

export type QuoteInput = { lines: CampaignLine[]; markets: MarketCode[]; weeks: string[] };
export type QuoteRow = {
  placementId: string;
  slots: number;
  market: MarketCode;
  weekPriceCents: number;
  /** For all the chosen weeks. */
  totalCents: number;
  /** The three estimates are for ONE week of this line in this market; the quote's top-level ranges cover the whole campaign. */
  impressions: number;
  people: number;
  hours: number;
};
export type QuoteWeek = { weekStart: string; bookable: boolean; reason: "TOO_SOON" | "SOLD_OUT" | null; boardSlotsOpen: number | null };
export type Quote = {
  rows: QuoteRow[];
  grossCents: number;
  discountCents: number;
  totalCents: number;
  impressions: Range;
  people: Range;
  hours: Range;
  promiseImpressions: number;
  cpmCents: number;
  weeks: QuoteWeek[];
};

export type ReportDay = { day: string; impressions: number; shows: number; secondsInView: number; clicks: number };
export type ReportSplit = { key: string; impressions: number };
export type Report = {
  totals: { people: number; impressions: number; shows: number; secondsInView: number; clicks: number; codeCopies: number };
  promiseImpressions: number;
  /** Booked time the advertiser kept the campaign paused, in seconds. */
  pausedSeconds: number;
  /** The promise for the time it was not paused: what the shortfall credit is measured against. */
  promiseDueImpressions: number;
  daysElapsed: number;
  daysTotal: number;
  daily: ReportDay[];
  byGame: ReportSplit[];
  byDevice: ReportSplit[];
  byMarket: ReportSplit[];
  byPlacement: ReportSplit[];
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
