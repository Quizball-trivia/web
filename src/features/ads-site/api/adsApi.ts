/** Calls to the QuizBall Ads API. Uses the app's API client, so the Supabase bearer token and its renewal come with it. */
import { ApiError } from "@/lib/api/api";
import { apiFetch } from "@/lib/api/client";
import type {
  AdvertiserAccount, Billing, Campaign, CampaignDetail, CampaignInput, Catalogue, Creative, CreativeSpec, Invite,
  Lead, LeadInput, Me, Member, NewAdvertiserInput, Proposal, Quote, QuoteInput, Report, Role, TopupMethod, TopupResult,
} from "./adsTypes";
import {
  listUnder, toAccount, toBilling, toCampaign, toCampaignDetail, toCatalogue, toCreative, toInvite, toLeads, toMe, toMembers,
  toProposals, toQuote, toReport, toTopupResult,
} from "./normalize";

export const ADS_API = "/api/v1/ads";

type Method = "get" | "post" | "patch" | "delete";
type CallOptions = { body?: Record<string, unknown>; query?: Record<string, string | undefined>; auth?: boolean; signal?: AbortSignal };

/** The ads endpoints are not in the generated OpenAPI types yet; the transport is the same typed client. */
const untypedFetch = apiFetch as unknown as (method: Method, path: string, options?: CallOptions) => Promise<unknown>;

export class AdsApiError extends Error {
  status: number;
  code: string | null;
  data: unknown;

  constructor(message: string, status: number, code: string | null, data: unknown) {
    super(message);
    this.name = "AdsApiError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

/** The API's error body is `{code, message, details, request_id}`; whatever an error adds (`shortCents`) is under `details`. */
function field(data: unknown, key: string): unknown {
  return data && typeof data === "object" ? (data as Record<string, unknown>)[key] : undefined;
}

function detailCents(error: unknown, key: string): number {
  if (!(error instanceof AdsApiError)) return 0;
  const value = field(field(error.data, "details"), key);
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function toAdsError(error: unknown): AdsApiError {
  if (error instanceof AdsApiError) return error;
  if (error instanceof ApiError) {
    const code = field(error.data, "code");
    const message = field(error.data, "message");
    return new AdsApiError(typeof message === "string" ? message : "Request failed", error.status, typeof code === "string" ? code : null, error.data);
  }
  // fetch() itself failed: the API is unreachable or the browser blocked the request.
  return new AdsApiError("The QuizBall Ads service cannot be reached.", 0, "NETWORK", null);
}

async function call(method: Method, path: string, options: CallOptions = {}): Promise<unknown> {
  try {
    return await untypedFetch(method, `${ADS_API}${path}`, options);
  } catch (error) {
    throw toAdsError(error);
  }
}

export function isAdsError(error: unknown, code?: string): error is AdsApiError {
  return error instanceof AdsApiError && (code === undefined || error.code === code);
}

/** How many cents are missing, from an `INSUFFICIENT_FUNDS` answer. */
export function shortCentsOf(error: unknown): number {
  return detailCents(error, "shortCents");
}

/** The codes a quote lists under `problems`; a submit refuses with the same ones (422). */
export const CAMPAIGN_RULE_CODES = ["BUDGET_TOO_LOW", "BUDGET_TOO_HIGH", "START_TOO_SOON", "END_TOO_FAR", "TOO_SHORT", "TOO_LONG", "NO_INVENTORY"];

export function isCampaignRuleError(error: unknown): error is AdsApiError {
  return error instanceof AdsApiError && !!error.code && CAMPAIGN_RULE_CODES.includes(error.code);
}

const KNOWN_MESSAGES: Record<string, string> = {
  NETWORK: "We cannot reach QuizBall Ads right now. Check your connection and try again.",
  INDUSTRY_BLOCKED: "We cannot open a self-serve account for this kind of business. Tell us about it under Custom deals.",
  INSUFFICIENT_FUNDS: "There is not enough in your balance for this. Add funds and try again.",
  PRICE_CHANGED: "The saved budget is not the one shown here. Check the budget and submit again. Nothing was held.",
  BUDGET_TOO_LOW: "The budget is below the smallest we accept. Raise it and submit again. Nothing was held.",
  BUDGET_TOO_HIGH: "The budget is above the largest we accept online. Lower it, or talk to us about a custom deal. Nothing was held.",
  START_TOO_SOON: "The start date is now too close: we need time to review the creative. Pick a later start date. Nothing was held.",
  END_TOO_FAR: "The end date is too far ahead. Pick an earlier end date. Nothing was held.",
  TOO_SHORT: "The campaign is shorter than the shortest we run. Move the end date. Nothing was held.",
  TOO_LONG: "The campaign is longer than the longest we run. Move the end date. Nothing was held.",
  NO_INVENTORY: "One of the placements has no audience in one of the countries you chose. Remove that country or placement. Nothing was held.",
  ADVERTISER_NOT_VERIFIED: "We are still checking your business, usually the same working day. This opens as soon as that is done.",
  ADVERTISER_BLOCKED: "This account is blocked. Write to nika@quizball.io.",
  CARD_UNAVAILABLE: "Card payments are not available right now. You can pay by bank transfer instead.",
};

/** A sentence a person can act on. Server text is shown only for requests the person can fix (4xx). */
export function errorText(error: unknown, fallback: string): string {
  if (!(error instanceof AdsApiError)) return fallback;
  if (error.code && KNOWN_MESSAGES[error.code]) return KNOWN_MESSAGES[error.code];
  if (error.status === 401) return "Your sign-in has run out. Sign in again.";
  if (error.status === 403) return "Your role in this account does not allow that.";
  if (error.status === 429) return "Too many tries in a short time. Wait a minute and try again.";
  if (error.status >= 400 && error.status < 500 && error.message && error.message !== "Request failed") return error.message;
  return fallback;
}

const enc = encodeURIComponent;

export const adsApi = {
  /* public */
  catalogue: async (signal?: AbortSignal): Promise<Catalogue> => {
    const catalogue = toCatalogue(await call("get", "/public/catalogue", { auth: false, signal }));
    if (!catalogue) throw new AdsApiError("Unexpected catalogue answer", 502, null, null);
    return catalogue;
  },
  invite: async (slug: string): Promise<Invite | null> => toInvite(await call("get", `/public/invites/${enc(slug)}`, { auth: false })),
  sendLead: (lead: LeadInput) => call("post", "/public/leads", { body: lead, auth: false }),

  /* account */
  me: async (): Promise<Me> => toMe(await call("get", "/me")),
  createAdvertiser: async (input: NewAdvertiserInput) => call("post", "/advertisers", { body: input }),
  account: async (aid: string): Promise<AdvertiserAccount> => toAccount(await call("get", `/advertisers/${enc(aid)}`)),
  updateAdvertiser: (aid: string, patch: { name?: string; website?: string; taxId?: string }) =>
    call("patch", `/advertisers/${enc(aid)}`, { body: patch }),

  /* creatives */
  creatives: async (aid: string): Promise<Creative[]> =>
    listUnder(await call("get", `/advertisers/${enc(aid)}/creatives`), "creatives").map(toCreative),
  createCreative: async (aid: string, input: { name: string; spec: CreativeSpec; imageDataUrl?: string }): Promise<Creative> =>
    toCreative(await call("post", `/advertisers/${enc(aid)}/creatives`, { body: input })),

  /* campaigns */
  quote: async (aid: string, input: QuoteInput, signal?: AbortSignal): Promise<Quote> =>
    toQuote(await call("post", `/advertisers/${enc(aid)}/quote`, { body: input, signal })),
  campaigns: async (aid: string): Promise<Campaign[]> =>
    listUnder(await call("get", `/advertisers/${enc(aid)}/campaigns`), "campaigns").map(toCampaign),
  createCampaign: async (aid: string, input: CampaignInput): Promise<Campaign> =>
    toCampaignDetail(await call("post", `/advertisers/${enc(aid)}/campaigns`, { body: input })).campaign,
  updateCampaign: async (cid: string, input: CampaignInput): Promise<Campaign> =>
    toCampaignDetail(await call("patch", `/campaigns/${enc(cid)}`, { body: input })).campaign,
  /**
   * Holds the campaign's budget and sends it for review. The API checks the budget and dates again and locks the prices
   * per 1,000. `expectedTotalCents` is the budget the advertiser was shown: the API refuses (PRICE_CHANGED) if the saved one differs.
   */
  submitCampaign: async (cid: string, expectedTotalCents: number): Promise<Campaign> =>
    toCampaignDetail(await call("post", `/campaigns/${enc(cid)}/submit`, { body: { expectedTotalCents } })).campaign,
  campaignAction: (cid: string, action: "pause" | "resume" | "cancel") => call("post", `/campaigns/${enc(cid)}/${action}`),
  campaign: async (cid: string): Promise<CampaignDetail> => toCampaignDetail(await call("get", `/campaigns/${enc(cid)}`)),
  report: async (cid: string): Promise<Report> => toReport(await call("get", `/campaigns/${enc(cid)}/report`)),
  reportCsv: async (cid: string): Promise<string> => {
    const answer = await call("get", `/campaigns/${enc(cid)}/report`, { query: { format: "csv" } });
    return typeof answer === "string" ? answer : "";
  },

  /* billing */
  billing: async (aid: string): Promise<Billing> => toBilling(await call("get", `/advertisers/${enc(aid)}/billing`)),
  topup: async (aid: string, amountCents: number, method: TopupMethod): Promise<TopupResult> =>
    toTopupResult(await call("post", `/advertisers/${enc(aid)}/topups`, { body: { amountCents, method } })),

  cancelTopup: (aid: string, topupId: string) => call("post", `/advertisers/${enc(aid)}/topups/${enc(topupId)}/cancel`),

  /* team */
  members: async (aid: string): Promise<Member[]> => toMembers(await call("get", `/advertisers/${enc(aid)}/members`)),
  inviteMember: (aid: string, email: string, role: Role) => call("post", `/advertisers/${enc(aid)}/members/invite`, { body: { email, role } }),
  removeMember: (aid: string, userId: string) => call("delete", `/advertisers/${enc(aid)}/members/${enc(userId)}`),
  acceptMemberInvite: (token: string) => call("post", "/member-invites/accept", { body: { token } }),

  /* custom deals */
  proposals: async (aid: string): Promise<Proposal[]> => toProposals(await call("get", `/advertisers/${enc(aid)}/proposals`)),
  /** The same request as the public form, kept with the account so the company can follow it. */
  sendOwnLead: (aid: string, lead: LeadInput) => call("post", `/advertisers/${enc(aid)}/leads`, { body: lead }),
  leads: async (aid: string): Promise<Lead[]> => toLeads(await call("get", `/advertisers/${enc(aid)}/leads`)),
  acceptProposal: (pid: string) => call("post", `/proposals/${enc(pid)}/accept`),
};
