"use client";

import { SiteFrame } from "../components/Shell";

export function RulesScreen() {
  return (
    <SiteFrame>
      <header><div><h2>Measurement and rules</h2><p>What counts as an impression, how a budget is spent and what we refuse to run. The same rules for every advertiser, written down before you pay.</p></div></header>
      <section className="rules">
        <div><h3>A viewable impression</h3><p className="muted">What counts, and what does not.</p></div>
        <div className="stack">
          <ul className="list">
            <li>At least half of one of your board panels is on screen and faces the camera, within 55° of straight on.</li>
            <li>Your panels in view together cover at least 1.5% of the game picture.</li>
            <li>That holds for one continuous second. We check five times a second, on the viewer&apos;s device.</li>
            <li>Counted once per game screen. A match and its search screen are separate screens. Later appearances on the same screen are counted as “times shown” and add to time on screen, not to impressions.</li>
            <li>Things that pass in front of a board (the footballers, the question card) are not subtracted in this version, so a board can count while it is partly covered.</li>
            <li>A card (the full-time card, the home billboard, the matchmaking line) counts when at least half of it is on screen for one continuous second, once each time the screen is opened. Taps and code copies are counted beside it and are only kept for a view that was counted.</li>
            <li>Hidden tabs, paused scenes and screens left within five seconds count nothing.</li>
            <li>The game&apos;s own test accounts are not filtered out separately.</li>
          </ul>
          <p className="small muted">This is in line with the IAB and MRC in-game measurement guidelines (version 2.0). It is not accredited: no in-game measurement is independently accredited today, ours included, so the rule is written here in full.</p>
          <p className="small muted">Covered boards are the known gap. We are working on subtracting what stands in front of a board, and will say here when the rule changes.</p>
        </div>
      </section>
      <section className="rules">
        <div><h3>What you pay for</h3><p className="muted">Your budget is a ceiling, not a fee.</p></div>
        <div className="stack">
          <ul className="list">
            <li>Only viewable impressions are billed. Each one costs a thousandth of the public price per 1,000 for its placement and country.</li>
            <li>Later appearances on the same screen, time on screen, taps and code copies are reported and cost nothing.</li>
            <li>The prices are fixed for your campaign when you submit it. A later change to the price list never touches a submitted campaign.</li>
            <li>Your budget is the most a campaign can cost. Impressions counted after a part of the budget is used up are reported and not charged.</li>
            <li>Unspent budget goes back to your balance the day after the last day, or at once if you stop the campaign early.</li>
            <li>The impressions and people shown before you pay are estimates from the last complete week of traffic. They are not a guarantee, and you never pay for an estimate: only for what was counted.</li>
          </ul>
        </div>
      </section>
      <section className="rules">
        <div><h3>How a budget is paced</h3><p className="muted">Evenly, from the first day to the last.</p></div>
        <div className="stack">
          <ul className="list">
            <li>The budget is shared between your placements and countries by the size of each audience and its price. You see the split before you pay.</li>
            <li>Each part is spread evenly over your dates: every day aims to show what is left of it divided by the days that are left.</li>
            <li>If the audience is larger than needed, your creative is shown in fewer of the matches, so the budget lasts to the last day.</li>
            <li>If the audience is smaller than needed, your creative is shown as often as the placement allows. What still cannot be used is not charged and comes back to you.</li>
            <li>Pausing shows nothing and spends nothing. The last day does not move.</li>
            <li>Several brands can run on the same placement in the same country. The boards show them in turn.</li>
          </ul>
        </div>
      </section>
      <section className="rules">
        <div><h3>What we do not run</h3><p className="muted">Our audience includes under-18s. These rules apply in every country.</p></div>
        <div className="stack">
          <ul className="list">
            <li>No betting, gambling or prediction products.</li>
            <li>No alcohol, tobacco, vapes, weapons, dating or prescription medicine.</li>
            <li>No crypto, trading or high-risk finance. No political or issue advertising.</li>
            <li>No club crests, kits, player photos, league or trophy marks unless you show us the licence.</li>
            <li>No claims we cannot check, no countdown pressure aimed at children.</li>
          </ul>
        </div>
      </section>
      <section className="rules">
        <div><h3>What you always get</h3></div>
        <div className="stack">
          <ul className="list">
            <li>A report by day, country, game and device, with budget spent and price per 1,000, and a CSV download.</li>
            <li>A person reviews every creative within one working day and says why if the answer is no.</li>
            <li>A refusal returns the whole budget. So does cancelling before the first day.</li>
          </ul>
        </div>
      </section>
      <section className="rules">
        <div><h3>What we never sell</h3></div>
        <div className="stack">
          <ul className="list">
            <li>No pop-ups, no video breaks, nothing that stops a match.</li>
            <li>No questions in ranked matches. Brand questions live in clearly labelled packs.</li>
            <li>No personal profiles, interests or retargeting. Targeting is by country and dates.</li>
            <li>No hidden advertising: every paid placement says “Sponsored” and names the brand.</li>
          </ul>
          <p className="small muted">QuizBall Club members play without sponsor cards; stadium boards stay, as they do in a real ground.</p>
        </div>
      </section>
    </SiteFrame>
  );
}
