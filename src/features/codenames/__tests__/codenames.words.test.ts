import { describe, expect, it } from "vitest";
import { dealWords, type DeckWord } from "../codenames.sim";
import { cardsLeft, clueOnBoard } from "../codenames.view";

const deck: DeckWord[] = Array.from({ length: 40 }, (_, i) => ({ w: `WORD${String.fromCharCode(65 + (i % 26))}${i}`, clues: ["Alpha", "Beta"] }));

describe("word boards", () => {
  it("counts 9 for the starting team and 8 for the other", () => {
    const cards = dealWords(1, deck).cards.map((c) => ({ id: c.id, key: null, revealed: null, picks: [] }));
    expect([cardsLeft({ cards, starting: 0, board: "words" }, 0), cardsLeft({ cards, starting: 0, board: "words" }, 1)]).toEqual([9, 8]);
    expect([cardsLeft({ cards, starting: 0 }, 0), cardsLeft({ cards, starting: 0 }, 1)]).toEqual([8, 7]);
  });

  it("refuses a clue that is a board word, part of one, or contains one", () => {
    const board = ["STONES", "BAR", "CROSS", "PIQUÉ"];
    expect(clueOnBoard("B A R", board)).toBe("BAR");
    expect(clueOnBoard("Cross-bar", board)).not.toBeNull();
    expect(clueOnBoard("stones", board)).toBe("STONES");
    expect(clueOnBoard("Stone", board)).toBe("STONES");
    expect(clueOnBoard("Crossbar", board)).toBe("BAR");
    expect(clueOnBoard("Pique", board)).toBe("PIQUÉ");
    expect(clueOnBoard("Red Cross", board)).toBe("CROSS");
    expect(clueOnBoard("Arsenal", board)).toBeNull();
    expect(clueOnBoard("Ba", board)).toBeNull();
  });
});
