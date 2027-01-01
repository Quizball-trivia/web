import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { buildTimeline, type TacticsGoalDef } from "../../lib/tacticsEngine";
import { GgtLegend } from "../guessTheGoalUi";
import { TacticsBoard2D } from "../TacticsBoard2D";

vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "id" }) }));

it("shows Indonesian replay labels and goal celebration, with actions described as movements", () => {
  const goal: TacticsGoalDef = {
    id: "test", title: "", options: [], answerIndex: -1, funFact: "",
    bonus: { question: "", options: [], answerIndex: -1 },
    players: [{ id: "a", team: "attack", at: [34, 95] }],
    steps: [{ player: "a", kind: "shot", to: [34, 105], duration: 1 }],
  };
  render(<>
    <GgtLegend />
    <TacticsBoard2D goal={goal} timeline={buildTimeline(goal)} t={1} goalFlash />
  </>);
  expect(screen.getByRole("img", { name: "Tayangan ulang di papan taktik" })).toBeTruthy();
  for (const label of ["Giring bola", "Operan", "Tembakan", "GOL!"]) {
    expect(screen.getByText(label)).toBeTruthy();
  }
});
