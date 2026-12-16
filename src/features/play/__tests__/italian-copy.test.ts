import { describe, expect, it } from "vitest";
import { conexionesCopy } from "../../conexiones/conexiones.copy";
import { d501Copy } from "../../darts501/d501.copy";
import { datoFalsoCopy } from "../../dato-falso/datoFalso.copy";
import { ALL_DEMO_MODES } from "../../demos/demoModes";
import { draftCopy } from "../../draft/draft.copy";
import { pistasCopy, textFor } from "../../pistas/pistas.copy";
import { skyShotCopy } from "../../sky-shot/skyShot.copy";
import { nameChainCopy, sharedPlayerCopy, wordSharedCopy } from "../../wordgames/copy";
import { matchesSearch, modeSearchTexts } from "../playCards";

describe("Italian game copy", () => {
  it("finds a game using its Italian title and description", () => {
    const mode = ALL_DEMO_MODES.find((card) => card.title.it === "Indovina il gol")!;
    const texts = modeSearchTexts(mode);
    expect(matchesSearch(texts, "INDOVINA IL GOL")).toBe(true);
    expect(texts).toContain(mode.description.it);
  });

  it("uses Italian clues and falls back when a translation is absent", () => {
    const clue = { it: "Difensore", en: "Defender", es: "Defensa" };
    expect(textFor(clue, "it")).toBe("Difensore");
    expect(textFor({ ...clue, it: "" }, "it")).toBe("Defender");
    expect(textFor({ es: "Defensa", en: "" }, "it")).toBe("Defensa");
  });

  it("assembles the correct titles from separately styled words", () => {
    expect(draftCopy("it").brand.join(" ")).toBe("Draft di calcio");
    expect(conexionesCopy("it").brand.join(" ")).toBe("Connessioni di calcio");
    expect(datoFalsoCopy("it").brand.join(" ")).toBe("Trova l’intruso");
    expect(sharedPlayerCopy("it").brand.join(" ")).toBe("DOPPIO EX");
    expect(nameChainCopy("it").brand.join(" ")).toBe("CATENA DI CALCIATORI");
    const clues = pistasCopy("it");
    expect([clues.brandA, clues.brandB].join(" ")).toBe("Indovina il calciatore");
  });

  it("renders both branches of scoring templates in Italian", () => {
    expect(d501Copy("it").dartsLeft(1)).toBe("1 freccetta rimasta");
    expect(d501Copy("it").dartsLeft(2)).toBe("2 freccette rimaste");
    expect(conexionesCopy("it").pointsLine(5, true, 1)).toContain("1 errore non usato");
    expect(conexionesCopy("it").pointsLine(2, false, 0)).toContain("2 punti");
    expect(skyShotCopy("it").streak(1)).toBe("Serie di 1 giorno");
    expect(skyShotCopy("it").streak(2)).toBe("Serie di 2 giorni");
  });

  it("uses Italian ordinals and the draft title in shared results", () => {
    expect(wordSharedCopy("it").youPlace(2)).toContain("2º posto");
    const draft = draftCopy("it");
    expect(draft.forecast(1, 90, 75)).toContain("1º, circa 90 punti");
    expect(draft.shareText(4, "V", "XI", "4-4-2", "A", "link")).toContain("Draft di calcio #4");
  });
});
