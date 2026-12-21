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

describe("Indonesian game copy", () => {
  it("finds a game using its Indonesian title and description", () => {
    const mode = ALL_DEMO_MODES.find((card) => card.title.id === "Tebak Gol")!;
    const texts = modeSearchTexts(mode);
    expect(matchesSearch(texts, "TEBAK GOL")).toBe(true);
    expect(texts).toContain(mode.description.id);
  });

  it("uses Indonesian clues and falls back when a translation is absent", () => {
    const clue = { id: "Bek", en: "Defender", es: "Defensa" };
    expect(textFor(clue, "id")).toBe("Bek");
    expect(textFor({ ...clue, id: "" }, "id")).toBe("Defender");
    expect(textFor({ es: "Defensa", en: "" }, "id")).toBe("Defensa");
  });

  it("assembles the correct titles from separately styled words", () => {
    expect(draftCopy("id").brand.join(" ")).toBe("Draft Sepak Bola");
    expect(conexionesCopy("id").brand.join(" ")).toBe("Koneksi Sepak Bola");
    expect(datoFalsoCopy("id").brand.join(" ")).toBe("Cari yang Berbeda");
    expect(sharedPlayerCopy("id").brand.join(" ")).toBe("PEMAIN DUA KLUB");
    expect(nameChainCopy("id").brand.join(" ")).toBe("SAMBUNG NAMA PEMAIN");
    const clues = pistasCopy("id");
    expect([clues.brandA, clues.brandB].join(" ")).toBe("Tebak Pemain");
  });

  it("renders both branches of scoring templates in Indonesian", () => {
    expect(d501Copy("id").dartsLeft(1)).toBe("Sisa 1 dart");
    expect(d501Copy("id").dartsLeft(2)).toBe("Sisa 2 dart");
    expect(conexionesCopy("id").pointsLine(5, true, 1)).toContain("1 kesempatan salah");
    expect(conexionesCopy("id").pointsLine(2, false, 0)).toContain("2 poin");
    expect(skyShotCopy("id").streak(1)).toBe("Rekor main 1 hari berturut-turut");
    expect(skyShotCopy("id").streak(2)).toBe("Rekor main 2 hari berturut-turut");
  });

  it("uses Indonesian ordinals and the draft title in shared results", () => {
    expect(wordSharedCopy("id").youPlace(2)).toContain("peringkat ke-2");
    const draft = draftCopy("id");
    expect(draft.forecast(1, 90, 75)).toContain("peringkat ke-1, sekitar 90 poin");
    expect(draft.shareText(4, "V", "XI", "4-4-2", "A", "link")).toContain("Draft Sepak Bola #4");
  });
});
