"use client";

import { useState } from "react";
import type { Catalogue, CataloguePlacement } from "../api/adsTypes";
import { A, useAdsMemory } from "../context";
import { useCatalogue } from "../hooks";
import { fromCpm } from "../lib/budget";
import { placementCopy } from "../lib/copy";
import { num, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { PlacementArt } from "../components/PlacementArt";
import { OfferDialog, OfferGrid, PAY_LINE, PlacementSpecs, PriceTable, dealOffers } from "../components/Placements";
import { SiteFrame } from "../components/Shell";
import { NumbersUnavailable } from "../components/ui";

/** Every price on one screen: a row per country, a column per placement. Dearest countries first, "every other country" last. */
function RateCard({ catalogue }: { catalogue: Catalogue }) {
  const { placements } = catalogue;
  const lead = placements.find((placement) => placement.kind === "board") ?? placements[0];
  const markets = catalogue.markets
    .filter((market) => placements.some((placement) => placement.cpmCents[market.code] > 0))
    .sort((a, b) => Number(a.code === "row") - Number(b.code === "row") || (lead?.cpmCents[b.code] ?? 0) - (lead?.cpmCents[a.code] ?? 0) || b.weekVisitors - a.weekVisitors);
  return (
    <div className="card flush">
      <div className="cardhead">
        <h3>Price per 1,000 viewable impressions</h3>
        <p className="muted">In US dollars. The price is fixed for your campaign when you submit it.</p>
      </div>
      <div className="tblwrap"><table className="prices ratecard">
        <thead>
          <tr>
            <th scope="col">Country</th>
            <th scope="col" className="r">Visitors, last week</th>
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
  const from = fromCpm(placement);
  return (
    <section className="pdetail" aria-label={name}>
      <div className="stack">
        <PlacementArt id={placement.id} />
        <div><button type="button" className="btn" onClick={onPreview}>Preview with your brand</button></div>
      </div>
      <div className="stack">
        <div className="head"><h3>{name}</h3>{from !== null ? <span className="num">From {usd(from)} per 1,000</span> : null}</div>
        {copy.line ? <p className="muted">{copy.line}{placement.mode === "assist" ? " Booked online and produced by our team." : ""}</p> : null}
        <PlacementSpecs id={placement.id} name={placement.name} />
        <details className="fold">
          <summary>Price and available impressions by country</summary>
          <PriceTable placement={placement} catalogue={catalogue} caption={`${name}: price per 1,000 viewable impressions by country`} />
          <p className="small muted" style={{ marginBlock: 10 }}>{PAY_LINE}</p>
        </details>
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
          <p>One public price per 1,000 viewable impressions for every placement and country. You set one budget and are charged only for the impressions that were counted.</p>
        </div>
        <A className="btn primary" to={signedIn ? "/app/campaigns/new" : "/signin?mode=signup"}>{signedIn ? "New campaign" : "Open an account"}</A>
      </header>
      {catalogue ? (
        <>
          <ul className="terms">
            {pricing?.minBudgetCents ? <li><b>{usd(pricing.minBudgetCents)}</b><span>minimum campaign budget</span></li> : null}
            {pricing?.minDays && pricing?.maxDays ? <li><b>{pricing.minDays} to {pricing.maxDays} days</b><span>campaign length</span></li> : null}
            <li><b>Viewable impressions</b><span>the only thing that is billed</span></li>
            <li><b>Returned in full</b><span>any budget that is not spent</span></li>
          </ul>
          <RateCard catalogue={catalogue} />
          <p className="small muted">
            Visitors are unique visitors to quizball.io in the last complete week. They show the size of each market, not what one campaign receives. <A to="/how-we-count">How impressions are measured and paced</A>
          </p>
          {catalogue.placements.map((placement) => <PlacementDetail key={placement.id} placement={placement} catalogue={catalogue} onPreview={() => setOpen(placement)} />)}
        </>
      ) : <NumbersUnavailable />}
      <div style={{ borderTop: "1px solid var(--line)", paddingTop: 32 }}>
        <h3 style={{ fontSize: 22, marginBottom: 6 }}>Partnerships</h3>
        <p className="muted" style={{ marginBottom: 24 }}>Larger projects our team designs and runs with yours, at one fixed price agreed in a proposal.</p>
        <OfferGrid catalogue={catalogue} offers={dealOffers()} />
      </div>
      {open ? <OfferDialog offer={{ kind: "placement", placement: open }} catalogue={catalogue} creative={draft?.creative ?? brand} onClose={() => setOpen(null)} /> : null}
    </SiteFrame>
  );
}
