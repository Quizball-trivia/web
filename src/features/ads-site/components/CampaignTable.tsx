"use client";

import type { Campaign, Catalogue } from "../api/adsTypes";
import { A } from "../context";
import { placementCopy } from "../lib/copy";
import { spendShare } from "../lib/budget";
import { dayRange, num, percent, rangeText, usd } from "../lib/format";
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
  if (!campaigns.length) return <p className="muted" style={{ padding: 18 }}>No campaigns yet.</p>;
  return (
    <div className="tblwrap"><table className="stackrows">
      <thead><tr><th>Campaign</th><th>Status</th><th>Dates</th><th className="r">Viewable impressions</th><th className="r">Budget</th><th>Spent</th></tr></thead>
      <tbody>
        {campaigns.map((campaign) => {
          const placements = placementNames(campaign, catalogue);
          const markets = campaign.markets.map((code) => (code === "row" ? "+" : code.toUpperCase())).join(" ");
          return (
            <tr key={campaign.id} className="click">
              <td className="wide">
                <A className="rowlink" to={`/app/campaigns/${campaign.id}`}><b>{campaign.name || "Untitled campaign"}</b></A>
                <div className="small muted">{[placements, markets].filter(Boolean).join(" · ")}</div>
              </td>
              <td><StatusPill status={campaign.status} /></td>
              <td className="num">{dayRange(campaign.startsOn, campaign.endsOn)}</td>
              <td className="r" data-label="Viewable impressions">
                {campaign.impressions ? <span>{num(campaign.impressions)}</span>
                  : campaign.estimate.impressions ? <span className="muted">est. {rangeText(campaign.estimate.impressions)}</span>
                  : <span className="muted">–</span>}
              </td>
              <td className="r" data-label="Budget"><span>{usd(campaign.budgetCents)}</span></td>
              <td className="spentcell" data-label="Spent">
                {SPENDING.includes(campaign.status) || campaign.spentCents > 0 ? (
                  <span className="spent">
                    <span className="num">{usd(campaign.spentCents)}</span>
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
