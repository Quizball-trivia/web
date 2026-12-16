import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ModeConfirmModal } from "../ModeConfirmModal";
import { RankedTicketOffer } from "@/features/store/tickets/RankedTicketOffer";
import { translate } from "@/lib/i18n/messages";
import { MAX_TICKETS, nextTicketMs } from "@/lib/tickets";

vi.mock("@/hooks/useMobile", () => ({ useIsMobile: () => false }));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({
    locale: "en",
    t: translate.bind(null, "en"),
  }),
}));
vi.mock("@/lib/hooks/useActiveEventMode", () => ({ useActiveEventMode: () => ({ isEventMode: false }) }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({ data: undefined }) }));

function renderRanked(ticketsRemaining?: number, demo = false) {
  const onConfirm = vi.fn();
  const close = vi.fn();
  render(demo ? <RankedTicketOffer demo onClose={close} /> :
    <ModeConfirmModal mode="ranked" isOpen onOpenChange={close} onConfirm={onConfirm} ticketsRemaining={ticketsRemaining} />);
  return { onConfirm, close };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const click = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

describe("ranked ticket offer", () => {
  it.each([undefined, 1, 3])("leaves the live balance check in place with %s tickets", (count) => {
    const { onConfirm } = renderRanked(count);
    click(/Play for/i);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("never offers a coin purchase and allows a free friendly instead", () => {
    const { close, onConfirm } = renderRanked(0);
    expect(screen.getByText(/Next free ticket in/i)).toBeVisible();
    expect(screen.getByText(/every 4 hours · Max 3/)).toBeVisible();
    expect(screen.queryByText(/Buy tickets|coins/i)).toBeNull();
    expect(screen.getByRole("link", {name:/Play friends/})).toHaveAttribute("href", "/play/friend");
    click(/Close/);
    expect(close).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("uses the same four-hour UTC boundaries as the refill job", () => {
    expect(MAX_TICKETS).toBe(3);
    expect(nextTicketMs(Date.parse("2026-12-16T13:18:00Z"))).toBe(162 * 60000);
    expect(nextTicketMs(Date.parse("2026-12-16T23:59:59Z"))).toBe(1000);
    expect(nextTicketMs(Date.parse("2026-12-17T00:00:00Z"))).toBe(14400000);
  });

  it("shows the cap without promising another ticket at full balance", () => {
    render(<RankedTicketOffer tickets={3} onClose={vi.fn()} />);
    expect(screen.getByText(/Tickets · 3\/3/)).toBeVisible();
    expect(screen.queryByText(/Next free ticket/i)).toBeNull();
  });

  it("previews Premium and goes back without a charge", () => {
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { close } = renderRanked(0, true);
    expect(screen.getByText(/from \$3.33 a month/)).toBeVisible();
    click(/Get Premium/);
    expect(screen.getByText(/Get Premium for \$39.99/)).toBeVisible();
    click(/Back/);
    expect(screen.getByText(/out of tickets/)).toBeVisible();
    click(/Get Premium/);
    click(/Monthly/);
    click(/Get Premium for \$4.99/);
    expect(screen.getByText("Test mode")).toBeVisible();
    expect(screen.getByText(/Monthly plan/)).toBeVisible();
    click(/Continue/);
    expect(close).toHaveBeenCalledOnce();
  });
});
