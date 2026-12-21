import type { BoardCopy } from "./board.copy";
import { SQUARE_ART } from "./board.art";
import { BOARD, JAIL, l10n, type BoardConfig, type BoardEvent, type BoardState, type PackIndex } from "./board.rules";
import type { Tone } from "./board.style";

/** Events read in the third person ("X signs…"), so they name every seat, the viewer included. Isolated: a Latin name must not reorder an Arabic line. */
const seatName = (s: BoardState, seat: number) => `\u2068${s.seats[seat].name}\u2069`;

function squareLabel(square: number, idx: PackIndex, copy: BoardCopy, locale: string): string {
  const sq = BOARD[square];
  if (sq.kind === "league") return l10n(idx.leagues.get(sq.league!)!.name, locale);
  return copy.squares[sq.kind];
}

export function describeEvent(e: BoardEvent, s: BoardState, idx: PackIndex, mySeat: number, copy: BoardCopy, locale: string): { text: string; tone: Tone } {
  const name = seatName(s, e.seat);
  switch (e.k) {
    case "roll": return { text: copy.event.roll(name, e.dice, squareLabel(e.to, idx, copy, locale) + (e.to === JAIL ? ` (${copy.event.visiting})` : "")), tone: "info" };
    case "lap": return e.gained > 0
      ? { text: `${copy.event.trophy(name, copy.trophies.slice(e.trophies - e.gained, e.trophies).join(" + "))} · +${copy.money(e.bonus)}`, tone: "gold" }
      : { text: copy.event.lap(name, e.bonus), tone: "good" };
    case "buy": {
      const p = idx.players.get(e.playerId)!;
      if (e.from !== undefined) return { text: copy.event.clause(name, p.name, seatName(s, e.from), e.price), tone: "gold" };
      return { text: copy.event.buy(name, p.name, e.price, p.points), tone: "good" };
    }
    case "pass": return { text: copy.event.pass[e.why](name), tone: "info" };
    case "challenge":
      if (e.rival) {
        const winner = e.money > 0 && e.rival.money < 0 ? e.seat : e.rival.money > 0 && e.money < 0 ? e.rival.seat : null;
        const swing = winner === null ? "" : ` · ${seatName(s, winner)} +${copy.money(Math.max(e.money, e.rival.money))}`;
        const mine = e.seat === mySeat ? e.right : e.rival.seat === mySeat ? e.rival.right : null;
        return { text: copy.event.duel(name, e.right, seatName(s, e.rival.seat), e.rival.right) + swing, tone: mine === null ? "info" : mine ? "good" : "bad" };
      }
      if (e.comeback) return { text: copy.event.correct(name, e.right), tone: e.seat !== mySeat ? "info" : e.right ? "good" : "bad" };
    {
      // A broke roller who misses loses nothing, but the others' rewards still belong in the line.
      const main = e.right ? copy.event.right(name, e.money, e.points ?? 0) : e.money ? copy.event.wrong(name, e.money) : copy.event.correct(name, false);
      const also = (e.others ?? []).filter((o) => o.right);
      const text = also.length ? `${main} · ${copy.event.othersRight(also.map((o) => seatName(s, o.seat)), also[0].money)}` : main;
      // Coloured by the viewer's own result. Someone else's "got it right" in red would read as a mistake, so their card
      // is green when the viewer was right too and neutral otherwise.
      const mine = e.seat === mySeat ? e.right : e.others?.some((o) => o.seat === mySeat && o.right) ? true : null;
      return { text, tone: mine === null ? "info" : mine ? "good" : "bad" };
    }
    case "luck": return { text: e.outcome === "again" ? copy.event.luckAgain(name) : e.outcome === "card" ? copy.event.luckCard(name) : copy.event.luckForward(name, e.steps), tone: "good" };
    case "pick": return { text: copy.event.pick[e.why](name, seatName(s, e.target)), tone: e.why === "redCard" ? "bad" : "info" };
    case "rent": return { text: copy.event.rent(name, seatName(s, e.to), l10n(idx.leagues.get(e.league)!.name, locale), e.money), tone: e.seat === mySeat ? "bad" : e.to === mySeat ? "good" : "info" };
    case "set": return { text: copy.event.set(name, l10n(idx.leagues.get(e.league)!.name, locale), e.complete), tone: e.complete ? "gold" : "bad" };
    case "finale": return { text: copy.event.finale, tone: "gold" };
    case "lastRound": return { text: copy.event.lastRound(name, (e.rest ?? []).map((i) => seatName(s, i))), tone: "gold" };
    case "badLuck": return { text: copy.event.badLuck(name, e.steps), tone: "bad" };
    case "jail": return { text: copy.event.jail[e.how](name), tone: e.how === "sent" || e.how === "stays" ? "bad" : "info" };
    case "scout": return { text: e.trial ? copy.event.trial(name, e.right) : copy.event.scout(name, e.right), tone: e.seat !== mySeat ? "info" : e.right ? "good" : "bad" };
    case "left": return { text: copy.event.left(name), tone: "bad" };
  }
}

/** A square's name and what it does under these rules (the extras' lines only when they are on). */
export function squareInfo(square: number, idx: PackIndex, copy: BoardCopy, locale: string, config?: Pick<BoardConfig, "doubleOrNothing" | "rivalCards">): { label: string; help: string; art?: string; short?: string } {
  const sq = BOARD[square];
  const league = sq.league ? idx.leagues.get(sq.league) : null;
  if (sq.kind === "league") return { label: l10n(league!.name, locale), help: copy.squareHelp.league, short: league!.short };
  return { label: copy.squares[sq.kind], help: squareHelp(sq.kind, copy, config), art: SQUARE_ART[sq.kind] };
}

export function squareHelp(kind: keyof BoardCopy["squareHelp"], copy: BoardCopy, config?: Pick<BoardConfig, "doubleOrNothing" | "rivalCards">): string {
  const base = copy.squareHelp[kind];
  if (kind === "challenge" && config?.doubleOrNothing) return `${base} ${copy.squareHelpExtras.challenge}`;
  if (kind === "luck" && config?.rivalCards) return `${base} ${copy.squareHelpExtras.luck}`;
  return base;
}
