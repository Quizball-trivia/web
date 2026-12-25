"use client";

import type { Catalogue } from "../api/adsTypes";
import { useCatalogue } from "../hooks";
import { shareLabel } from "../lib/copy";
import { num, percent, usd } from "../lib/format";
import { OfferGrid, allOffers } from "../components/Placements";
import { SiteFrame } from "../components/Shell";
import { NumbersUnavailable } from "../components/ui";

export function PlacementsScreen({ catalogue: initial }: { catalogue: Catalogue | null }) {
  const { data } = useCatalogue(initial);
  const catalogue = data ?? null;
  const boards = catalogue?.placements.find((placement) => placement.kind === "board") ?? null;
  const loop = catalogue?.loop;
  const visitors30 = new Map((catalogue?.traffic.countries ?? []).map((country) => [country.market, country.visitors30]));
  const larger = (catalogue?.shares ?? []).filter((share) => share.slots > 1);

  return (
    <SiteFrame>
      <header>
        <div>
          <h2>Placements and prices</h2>
          <p>Flat weekly prices, per country. A price buys a share of the placement for that week; the volume next to it is what the last complete week delivered.</p>
        </div>
      </header>
      {catalogue ? null : <NumbersUnavailable />}
      <OfferGrid catalogue={catalogue} offers={allOffers(catalogue)} />
      {catalogue && boards && loop ? (
        <div className="card">
          <h3>Stadium boards: price list</h3>
          <p className="muted" style={{ marginBottom: 12 }}>
            One week. The loop has {loop.slots} slots of {loop.seconds} seconds, so one slot is on the boards {percent(1 / loop.slots)} of the time and comes round every {loop.slots * loop.seconds} seconds.
          </p>
          <div className="tblwrap"><table>
            <thead><tr><th>Country</th><th className="r">Visitors, 30 days</th><th className="r">Visitors, last week</th><th className="r">Stadium matches a week</th><th className="r">One slot, one week</th></tr></thead>
            <tbody>
              {catalogue.markets.filter((market) => boards.unitPrices[market.code] !== undefined).map((market) => (
                <tr key={market.code}>
                  <td><b>{market.name}</b></td>
                  <td className="r">{visitors30.has(market.code) ? num(visitors30.get(market.code)) : "–"}</td>
                  <td className="r">{num(market.weekVisitors)}</td>
                  <td className="r">{num(boards.weeklyImpressions[market.code])}</td>
                  <td className="r"><b>{usd(boards.unitPrices[market.code])}</b></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          {larger.length ? (
            <p className="small muted" style={{ marginTop: 10 }}>
              A bigger share of the loop costs less per slot: {larger.map((share) => `${shareLabel(share.slots, loop.slots).toLowerCase()} (${share.slots} of ${loop.slots}) is ${share.mult}× the one-slot price`).join(", ")}. The campaign builder shows the exact price for your choice.
            </p>
          ) : null}
          {catalogue.pricing.multiMarketDiscount > 0 ? (
            <p className="small muted" style={{ marginTop: 6 }}>Book {catalogue.pricing.multiMarketMin} or more countries in one campaign and the total drops {percent(catalogue.pricing.multiMarketDiscount)}.</p>
          ) : null}
        </div>
      ) : null}
    </SiteFrame>
  );
}
