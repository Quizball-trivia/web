import type { DatoFalsoServerView } from "./datoFalso.server";
import { dfRightCount, type DfArt, type DfSoloState } from "./datoFalso.view";

type ServerArt = NonNullable<DatoFalsoServerView["current"]>["options"][number]["art"];
const art = (a: DfArt): ServerArt => (a.kind === "shirt" ? { kind: "shirt", number: Number(a.number) } : a.kind === "text" ? { kind: "text" } : a.kind === "trophy" ? { kind: "trophy", src: a.src } : { kind: a.kind, src: a.src });

/** The daily's cards as the one-seat view its stage plays (SoloStage). */
export function soloOddView(state: DfSoloState): DatoFalsoServerView {
  const jokers = { cut: state.jokersUsed.includes("cut"), double: state.jokersUsed.includes("double") };
  const reveal = state.reveal;
  const done = state.status === "done";
  return {
    phase: done ? "over" : reveal ? "reveal" : "card", card: state.index, totalCards: state.total,
    current: state.card.options.length === 0 ? null : { id: state.card.id, category: state.card.category, player: { name: state.card.subject.name, portrait: state.card.subject.portrait }, options: state.card.options.map((o) => ({ label: o.label, art: art(o.art) })) },
    seats: [{ seat: 0, status: "in", answered: false, idle: false, score: state.score, jokers }], mySeat: 0, mine: { pick: null, removed: state.removed.map(Number), doubled: state.doubled, jokers },
    reveal: reveal && { card: state.index, fake: Number(reveal.fake), explain: reveal.explain, entries: [{ seat: 0, pick: reveal.pick === null ? null : Number(reveal.pick), cut: false, doubled: state.doubled, right: reveal.pick === reveal.fake, points: reveal.points }] },
    results: [], standings: done ? [{ seat: 0, points: state.score, roundWins: 0, place: dfRightCount(state.marks) * 2 >= state.total ? 1 : 2 }] : null, deadline: state.deadline,
  };
}
