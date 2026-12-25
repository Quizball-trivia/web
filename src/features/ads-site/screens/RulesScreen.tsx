"use client";

import { SiteFrame } from "../components/Shell";

export function RulesScreen() {
  return (
    <SiteFrame>
      <header><div><h2>How we count, and what we will not sell</h2><p>The same rules for every advertiser, written down before you pay.</p></div></header>
      <div className="grid g2">
        <div className="card stack">
          <h3>A viewable impression</h3>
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
        <div className="card stack">
          <h3>What you always get</h3>
          <ul className="list">
            <li>A report by day, country, game and device, with a CSV download.</li>
            <li>A delivery promise: the low end of the estimate, or the gap comes back to you as ad credit.</li>
            <li>A person reviews every creative within one working day and says why if the answer is no.</li>
            <li>You are charged only for campaigns we approve. A refusal returns the full amount.</li>
          </ul>
        </div>
        <div className="card stack">
          <h3>What we accept</h3>
          <p className="muted">Our audience includes under-18s, and the rules below apply in every country.</p>
          <ul className="list no">
            <li>No betting, gambling or prediction products.</li>
            <li>No alcohol, tobacco, vapes, weapons, dating or prescription medicine.</li>
            <li>No crypto, trading or high-risk finance. No political or issue advertising.</li>
            <li>No club crests, kits, player photos, league or trophy marks unless you show us the licence.</li>
            <li>No claims we cannot check, no countdown pressure aimed at children.</li>
          </ul>
        </div>
        <div className="card stack">
          <h3>What we never sell</h3>
          <ul className="list no">
            <li>No pop-ups, no video breaks, nothing that stops a match.</li>
            <li>No questions in ranked matches. Brand questions live in clearly labelled packs.</li>
            <li>No personal profiles, interests or retargeting. Targeting is by country and week.</li>
            <li>No hidden advertising: every paid placement says “Sponsored” and names the brand.</li>
          </ul>
          <p className="small muted">QuizBall Club members play without sponsor cards; stadium boards stay, as they do in a real ground.</p>
        </div>
      </div>
    </SiteFrame>
  );
}
