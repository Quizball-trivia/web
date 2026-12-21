import { describe, expect, it } from "vitest";
import { conexionesCopy } from "../../conexiones/conexiones.copy";
import { d501Copy } from "../../darts501/d501.copy";
import { ALL_DEMO_MODES } from "../../demos/demoModes";
import { buildDemoDailySession } from "../../demos/data/demoDailySessions";
import { draftCopy } from "../../draft/draft.copy";
import { textFor } from "../../pistas/pistas.copy";
import { nameChainCopy, sharedPlayerCopy } from "../../wordgames/copy";
import { matchesSearch, modeSearchTexts } from "../playCards";

describe("Arabic gameplay", () => {
  it("finds games by vocalized Arabic names, even from another interface language", () => {
    const mode = ALL_DEMO_MODES.find((card) => card.title.en === "Guess the Goal")!;
    const texts = modeSearchTexts(mode);
    expect(matchesSearch(texts, "خَمِّن الهـدف")).toBe(true);
    expect(texts).toContain(mode.description.ar);
  });

  it("selects an Arabic clue and keeps a fallback for an absent clue", () => {
    const clue = { ar: "مدافع", en: "Defender", es: "Defensa" };
    expect(textFor(clue, "ar")).toBe("مدافع");
    expect(textFor({ ...clue, ar: "" }, "ar")).toBe("Defender");
  });

  it("keeps shared-player and name-chain headings distinct", () => {
    expect(sharedPlayerCopy("ar").brand.join(" ")).toBe("لعب للناديين");
    expect(nameChainCopy("ar").brand.join(" ")).toBe("سلسلة أسماء اللاعبين");
  });

  it("does not interpolate English plurals or ordinal suffixes", () => {
    for (const n of [0, 1, 2, 3, 11]) {
      for (const text of [d501Copy("ar").dartsLeft(n), conexionesCopy("ar").pointsLine(n, true, n),
        conexionesCopy("ar").pointsLine(n, false, 0), draftCopy("ar").forecast(n, 90, 75)]) {
        expect(text).toContain(String(n));
        expect(text).not.toMatch(/[A-Za-z]/);
      }
    }
  });

  it("accepts both Arabic and original player names in practice", () => {
    const session = buildDemoDailySession("missingXi", "ar");
    if (session.challengeType !== "missingXi") throw new Error("Expected a Missing XI squad");
    expect(session.squads[0].team).toBe("برشلونة");
    expect(session.squads[0].slots[0].acceptedAnswers).toEqual(expect.arrayContaining(["فيكتور فالديز", "فالديز", "Víctor Valdés"]));
  });
});
