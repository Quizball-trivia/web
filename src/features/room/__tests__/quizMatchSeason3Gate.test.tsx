import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

/** Season 3 off: the Quiz Match (queue page and room) is main's, from the frozen copy in features/zone-match-legacy. */
const SEASON_3 = process.env.NEXT_PUBLIC_SEASON_3 === "1";

vi.mock("@/lib/config", async (original) => ({ ...(await original<object>()), RANKED_V2_ENABLED: true, ZONE_BOT_ENABLED: true }));
vi.mock("@/features/zone-match/ZoneMatchQueueScreen", () => ({ ZoneMatchQueueScreen: () => <p>season 3 queue</p> }));
vi.mock("@/features/zone-match-legacy/ZoneMatchQueueScreen", () => ({ ZoneMatchQueueScreen: () => <p>legacy queue</p> }));

import Ranked2Page from "@/app/(fullscreen)/ranked2/page";
import { roomClientRulesFor } from "../roomGames";
import { zoneMatchRoomRules } from "@/features/zone-match/ZoneMatchRoom";
import { zoneMatchRoomRules as legacyRules } from "@/features/zone-match-legacy/ZoneMatchRoom";

describe("Quiz Match behind the Season 3 switch", () => {
  it("the /ranked2 queue is main's with Season 3 off, Season 3's with it on", () => {
    render(<Ranked2Page />);
    expect(screen.getByText(SEASON_3 ? "season 3 queue" : "legacy queue")).toBeInTheDocument();
  });

  it("a zone_match room follows the same rules switch", () => {
    expect(roomClientRulesFor("zone_match")).toBe(SEASON_3 ? zoneMatchRoomRules : legacyRules);
  });

  it("Season 3 off: no online-only ranked tables in the room registry", () => {
    for (const game of ["minuto", "buscaminas", "pistas", "ultimo"]) expect(roomClientRulesFor(game) !== null).toBe(SEASON_3);
  });
});
