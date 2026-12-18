import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { DuelStatePayload } from "@/lib/realtime/socket.types";
import { DuelStage } from "../DuelStage";
import { codenamesScreens } from "@/features/codenames/CodenamesRoomScreens";

vi.mock("@/lib/config", async (load) => ({ ...await load<typeof import("@/lib/config")>(), SEASON_3_ENABLED: true }));
vi.mock("@/features/wordgames/RoomStage", async (load) => ({
  ...await load<typeof import("@/features/wordgames/RoomStage")>(),
  RoomStage: ({ snapshot }: { snapshot: { seats: DuelStatePayload["seats"] } }) =>
    <div data-testid="stage">{snapshot.seats[1].items?.ball}</div>,
}));

it.each(["ultimo", "pistas", "minuto", "buscaminas"])("stages %s with the rival's equipped ball", (game) => {
  const snapshot = { game, status: "active", mySeat: 0, view: { scores: [0, 0] },
    seats: [{ seat: 0 }, { seat: 1, items: { ball: "winter" } }] } as unknown as DuelStatePayload;
  render(<DuelStage snapshot={snapshot} locale="en">fallback</DuelStage>);
  expect(screen.getByTestId("stage").textContent).toBe("winter");
});
it("gives Codenames rooms stage cues", () => {
  expect(codenamesScreens.stage?.cues).toBeTypeOf("function");
});
