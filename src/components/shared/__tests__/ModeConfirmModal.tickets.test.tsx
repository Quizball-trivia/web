import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ModeConfirmModal } from "../ModeConfirmModal";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/hooks/useMobile", () => ({ useIsMobile: () => false }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key }) }));
vi.mock("@/lib/hooks/useActiveEventMode", () => ({ useActiveEventMode: () => ({ isEventMode: false }) }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({ data: undefined }) }));

function renderRanked(ticketsRemaining: number | undefined) {
  const onConfirm = vi.fn();
  render(<ModeConfirmModal mode="ranked" isOpen onOpenChange={() => {}} onConfirm={onConfirm} ticketsRemaining={ticketsRemaining} />);
  return onConfirm;
}

describe("ModeConfirmModal ranked tickets", () => {
  beforeEach(() => push.mockReset());

  it("starts ranked while the wallet is still loading instead of sending the player to the store", () => {
    const onConfirm = renderRanked(undefined);
    expect(screen.queryByText("modeConfirm.notEnoughTickets")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /modeConfirm\.playFor/ }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
  });

  it("sends a player with no tickets to the store", () => {
    const onConfirm = renderRanked(0);
    fireEvent.click(screen.getByRole("button", { name: /modeConfirm|store/i }));
    expect(push).toHaveBeenCalledWith("/store");
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
