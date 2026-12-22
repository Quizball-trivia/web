import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import type { Flair } from "../api";

vi.mock("@/lib/config", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => <div data-testid="plain-avatar" />, AvatarFlag: () => null }));
vi.mock("@/components/AvatarPreview", () => ({ AvatarPreview: () => <div data-testid="figure" /> }));

const { TierFrameAvatar } = await import("@/components/TierFrameAvatar");
const { RankFrameCard } = await import("@/features/profile/components/RankFrameCard");
const { FutCard } = await import("@/features/zone-match/ZoneMatchFutCard");
const { SeatFlairAvatar, SeatFlairTitle } = await import("../SeatFlair");
const { wordSeats } = await import("@/features/wordgames/RoomGameShell");
const { toPartyStandings } = await import("@/features/wordgames/party");
const { PartyQuizResultsScreen } = await import("@/features/party/PartyQuizResultsScreen");
const { ResultSeats } = await import("@/features/online-kit/ResultSeats");

const LOOK = { skin: "s2", jersey: "j1" };
const FRAMED: Flair = {
  frame: { item: "frame_chalk", kind: "store", stamp: null },
  title: { id: "hat_trick_hero", seal: "bronze", params: {}, validUntil: null },
  pins: [],
};
const PLAIN: Flair = { frame: null, title: null, pins: [] };

const wrap = (node: React.ReactNode) => render(<FixedLocaleProvider locale="en">{node}</FixedLocaleProvider>);

describe("seat flair (Season 3 on)", () => {
  afterEach(cleanup);

  it("reserves the shield for leaderboard rows, even with a frame equipped", () => {
    const frame = { kind: "store", id: "frame_chalk" } as const;
    const { container } = wrap(<>
      <TierFrameAvatar tier="Legend" avatarCustomization={LOOK} flairFrame={frame} />
      <RankFrameCard tier="Legend" tierLabel="Legend" customization={LOOK} flairFrame={frame} portrait />
      <TierFrameAvatar tier="Academy" avatarCustomization={LOOK} />
    </>);
    expect(container.querySelector('[data-flair-frame], [data-frame-figure], img[src*="_frame.png"]')).toBeNull();
    cleanup();
    wrap(<TierFrameAvatar leaderboard tier="Legend" avatarCustomization={LOOK} flairFrame={frame} />);
    expect(document.querySelector('[data-flair-frame="frame_chalk"]')).not.toBeNull();
    expect(document.querySelector('[data-frame-figure="store"]')).not.toBeNull();
  });

  it("draws no rank shield on a leaderboard row whose player wears no frame", () => {
    const { container } = wrap(<TierFrameAvatar leaderboard tier="Legend" avatarCustomization={LOOK} flairFrame={{ kind: "tier", tier: "Legend" }} />);
    expect(container.querySelector('[data-frame-figure], img[src*="_frame.png"]')).toBeNull();
  });

  it("keeps equipped titles and balls without drawing a frame on game seats", () => {
    wrap(
      <>
        <SeatFlairAvatar customization={LOOK} flair={{ ...FRAMED, ball: "winter" }} width={46} fallback={<div data-testid="fallback" />} />
        <SeatFlairTitle flair={FRAMED} />
      </>,
    );
    expect(document.querySelector("[data-flair-frame]")).toBeNull();
    expect(screen.queryByTestId("fallback")).toBeNull();
    expect(document.querySelector('img[src*="winter.webp"]')).not.toBeNull();
    expect(screen.getByText("Hat-Trick Hero")).toBeInTheDocument();
    cleanup();
    wrap(
      <>
        <SeatFlairAvatar customization={LOOK} flair={PLAIN} width={46} fallback={<div data-testid="fallback" />} />
        <SeatFlairTitle flair={PLAIN} />
      </>,
    );
    expect(screen.queryByTestId("fallback")).toBeNull();
    expect(document.querySelector('img[src*="classic.webp"]')).not.toBeNull();
    expect(document.querySelector("[data-flair-frame]")).toBeNull();
    expect(document.querySelector("[data-title-kind]")).toBeNull();
  });

  it("preserves the caller's avatar when no look is available even with a frame and ball", () => {
    wrap(<SeatFlairAvatar customization={null} flair={{ ...FRAMED, ball: "winter" }} width={46} fallback={<div data-testid="fallback" />} />);
    expect(screen.getByTestId("fallback")).toBeInTheDocument();
  });

  it("uses the seat's ball on the primary, second and both resting sprites", () => {
    const { container } = wrap(
      <FutCard width={140} slots={[]} seat={{
        name: "Rival", avatarCustomization: LOOK, rankPoints: null,
        ballId: "leather", flair: { ...FRAMED, ball: "winter" },
      }} />,
    );
    expect(container.querySelector("[data-fut-frame], [data-flair-frame]")).toBeNull();
    const sprites = container.querySelectorAll('img[src*="/assets/balls/toon/"]');
    expect(sprites).toHaveLength(4);
    for (const sprite of sprites) expect(sprite.getAttribute("src")).toContain("/winter.webp");
  });

  it("room seats carry their flair into the party standings and the results table", () => {
    const seat = (n: number, flair?: Flair | null) => ({
      seat: n, slot: n, userId: `u${n}`, username: `Player ${n}`, avatarUrl: null, avatarCustomization: LOOK, isGuest: false,
      ready: true, connected: true, admitted: true, active: true, ...(flair !== undefined ? { flair } : {}),
    });
    const snapshot = { me: { userId: "u1" }, seats: [seat(0, FRAMED), seat(1, PLAIN), seat(2)] } as unknown as RoomStatePayload;
    const seats = wordSeats(snapshot, [0, 1, 2].map((n) => ({ seat: n, status: "in" as const, score: 10 - n })));
    expect(seats.map((s) => s.flair)).toEqual([FRAMED, PLAIN, undefined]);
    const standings = toPartyStandings({ seats, mySeat: 1, answered: () => true, labels: { away: "away", left: "left" }, hold: null, gains: null });
    expect(standings.find((s) => s.userId === "seat-0")?.flair).toEqual(FRAMED);
    expect("flair" in standings.find((s) => s.userId === "seat-2")!).toBe(false);

    wrap(
      <PartyQuizResultsScreen
        finalResults={{ matchId: "room", winnerId: "seat-0", players: {}, durationMs: 0, resultVersion: 1,
          standings: seats.map((s, i) => ({ userId: `seat-${s.seat}`, rank: i + 1, totalPoints: s.score, correctAnswers: 0, avgTimeMs: null })) }}
        participants={seats.map((s) => ({ userId: `seat-${s.seat}`, seat: s.seat, username: s.name, avatarUrl: null, avatarCustomization: s.avatar, ...(s.flair !== undefined ? { flair: s.flair } : {}) }))}
        selfUserId="seat-1" onPlayAgain={() => {}} onMainMenu={() => {}} hideXp useGivenRanks
      />,
    );
    expect(document.querySelector("[data-flair-frame]")).toBeNull();
    expect(screen.getAllByText("Hat-Trick Hero")).toHaveLength(1);
  });

  it("a 1v1 result keeps both players and their titles without frames", () => {
    const seats = [
      { seat: 0, name: "Player 0", avatar: LOOK, status: "in" as const, score: 3, flair: PLAIN },
      { seat: 1, name: "Player 1", avatar: LOOK, status: "withdrawn" as const, score: 1, flair: FRAMED },
    ];
    wrap(<ResultSeats seats={seats} me={0} rival={1} youLabel="You" />);
    expect(screen.getByText("You")).toBeInTheDocument();
    expect(screen.getByText("Player 1")).toBeInTheDocument();
    expect(document.querySelector("[data-flair-frame]")).toBeNull();
    expect(document.querySelectorAll('img[src*="classic.webp"]')).toHaveLength(2);
    expect(screen.getByText("Hat-Trick Hero")).toBeInTheDocument();
  });
});
