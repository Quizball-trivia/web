import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PurchaseConfirmModal } from "../PurchaseConfirmModal";

// Locale: echo keys so assertions are stable across translations.
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t: (key: string) => key }),
}));

// motion/react's AnimatePresence/motion.div render fine in jsdom, but strip
// them anyway so tests don't depend on animation timing.
vi.mock("motion/react", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: new Proxy(
    {},
    {
      get: () => (props: Record<string, unknown> & { children?: React.ReactNode }) => {
        const { children, initial, animate, exit, transition, whileHover, whileTap, ...rest } = props;
        void initial; void animate; void exit; void transition; void whileHover; void whileTap;
        return <div {...rest}>{children}</div>;
      },
    },
  ),
}));

function renderModal(overrides: Partial<Parameters<typeof PurchaseConfirmModal>[0]> = {}) {
  const onClose = vi.fn();
  const onConfirm = vi.fn();
  render(
    <PurchaseConfirmModal
      open
      onClose={onClose}
      onConfirm={onConfirm}
      name="PSG"
      price="50,000"
      priceInCoins
      {...overrides}
    />,
  );
  return { onClose, onConfirm };
}

describe("PurchaseConfirmModal", () => {
  it("replaces confirm with a disabled 'Need more' button when unaffordable", () => {
    const { onConfirm } = renderModal({ affordable: false });
    expect(screen.queryByRole("button", { name: "profile.purchase.confirm" })).toBeNull();
    const needMore = screen.getByRole("button", { name: "store.needMoreCoins" });
    expect(needMore).toBeDisabled();
    fireEvent.click(needMore);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("blocks closing while a purchase is pending", () => {
    const { onClose } = renderModal({ isPending: true });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).not.toHaveBeenCalled();
  });
});
