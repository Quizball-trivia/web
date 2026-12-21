import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => <span /> }));

import { AproximadoBoard } from "../AproximadoRoom";
import type { AproximadoRoomView } from "../aproximado.views";

const view = (phase: AproximadoRoomView["phase"]): AproximadoRoomView => ({
  phase, round: 0, totalRounds: 10, scoring: "closest", mySeat: 0, myGuess: phase === "guess" ? 40 : null, reveal: null, results: [], standings: null,
  question: { id: "q", kind: "goals", prompt: "¿Cuántos?", unit: "goles", precision: 0 },
  seats: [0, 1].map((seat) => ({ seat, name: `P${seat}`, avatar: {}, status: "in" as const, answered: seat === 0, idle: false, score: 0 })),
});

describe("leave confirmation", () => {
  it("opens on the X with focus on 'Keep playing', and gives focus back to the X on Escape and on 'Keep playing'", async () => {
    const onLeave = vi.fn();
    render(<AproximadoBoard view={view("guess")} locale="en" secondsLeft={10} busy={false} onGuess={vi.fn()} onLeave={onLeave} />);
    const x = screen.getByRole("button", { name: "Leave the match" });
    x.focus();
    fireEvent.click(x);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(document.activeElement?.textContent).toBe("Keep Playing");
    await act(async () => { fireEvent.keyDown(document.activeElement!, { key: "Escape" }); });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(x));
    x.focus();
    fireEvent.click(x);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Keep Playing" })); });
    await waitFor(() => expect(document.activeElement).toBe(x));
    expect(onLeave).not.toHaveBeenCalled();
    x.focus();
    fireEvent.click(x);
    fireEvent.click(screen.getByRole("button", { name: "Forfeit Match" }));
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});


it("keeps the active guess in the mobile answer dock", () => {
  const round = view("guess");
  render(<AproximadoBoard layout="stage" view={{ ...round, myGuess: null, seats: round.seats.map(seat => ({ ...seat, answered: false })) }} locale="en" secondsLeft={10} busy={false} onGuess={vi.fn()} />);
  expect(screen.getByRole("textbox").closest(".sticky")?.classList.contains("bottom-[env(safe-area-inset-bottom,0px)]")).toBe(true);
});

it("reserves the standings bar below a party guess on short phones", () => {
  const round = view("guess");
  render(<AproximadoBoard layout="party" view={{ ...round, myGuess: null, seats: round.seats.map(seat => ({ ...seat, answered: false })) }} locale="en" secondsLeft={10} busy={false} onGuess={vi.fn()} />);
  expect(screen.getByRole("textbox").closest("[data-closest-guess]")).toBeTruthy();
  expect(screen.getByRole("textbox").closest(".sticky")?.classList.contains("bottom-[calc(var(--party-dock-height,6.5rem)+env(safe-area-inset-bottom,0px))]")).toBe(true);
});
