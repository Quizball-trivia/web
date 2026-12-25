"use client";

import type { Campaign, Catalogue } from "../api/adsTypes";
import { A } from "../context";
import { placementCopy } from "../lib/copy";
import { dayRange, num, rangeText, usd } from "../lib/format";
import { StatusPill } from "./ui";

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
    <div className="tblwrap"><table>
      <thead><tr><th>Campaign</th><th>Status</th><th>Dates</th><th className="r">Impressions</th><th className="r">Cost</th></tr></thead>
      <tbody>
        {campaigns.map((campaign) => {
          const placements = placementNames(campaign, catalogue);
          const markets = campaign.markets.map((code) => (code === "row" ? "+" : code.toUpperCase())).join(" ");
          return (
            <tr key={campaign.id} className="click">
              <td>
                <A className="rowlink" to={`/app/campaigns/${campaign.id}`}><b>{campaign.name || "Untitled campaign"}</b></A>
                <div className="small muted">{[placements, markets].filter(Boolean).join(" · ")}</div>
              </td>
              <td><StatusPill status={campaign.status} /></td>
              <td className="num">{dayRange(campaign.startsOn, campaign.endsOn)}</td>
              <td className="r">
                {campaign.deliveredImpressions ? num(campaign.deliveredImpressions)
                  : campaign.estimate.impressions ? <span className="muted">est. {rangeText(campaign.estimate.impressions)}</span>
                  : <span className="muted">–</span>}
              </td>
              <td className="r">{usd(campaign.priceCents)}</td>
            </tr>
          );
        })}
      </tbody>
    </table></div>
  );
}
