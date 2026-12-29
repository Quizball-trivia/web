import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import { ReportScope } from "@/features/report";
import type { BoardView } from "../board.view";

vi.mock("../BoardScreen", () => ({ BoardScreen: () => <p>final table</p> }));
vi.mock("../board.view", () => ({ fromView: () => ({ state: {}, idx: {} }) }));

const { trebleScreens } = await import("../TrebleRoom");

it("ends a Football Treble with the report flag under its table", () => {
  const view = { seats: [{ left: false }], phase: { k: "over", reason: "rounds" } } as unknown as BoardView;
  const snapshot = { matchId: "m1", lobbyId: null, me: { userId: "u1", seat: 0 }, seats: [], result: null } as unknown as RoomStatePayload;
  render(
    <ReportScope target={{ game: "football-treble", place: "room", context: "m1" }} locale="en" rounds={0}>
      <trebleScreens.Results view={view} snapshot={snapshot} locale="en" onRoom={vi.fn()} onExit={vi.fn()} />
    </ReportScope>,
  );
  expect(screen.getByText("final table")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Report a mistake" })).toHaveAttribute("data-report-flag", "football-treble");
});
