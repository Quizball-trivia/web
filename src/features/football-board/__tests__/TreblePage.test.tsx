import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.hoisted(() => vi.fn());
const principal = vi.hoisted(() => ({ kind: "user" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key, locale: "en" }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ useRealtimePrincipal: () => principal }));

import { boardCopy } from "../board.copy";
import { TreblePage } from "../TreblePage";

const copy = boardCopy("en");

describe("Football Treble's page", () => {
  beforeEach(() => { push.mockClear(); principal.kind = "user"; });

  it("offers online and friends, and no game alone", () => {
    render(<TreblePage />);
    fireEvent.click(screen.getByText(copy.online.play));
    expect(push).toHaveBeenLastCalledWith("/online/football-treble");
    fireEvent.click(screen.getByText(copy.online.friends));
    expect(push).toHaveBeenLastCalledWith("/friend/room/new?room=football_treble");
    expect(screen.queryByText(copy.start)).toBeNull();
    expect(screen.queryByText(copy.online.guestCoins)).toBeNull();
  });

  it("tells a guest how to win coins", () => {
    principal.kind = "guest";
    render(<TreblePage />);
    expect(screen.getByText(copy.online.guestCoins)).toBeInTheDocument();
  });
});
