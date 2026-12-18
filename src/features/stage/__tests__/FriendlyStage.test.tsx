import { render } from "@testing-library/react";
import { useEffect, type ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { FriendlyStage } from "../FriendlyStage";

const cue = vi.hoisted(() => ({ onIntro: vi.fn(), onCorrect: vi.fn(), onWin: vi.fn() }));
vi.mock("@/lib/config", () => ({ SEASON_3_ENABLED: true }));
vi.mock("../stageCue", () => ({ useStageCue: () => cue }));
vi.mock("../myLoadout", () => ({ rivalItems: () => ({}), useMyLoadout: () => ({ ready: true, look: {} }) }));
vi.mock("../MatchStage", () => ({
  MatchStage: ({ children, onReady }: { children: ReactNode; onReady: (ready: boolean) => void }) => {
    useEffect(() => onReady(true), [onReady]);
    return children;
  },
}));

it("celebrates a win once even when the game ends during countdown", () => {
  const players = ["a", "b"].map(id => ({ id, name: id, look: {} }));
  const { rerender } = render(<FriendlyStage players={players}>Countdown</FriendlyStage>);
  expect(cue.onIntro).toHaveBeenCalledOnce();
  rerender(<FriendlyStage players={players} winner="b">Results</FriendlyStage>);
  rerender(<FriendlyStage players={[...players]} winner="b">Results</FriendlyStage>);
  expect(cue.onWin).toHaveBeenCalledWith(1);
  expect(cue.onWin).toHaveBeenCalledOnce();
});
