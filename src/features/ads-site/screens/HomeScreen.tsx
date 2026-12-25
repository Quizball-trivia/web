"use client";

import { useEffect } from "react";
import type { Catalogue } from "../api/adsTypes";
import { A, useAdsMemory, type InviteMemo } from "../context";
import { useCatalogue } from "../hooks";
import { compactMillions, dayLabel, dayYearLabel, num, percent, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { ImagePicker, Swatches, withColor } from "../components/BrandFields";
import { OfferGrid, allOffers, fromPrice } from "../components/Placements";
import { PublicShell } from "../components/Shell";
import { StageBox } from "../components/Stage";
import { AreaChart, Bars, NumbersUnavailable } from "../components/ui";

type Props = {
  catalogue: Catalogue | null;
  /** Set on /for/<slug>: the page is addressed to one company. */
  invite?: InviteMemo | null;
  /** The invite link could not be read: "unknown" (wrong or old link) or "unavailable" (API down). */
  inviteProblem?: "unknown" | "unavailable" | null;
};

const HOW = [
  ["Pick", "Choose placements, countries and weeks. The estimate updates as you go."],
  ["Create", "Type your name or upload a logo and see it in a real match before you pay."],
  ["We check it", "A person reviews every creative within one working day. A refusal returns the full amount."],
  ["Watch it run", "People reached, viewable impressions and time on screen, by day, country, game and device."],
];

export function HomeScreen({ catalogue: initial, invite = null, inviteProblem = null }: Props) {
  const { data } = useCatalogue(initial);
  const catalogue = data ?? null;
  const session = useAdsSession();
  const { brand, setBrand, rememberInvite } = useAdsMemory();
  const signedIn = session.status === "ready" || session.status === "needs-account";

  // Remember the invite across the sign-in redirect, and start the try-out with the brand it was prepared with.
  useEffect(() => {
    if (!invite) return;
    rememberInvite(invite);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per invite link
  }, [invite?.slug]);
  const shownBrand = !brand.text && !brand.imageUrl && invite?.brand ? { ...brand, ...invite.brand } : brand;

  const traffic = catalogue?.traffic ?? null;
  const boards = catalogue?.placements.find((placement) => placement.kind === "board") ?? null;
  const boardFrom = boards ? fromPrice(boards) : null;
  const stadiumMatches = boards ? Object.values(boards.weeklyImpressions).reduce((sum, value) => sum + value, 0) : 0;
  const market = catalogue?.markets.find((item) => item.code === invite?.market) ?? null;
  const credit = invite?.creditCents ?? catalogue?.credits.pilotDefaultCents ?? 0;
  const marketPrice = market && boards ? boards.unitPrices[market.code] : undefined;
  const marketMatches = market && boards ? boards.weeklyImpressions[market.code] : undefined;
  const countries = (traffic?.countries ?? []).filter((country) => country.market !== "row").sort((a, b) => b.visitors30 - a.visitors30).slice(0, 9);
  const others = traffic?.countries.find((country) => country.market === "row");
  const loop = catalogue?.loop;
  const cta = signedIn ? "/app" : "/signin?mode=signup";

  return (
    <PublicShell>
      <section className="hero">
        <div className="stack" style={{ gap: 16 }}>
          {invite ? <span className="tag y" style={{ alignSelf: "flex-start" }}>Prepared for {invite.company}</span> : null}
          <h1>
            Put <b>{(shownBrand.text || "your brand").toUpperCase()}</b> on the boards of a football game
            {traffic ? <> with {num(traffic.visitors30)} visitors in the last 30 days.</> : <> played in a 3D stadium.</>}
          </h1>
          <p className="lead">
            QuizBall is a football trivia game played in a 3D stadium. The boards round the pitch are yours to book: by country, by week
            {boardFrom !== null ? <>, from {usd(boardFrom)}</> : null}. Type your name and look right.
          </p>
          <div className="try">
            <div className="row">
              <label className="f grow">Brand name
                <input className="in" maxLength={18} value={shownBrand.text} onChange={(event) => setBrand({ ...shownBrand, text: event.target.value })} />
              </label>
              <label className="f grow">Second panel (optional)
                <input className="in" maxLength={26} value={shownBrand.line} onChange={(event) => setBrand({ ...shownBrand, line: event.target.value })} />
              </label>
            </div>
            <div className="row between">
              <Swatches value={shownBrand.bg} onPick={(bg) => setBrand(withColor(shownBrand, bg))} />
              <ImagePicker creative={shownBrand} onChange={setBrand} addLabel="Upload a logo" changeLabel="Change logo" dark />
            </div>
          </div>
          <div className="row">
            <A className="btn yellow lg" to={cta}>
              {signedIn ? "Open the ads manager" : <>Open your ad account{credit ? ` · ${usd(credit)} credit inside` : ""}</>}
            </A>
            <A className="btn ghost onink" to="/custom">Talk to us about a custom deal</A>
          </div>
          {market && marketPrice !== undefined ? (
            <p className="small" style={{ color: "#9aa6cc" }}>
              {market.name}: {marketMatches !== undefined ? <>about {num(marketMatches)} stadium matches a week carry the boards. </> : null}
              One board slot for one week is {usd(marketPrice)}.{credit >= marketPrice ? ` Your ${usd(credit)} credit covers it.` : ""}
            </p>
          ) : null}
          {inviteProblem === "unknown" ? <p className="small" style={{ color: "#ffd9a8" }} role="status">This invite link is not in use any more. You can still open an account below.</p> : null}
          {inviteProblem === "unavailable" ? <p className="small" style={{ color: "#ffd9a8" }} role="status">We could not read your invite just now. Reload this page before you open your account, so the credit that comes with the invite is attached to it.</p> : null}
        </div>
        <StageBox scenes={["k-goal", "sky", "k-q", "ttt", "m-goal", "m-q"]} creative={shownBrand} dark />
      </section>

      <div className="ticker" aria-hidden="true"><div>
        {[0, 1].map((copy) => (
          <span key={copy} style={{ marginRight: 0 }}>
            {traffic ? <><span><b>{num(traffic.visitors30)}</b> unique visitors in 30 days</span><span><b>{num(traffic.views30)}</b> page views</span></> : null}
            {stadiumMatches ? <span><b>{num(stadiumMatches)}</b> stadium matches last week</span> : null}
            <span><b>12</b> languages</span>
            <span>No pop-ups <b>·</b> no video breaks <b>·</b> no ranked questions for sale</span>
            <span>Counted in line with the <b>IAB in-game guidelines</b></span>
          </span>
        ))}
      </div></div>

      <section className="band">
        <h2>Traffic</h2>
        <p className="sub">
          Unique visitors and page views on quizball.io, from QuizBall&apos;s own web analytics with bots removed. Registered accounts play no part in these numbers.
          {traffic?.asOf ? <> 30 days to {dayYearLabel(traffic.asOf)}.</> : null}
        </p>
        {traffic ? (
          <div className="grid g2">
            <div className="stack" style={{ gap: 16 }}>
              <div className="facts" style={{ alignSelf: "stretch" }}>
                <div className="kpi"><b>{num(traffic.visitors30)}</b><span>unique visitors, 30 days</span></div>
                <div className="kpi"><b>{num(traffic.visitors7)}</b><span>unique visitors, 7 days</span></div>
                <div className="kpi"><b>{num(traffic.perDay)}</b><span>visitors a day, last week</span></div>
                <div className="kpi"><b>{compactMillions(traffic.views30)}</b><span>page views, 30 days</span></div>
                <div className="kpi"><b>{num(traffic.views7)}</b><span>page views, 7 days</span></div>
                <div className="kpi"><b>{traffic.visitors7 ? (traffic.views7 / traffic.visitors7).toFixed(1) : "–"}</b><span>page views per visitor, 7 days</span></div>
              </div>
              <div className="card">
                <h3>Unique visitors a day{traffic.daily.length ? `, ${dayLabel(traffic.daily[0].date)} to ${dayLabel(traffic.daily[traffic.daily.length - 1].date)}` : ""}</h3>
                <AreaChart rows={traffic.daily.map((day) => ({ date: day.date, value: day.visitors }))} label="Unique visitors a day" unit="visitors" />
                {stadiumMatches ? <p className="small muted" style={{ marginTop: 8 }}>{num(stadiumMatches)} matches were played on a stadium stage with boards last week.</p> : null}
              </div>
            </div>
            <div className="card">
              <h3>Unique visitors by country, 30 days</h3>
              <Bars rows={countries.map((country) => ({ key: country.name, value: country.visitors30 }))} />
              {others ? <p className="small muted" style={{ marginTop: 10 }}>{num(others.visitors30)} more visitors came from other countries.</p> : null}
            </div>
          </div>
        ) : <NumbersUnavailable />}
      </section>

      <section className="band alt">
        <h2>What you can book</h2>
        <p className="sub">Placements you can book yourself in a few minutes, and some we build with you. Every price is public and every placement says how it is counted.</p>
        {catalogue ? null : <div style={{ marginBottom: 16 }}><NumbersUnavailable /></div>}
        <OfferGrid catalogue={catalogue} offers={allOffers(catalogue)} />
        {loop && catalogue ? (
          <p className="small muted" style={{ marginTop: 14 }}>
            The board loop has {loop.slots} slots of {loop.seconds} seconds, so one slot is on the boards {percent(1 / loop.slots)} of the time and comes round every {loop.slots * loop.seconds} seconds.
            {catalogue.pricing.multiMarketDiscount > 0 ? ` Book ${catalogue.pricing.multiMarketMin} or more countries in one campaign and the total drops ${percent(catalogue.pricing.multiMarketDiscount)}.` : ""}
          </p>
        ) : null}
      </section>

      <section className="band">
        <h2>How it works</h2>
        <div className="grid g4" style={{ marginTop: 14 }}>
          {HOW.map(([title, text], index) => (
            <div className="card" key={title}><span className="eyebrow">Step {index + 1}</span><h3 style={{ margin: "6px 0" }}>{title}</h3><p className="muted">{text}</p></div>
          ))}
        </div>
        <div className="row" style={{ marginTop: 22 }}>
          <A className="btn primary lg" to={cta}>{signedIn ? "Open the ads manager" : "Open your ad account"}</A>
          <A className="btn" to="/how-we-count">Read how we count</A>
        </div>
      </section>
    </PublicShell>
  );
}
