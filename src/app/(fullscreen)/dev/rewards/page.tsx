"use client";

/**
 * Dev hub: every reward moment a player can see, on one page — when it shows, why, and a preview. Trophy ceremonies
 * play inline with fixture data; the other moments open their own dev labs. Nothing is granted. Guarded by NODE_ENV.
 */
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { BoardTrophyUnlockOverlay, parseBoardTrophySlug } from "@/components/shared/BoardTrophy";
import { WlChampionUnlockOverlay } from "@/components/shared/WlChampionUnlockOverlay";
import { WorldCupUnlockOverlay } from "@/components/shared/WorldCupUnlockOverlay";

type Inline =
  | { kind: "board"; slug: string; place: 1 | 2 | 3 }
  | { kind: "wl"; place: 1 | 2 | 3 }
  | { kind: "wc"; place: 1 | 2 | 3 };

interface Moment {
  name: string;
  when: string;
  links?: Array<{ label: string; href: string }>;
  inline?: Array<{ label: string; play: Inline }>;
  note?: string;
}

const GROUPS: Array<{ title: string; intro: string; moments: Moment[] }> = [
  {
    title: "Once a season",
    intro: "Shown on the first login after a season is published, before any other ceremony.",
    moments: [
      {
        name: "Season recap: rewards on login",
        when: "Every player who played the season: badge, frame (5+ days), Regular (20+ days), named awards. Staff accounts are excluded.",
        links: [
          { label: "Rewards moment", href: "/dev/season2-awards?tab=login" },
          { label: "All awards", href: "/dev/season2-awards?tab=awards" },
          { label: "Profile honours", href: "/dev/season2-awards?tab=profile" },
        ],
      },
      {
        name: "Season Wrapped (the story)",
        when: "Players with 20+ days in the season; replayable from the profile for 14 days.",
        links: [{ label: "Play the story", href: "/dev/season2-awards?tab=login&play=1" }],
      },
      {
        name: "Board trophy (country / club leaderboard podium)",
        when: "At the season reset, the top 3 of every country and club board with 10+ players. Your screenshot: No. 1 of the Real Madrid fans board.",
        inline: [
          { label: "Country No. 1", play: { kind: "board", slug: "lb-s2-country-ge", place: 1 } },
          { label: "Country No. 2", play: { kind: "board", slug: "lb-s2-country-ge", place: 2 } },
          { label: "Club No. 1", play: { kind: "board", slug: "lb-s2-club-fc-barcelona", place: 1 } },
          { label: "Club No. 3", play: { kind: "board", slug: "lb-s2-club-fc-barcelona", place: 3 } },
        ],
      },
    ],
  },
  {
    title: "Unlocks (badges, titles, items)",
    intro: "The shared unlock moment: one card per new thing, with Wear / See in collection. Queued, one at a time.",
    moments: [
      {
        name: "New badge / title / frame / item",
        when: "Whenever a badge, title or item is granted: achievements, Road levels, crates, awards, Old Guard.",
        note: "Badges with no art yet show a generic medal: Old Guard, Season Road, Top Fan, Clean Sweep, Perfect Ten, Time on the Ball, First Edition, Voice of the Fans, Bug Hunter.",
        links: [
          { label: "One of every kind", href: "/dev/unlock?all=1" },
          { label: "Badge", href: "/dev/unlock?kind=badge" },
          { label: "Title", href: "/dev/unlock?kind=title" },
          { label: "Frame", href: "/dev/unlock?kind=frame" },
          { label: "Card animation", href: "/dev/unlock?kind=card_animation" },
          { label: "Celebration", href: "/dev/unlock?kind=celebration" },
          { label: "Ball", href: "/dev/unlock?kind=ball" },
          { label: "Stadium", href: "/dev/unlock?kind=stadium" },
          { label: "Tifo", href: "/dev/unlock?kind=tifo" },
          { label: "Kit", href: "/dev/unlock?kind=kit" },
        ],
      },
      {
        name: "Season honours (badges and titles on surfaces)",
        when: "How an earned honour looks the moment you get it, on your profile and in games.",
        links: [
          { label: "Ceremony", href: "/dev/awards?tab=ceremony" },
          { label: "Profile", href: "/dev/awards?tab=profile" },
          { label: "In game", href: "/dev/awards?tab=ingame" },
          { label: "Frames, titles, badges", href: "/dev/flair" },
        ],
      },
    ],
  },
  {
    title: "After a game",
    intro: "Shown over or after the result screen.",
    moments: [
      {
        name: "Streak moment",
        when: "The first online win of the day keeps or starts the streak; freezes and repairs.",
        links: [{ label: "Streak lab", href: "/dev/streak" }],
      },
      {
        name: "Shmanini card drop",
        when: "A sticker card can drop at the end of a Season 3 game.",
        links: [
          { label: "Card drop over a result", href: "/dev/sticker-result" },
          { label: "Pack openings", href: "/dev/sticker-pack" },
          { label: "Shmanini album moments", href: "/dev/panini" },
        ],
      },
      {
        name: "Matchday reward sheet",
        when: "After a finished game: Matchday progress, first-finish and good-result Season XP, the calendar.",
        note: "No dev preview yet: play any game on localhost with rewards on.",
      },
    ],
  },
  {
    title: "Store and Season Road",
    intro: "Rewards a player opens or claims.",
    moments: [
      {
        name: "Cup Draw (crate opening)",
        when: "Opening a crate from the store: one random item, odds shown first.",
        links: [
          { label: "Kick-off draw", href: "/dev/cup-draw?draw=kickoff" },
          { label: "Derby draw", href: "/dev/cup-draw?draw=derby" },
          { label: "Final draw", href: "/dev/cup-draw?draw=final" },
          { label: "Legendary result", href: "/dev/cup-draw?draw=final&rarity=legendary" },
        ],
      },
      {
        name: "Season Road levels and Season Pass",
        when: "Season XP levels up the Road; each level hands its reward; the Pass unlocks its track. Needs an open season.",
        links: [{ label: "Season Road (real page)", href: "/store/road" }],
      },
      {
        name: "Card animations",
        when: "Earned or bought card animations on the profile card.",
        links: [{ label: "All card animations", href: "/dev/card-animations" }],
      },
      {
        name: "New store items (12-01 wave)",
        when: "Celebrations, balls and tifos as they look in the store.",
        links: [{ label: "Store wave", href: "/dev/new-items" }],
      },
    ],
  },
  {
    title: "Events",
    intro: "Weekend League / ორშაბათობა and the World Cup event.",
    moments: [
      {
        name: "Weekend League podium",
        when: "Top 3 of a Weekend League final.",
        inline: [
          { label: "1st", play: { kind: "wl", place: 1 } },
          { label: "2nd", play: { kind: "wl", place: 2 } },
          { label: "3rd", play: { kind: "wl", place: 3 } },
        ],
        links: [
          { label: "Reward reveal", href: "/dev/wl-rewards" },
          { label: "Champion card", href: "/dev/wl-champion" },
          { label: "Prize card", href: "/dev/wl-prize-card" },
        ],
      },
      {
        name: "World Cup podium",
        when: "Top 3 of the World Cup event.",
        inline: [
          { label: "1st", play: { kind: "wc", place: 1 } },
          { label: "2nd", play: { kind: "wc", place: 2 } },
          { label: "3rd", play: { kind: "wc", place: 3 } },
        ],
        links: [{ label: "Medals and cards", href: "/dev/wc-badges" }],
      },
    ],
  },
];

export default function DevRewardsPage() {
  const [playing, setPlaying] = useState<Inline | null>(null);
  const [closing, setClosing] = useState(false);
  if (process.env.NODE_ENV !== "development") {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  // Event overlays fade out when `open` turns false; unmount only after that.
  const close = () => {
    setClosing(true);
    window.setTimeout(() => {
      setPlaying(null);
      setClosing(false);
    }, 450);
  };
  let overlay: ReactNode = null;
  if (playing?.kind === "board") {
    const trophy = parseBoardTrophySlug(playing.slug);
    if (trophy) overlay = <BoardTrophyUnlockOverlay key={`${playing.slug}-${playing.place}`} trophy={trophy} place={playing.place} onClose={close} />;
  } else if (playing?.kind === "wl") {
    overlay = <WlChampionUnlockOverlay key={`wl-${playing.place}`} place={playing.place} weekLabel="Week 1" open={!closing} onClose={close} />;
  } else if (playing?.kind === "wc") {
    overlay = <WorldCupUnlockOverlay key={`wc-${playing.place}`} place={playing.place} open={!closing} onClose={close} />;
  }

  return (
    <main className="min-h-dvh bg-surface-page px-4 py-8 font-poppins text-white sm:px-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-black">Every reward moment</h1>
        <p className="mt-1 text-sm text-white/60">
          What a player can be shown, when, and why. Buttons play the real overlay here; links open its lab. Nothing is granted.
        </p>
        {GROUPS.map((group) => (
          <section key={group.title} className="mt-8">
            <h2 className="text-lg font-extrabold">{group.title}</h2>
            <p className="text-[13px] text-white/50">{group.intro}</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {group.moments.map((m) => (
                <article key={m.name} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <h3 className="text-[15px] font-bold">{m.name}</h3>
                  <p className="mt-1 text-[13px] text-white/70">{m.when}</p>
                  {m.note && <p className="mt-2 text-[12px] text-amber-300/80">{m.note}</p>}
                  {(m.inline?.length || m.links?.length) ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {m.inline?.map((i) => (
                        <button
                          key={i.label}
                          type="button"
                          onClick={() => setPlaying(i.play)}
                          className="rounded-full bg-brand-yellow px-3 py-1.5 text-[12px] font-bold text-black"
                        >
                          ▶ {i.label}
                        </button>
                      ))}
                      {m.links?.map((l) => (
                        <Link key={l.href} href={l.href} className="rounded-full border border-white/15 px-3 py-1.5 text-[12px] font-bold text-white/90 hover:bg-white/10">
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
      {overlay}
    </main>
  );
}
