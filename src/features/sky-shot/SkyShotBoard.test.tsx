import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { skyShotBoardScores } from "./skyShot.board";
import { heightGapText } from "./skyShot.logic";
import { SkyShotBoard } from "./SkyShotBoard";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/features/flair/useCardFrame", () => ({ useFrameResolver: () => () => null }));
vi.mock("@/features/flair/copy", () => ({ useFlairCopy: () => ({ copy: {}, locale: "en" }) }));
vi.mock("@/components/TierFrameAvatar", () => ({ TierFrameAvatar: () => <span>Avatar</span> }));
vi.mock("@/lib/hooks/useActiveEventMode", () => ({ useActiveEventMode: () => ({ isEventMode: false }) }));
vi.mock("@/hooks/useTierLabel", () => ({ useTierLabel: () => (tier: string) => tier }));

it.each([true, false])("opens the selected player's profile from Sky Shot (fullWidth=%s)", fullWidth => {
  const first = { userId: "id-1", username: "Top Bins", rank: 1, score: 700, country: null, avatarUrl: null, avatarCustomization: undefined, tier: null };
  const second = { ...first, userId: "id-2", username: "Player", rank: 2, score: 500 };
  render(<SkyShotBoard fullWidth={fullWidth} board={{ day: "2026-12-15", players: 2, top: [first, second], me: null }}
    title="Today" empty="Empty" players={String} />);
  fireEvent.click(screen.getAllByText("Avatar")[0]!);
  expect(push).toHaveBeenLastCalledWith("/profile/Top%20Bins");
  fireEvent.keyDown(screen.getByRole("button", { name: /Player/i }), { key: "Enter" });
  expect(push).toHaveBeenLastCalledWith("/profile/id-2");
});

it("writes scores as the height reached", () => {
  const row = { userId: "id-1", username: "Top Bins", rank: 1, score: 700, country: null, avatarUrl: null, avatarCustomization: undefined, tier: null };
  render(<SkyShotBoard board={{ day: "2026-12-15", players: 1, top: [row], me: null }} title="Today" empty="Empty" players={String} {...skyShotBoardScores("en")} />);
  expect(screen.getByText("384,400 km")).toBeTruthy();
  expect(screen.queryByText("700")).toBeNull();
});

it("says nothing about passing a player at the same height", () => {
  expect(heightGapText(220, 220)).toBeNull();
  expect(heightGapText(0, 100)).toBe("100 m");
});
