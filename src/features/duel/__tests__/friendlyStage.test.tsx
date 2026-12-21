import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { DuelStatePayload } from "@/lib/realtime/socket.types";
import { DuelStage } from "../DuelStage";
import { codenamesScreens } from "@/features/codenames/CodenamesRoomScreens";
import { conexionesScreens } from "@/features/conexiones/ConexionesRoom";
import { draftScreens } from "@/features/draft/DraftRoom";
import { footballRaceScreens } from "@/features/football-race/FootballRaceRoom";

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
it.each([["Codenames", codenamesScreens], ["Draft", draftScreens], ["Horserace", footballRaceScreens], ["Connections", conexionesScreens]])("%s stays 2D: no stadium behind it (owner, 2026-12-22)", (_, screens) => {
  expect((screens as { stage?: unknown }).stage).toBeUndefined();
});
