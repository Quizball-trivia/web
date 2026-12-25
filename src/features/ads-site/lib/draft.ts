import type { AdvertiserAccount, Campaign, CampaignLine, Catalogue, Creative, CreativeDraft } from "../api/adsTypes";
import type { Draft } from "../context";
import { marketForCountry } from "./countries";

const EMPTY_CARD = { headline: "", line: "", code: "", url: "" };

/** A fresh campaign: the advertiser's own country, no weeks yet, the brand typed on the home page as the creative. */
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
    weeks: [],
    creative: { ...brand, text: brand.text || account.advertiser.name.slice(0, 18) },
    creativeId: null,
    card: { ...EMPTY_CARD },
    agree: false,
    step: options.step ?? 0,
  };
}

/** "Book it again", "fix and resubmit" and "continue this draft": the same placements and creative, weeks chosen anew. */
export function draftFromCampaign(campaign: Campaign, creative: Creative | null, keep: { id: boolean; weeks: boolean }): Draft {
  return {
    campaignId: keep.id ? campaign.id : null,
    name: keep.id ? campaign.name : "",
    goal: campaign.goal,
    lines: campaign.lines.map((line) => ({ ...line })),
    markets: [...campaign.markets],
    weeks: keep.weeks ? [...campaign.weeks] : [],
    creative: creative
      ? { ...creative.spec, imageUrl: creative.imageUrl }
      : { text: "", line: "", bg: "#E4002B", fg: "#FFFFFF", imageUrl: null },
    creativeId: creative?.id ?? null,
    card: { ...EMPTY_CARD, ...campaign.card },
    agree: false,
    step: 2,
  };
}

export const CARD_PLACEMENTS = ["result", "home"];

export function needsCard(lines: CampaignLine[]): boolean {
  return lines.some((line) => CARD_PLACEMENTS.includes(line.placementId));
}
