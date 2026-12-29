"use client";

import { useState } from "react";
import type { Catalogue, CataloguePlacement } from "../api/adsTypes";
import { A, useAdsMemory } from "../context";
import { useCatalogue } from "../hooks";
import { placementCopy } from "../lib/copy";
import { num, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { OfferDialog, OfferGrid, PAY_LINE, PriceTable, dealOffers } from "../components/Placements";
import { SiteFrame } from "../components/Shell";
import { NumbersUnavailable } from "../components/ui";

/** Every price on one screen: a row per country, a column per placement. Dearest countries first. */
function RateCard({ catalogue }: { catalogue: Catalogue }) {
  const { placements } = catalogue;
  const lead = placements.find((placement) => placement.kind === "board") ?? placements[0];
  const markets = catalogue.markets
    .filter((market) => placements.some((placement) => placement.cpmCents[market.code] > 0))
    .sort((a, b) => (lead?.cpmCents[b.code] ?? 0) - (lead?.cpmCents[a.code] ?? 0) || b.weekVisitors - a.weekVisitors);
  return (
    <div className="card flush">
      <div className="cardhead">
        <h3>Price per 1,000 viewable impressions</h3>
        <p className="muted">US dollars. A price is fixed for your campaign when you submit it; a later change to this list never touches a submitted campaign.</p>
      </div>
      <div className="tblwrap"><table className="prices ratecard">
        <thead>
          <tr>
            <th scope="col">Country</th>
            <th scope="col" className="r">Visitors last week</th>
            {placements.map((placement) => <th scope="col" className="r" key={placement.id}>{placement.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {markets.map((market, index) => {
            const price = lead?.cpmCents[market.code] ?? 0;
            const previous = index ? lead?.cpmCents[markets[index - 1].code] ?? 0 : price;
            return (
              <tr key={market.code} className={index && price !== previous ? "pricestep" : undefined}>
                <th scope="row">{market.name}</th>
                <td className="r muted">{num(market.weekVisitors)}</td>
                {placements.map((placement) => (
                  <td className="r" key={placement.id}>{placement.cpmCents[market.code] > 0 ? <b>{usd(placement.cpmCents[market.code])}</b> : <span className="muted">–</span>}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table></div>
    </div>
  );
}

function PlacementDetail({ placement, catalogue, onPreview }: { placement: CataloguePlacement; catalogue: Catalogue; onPreview: () => void }) {
  const copy = placementCopy(placement.id, placement.name);
  const name = placement.name || copy.name;
  return (
    <section className="card pdetail" aria-label={name}>
      <div className="stack">
        <div className="row">
          {placement.mode === "assist" ? <span className="tag y">Book online, we build it</span> : <span className="tag">Book it yourself</span>}
        </div>
        <h3>{name}</h3>
        {copy.line ? <p>{copy.line}</p> : null}
        {copy.where ? <div><span className="eyebrow">Where it shows</span><p className="muted">{copy.where}</p></div> : null}
        {copy.counted ? <div><span className="eyebrow">How it is counted</span><p className="muted">{copy.counted}</p></div> : null}
        {copy.spec ? <div><span className="eyebrow">What we need from you</span><p className="muted">{copy.spec}</p></div> : null}
        <div><button type="button" className="btn" onClick={onPreview}>See it in the game</button></div>
      </div>
      <div className="stack">
        <PriceTable placement={placement} catalogue={catalogue} caption={`${name}: price per 1,000 viewable impressions by country`} />
        <p className="small muted">{PAY_LINE}</p>
      </div>
    </section>
  );
}

export function PlacementsScreen({ catalogue: initial }: { catalogue: Catalogue | null }) {
  const { data } = useCatalogue(initial);
  const catalogue = data ?? null;
  const session = useAdsSession();
  const { brand, draft } = useAdsMemory();
  const [open, setOpen] = useState<CataloguePlacement | null>(null);
  const signedIn = session.status === "ready" || session.status === "needs-account";
  const pricing = catalogue?.pricing;

  return (
    <SiteFrame>
      <header>
        <div>
          <h2>Placements and prices</h2>
          <p>
            Every placement has a public price per 1,000 viewable impressions, by country. You set one budget for a campaign, choose its countries and dates, and pay only for the impressions that were counted.
          </p>
        </div>
        <A className="btn primary" to={signedIn ? "/app/campaigns/new" : "/signin?mode=signup"}>{signedIn ? "New campaign" : "Open your ad account"}</A>
      </header>
      {catalogue ? (
        <>
          <ul className="terms">
            {pricing?.minBudgetCents ? <li><b>{usd(pricing.minBudgetCents)}</b><span>smallest campaign budget</span></li> : null}
            {pricing?.minDays && pricing?.maxDays ? <li><b>{pricing.minDays} to {pricing.maxDays} days</b><span>how long a campaign runs</span></li> : null}
            <li><b>Counted impressions only</b><span>what a budget is spent on</span></li>
            <li><b>Back to your balance</b><span>where unspent budget goes</span></li>
          </ul>
          <RateCard catalogue={catalogue} />
          <p className="small muted">
            Weekly volumes below are estimates from the last complete week: how many viewable impressions each placement produced in each country. They show how much audience there is, not what one campaign receives. <A to="/how-we-count">How we count and how a budget is paced</A>
          </p>
          {catalogue.placements.map((placement) => <PlacementDetail key={placement.id} placement={placement} catalogue={catalogue} onPreview={() => setOpen(placement)} />)}
        </>
      ) : <NumbersUnavailable />}
      <div>
        <h3 style={{ marginBottom: 6 }}>Built with you</h3>
        <p className="muted" style={{ marginBottom: 14 }}>These are not sold per 1,000. We agree the scope with you and send a proposal with one fixed price.</p>
        <OfferGrid catalogue={catalogue} offers={dealOffers()} />
      </div>
      {open ? <OfferDialog offer={{ kind: "placement", placement: open }} catalogue={catalogue} creative={draft?.creative ?? brand} onClose={() => setOpen(null)} /> : null}
    </SiteFrame>
  );
}
