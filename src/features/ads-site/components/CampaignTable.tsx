"use client";

import type { Campaign, Catalogue } from "../api/adsTypes";
import { A } from "../context";
import { placementCopy } from "../lib/copy";
import { spendShare } from "../lib/budget";
import { dayRange, money, num, percent, rangeText, usd } from "../lib/format";
import { Meter, StatusPill } from "./ui";

/** Statuses in which money has been spent or is being spent. */
const SPENDING = ["running", "paused", "done"];

export function placementNames(campaign: Campaign, catalogue: Catalogue | null | undefined): string {
  return campaign.lines
    .map((line) => catalogue?.placements.find((placement) => placement.id === line.placementId)?.name ?? placementCopy(line.placementId).name)
    .join(" + ");
}

export function marketNames(codes: string[], catalogue: Catalogue | null | undefined): string {
  return codes.map((code) => catalogue?.markets.find((market) => market.code === code)?.name ?? code.toUpperCase()).join(", ");
}

export function CampaignTable({ campaigns, catalogue }: { campaigns: Campaign[]; catalogue: Catalogue | null | undefined }) {
  const marketList = (codes: string[]) => {
    const names = codes.map((code) => catalogue?.markets.find((market) => market.code === code)?.name ?? code.toUpperCase());
    return names.length > 2 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : names.join(", ");
  };
  if (!campaigns.length) return <div className="empty"><h3>No campaigns yet</h3><p>A campaign holds its placements, countries, dates, budget and creative.</p></div>;
  return (
    <div className="tblwrap"><table className="stackrows campaigns">
      <thead><tr><th>Campaign</th><th>Status</th><th>Dates</th><th className="r">Viewable impressions</th><th className="r">Budget</th><th>Spent</th></tr></thead>
      <tbody>
        {campaigns.map((campaign) => {
          const placements = placementNames(campaign, catalogue);
          const markets = marketList(campaign.markets);
          return (
            <tr key={campaign.id} className="click">
              <td className="wide">
                <A className="rowlink" to={`/app/campaigns/${campaign.id}`}><b>{campaign.name || "Untitled campaign"}</b></A>
                <div className="small muted">{[placements, markets].filter(Boolean).join(" · ")}</div>
              </td>
              <td><StatusPill status={campaign.status} /></td>
              <td className="num nw">{dayRange(campaign.startsOn, campaign.endsOn)}</td>
              <td className="r" data-label="Viewable impressions">
                {campaign.impressions ? <span>{num(campaign.impressions)}</span>
                  : campaign.estimate.impressions ? <span className="muted">est. <span className="nw">{rangeText(campaign.estimate.impressions)}</span></span>
                  : <span className="muted">–</span>}
              </td>
              <td className="r" data-label="Budget"><span>{usd(campaign.budgetCents)}</span></td>
              <td className="spentcell" data-label="Spent">
                {SPENDING.includes(campaign.status) || campaign.spentCents > 0 ? (
                  <span className="spent">
                    <span className="delivery num"><span>{money(campaign.spentCents)}</span><span className="muted pct">{percent(spendShare(campaign.spentCents, campaign.budgetCents))}</span></span>
                    <Meter share={spendShare(campaign.spentCents, campaign.budgetCents)} tone={campaign.status === "done" ? "good" : undefined} label={`${percent(spendShare(campaign.spentCents, campaign.budgetCents))} of the budget spent`} />
                  </span>
                ) : <span className="muted">–</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table></div>
  );
}
