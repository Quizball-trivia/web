import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ModeSelectionScreenProps } from "../ModeSelectionScreen";

const flag = vi.hoisted(() => ({ on: false }));
vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  get SEASON_3_ENABLED() { return flag.on; },
}));
vi.mock("../ModeSelectionScreen", () => ({
  ModeSelectionScreen: (props: ModeSelectionScreenProps) => <div data-testid="mode-selection">{props.ticketsRemaining}</div>,
}));
vi.mock("../season3/Season3Play", () => ({
  Season3Play: (props: ModeSelectionScreenProps) => <div data-testid="season3">{props.ticketsRemaining}</div>,
}));

import { PlayModeScreen } from "../PlayModeScreen";

const props: ModeSelectionScreenProps = { onSelectMode: () => {}, rankedProfile: null, ticketsRemaining: 7 };

describe("PlayModeScreen", () => {
  afterEach(() => { flag.on = false; });

  it("renders today's mode screen while the Season 3 flag is off", () => {
    render(<PlayModeScreen {...props} />);
    expect(screen.getByTestId("mode-selection")).toHaveTextContent("7");
    expect(screen.queryByTestId("season3")).toBeNull();
  });

  it("renders the Season 3 page, with the same props, when the flag is on", () => {
    flag.on = true;
    render(<PlayModeScreen {...props} />);
    expect(screen.getByTestId("season3")).toHaveTextContent("7");
    expect(screen.queryByTestId("mode-selection")).toBeNull();
  });
});
