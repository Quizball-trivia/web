import { act, fireEvent, render, screen } from "@testing-library/react";
import { useLayoutEffect, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lazyModal } from "@/components/shared/lazyModal";

interface Props { isOpen: boolean; onOpenChange: (open: boolean) => void; name: string }
const Dialog = ({ isOpen, name }: Props) => <p>{isOpen ? `${name} open` : `${name} closed`}</p>;
const noop = () => {};
const chunkError = () => Object.assign(new Error("Loading chunk 12 failed."), { name: "ChunkLoadError" });

function Page({ Modal }: { Modal: ReturnType<typeof lazyModal<Props>> }) {
  const [open, setOpen] = useState(false);
  return <><button onClick={() => setOpen(true)}>Card</button><Modal isOpen={open} onOpenChange={setOpen} name="Rules" /></>;
}

describe("lazyModal", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("requestIdleCallback", undefined); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("loads when opened, stays mounted after closing", async () => {
    const load = vi.fn(async () => Dialog);
    const Modal = lazyModal<Props>(load);
    const { container, rerender } = render(<Modal isOpen={false} onOpenChange={noop} name="Rules" />);
    expect(load).not.toHaveBeenCalled();
    rerender(<Modal isOpen onOpenChange={noop} name="Rules" />);
    await act(async () => {});
    expect(screen.getByText("Rules open")).toBeInTheDocument();
    rerender(<Modal isOpen={false} onOpenChange={noop} name="Rules" />);
    expect(container).toHaveTextContent("Rules closed");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("is loaded ahead once the page is idle, but not mounted until opened", async () => {
    const load = vi.fn(async () => Dialog);
    const Modal = lazyModal<Props>(load);
    const { container, rerender } = render(<Modal isOpen={false} onOpenChange={noop} name="Rules" />);
    await act(async () => { vi.advanceTimersByTime(2_000); });
    expect(load).toHaveBeenCalledTimes(1);
    expect(container).toBeEmptyDOMElement();
    rerender(<Modal isOpen onOpenChange={noop} name="Rules" />);
    expect(screen.getByText("Rules open")).toBeInTheDocument();
  });

  it("a failed download is tried again while the dialog is wanted, and opens it when it arrives", async () => {
    const load = vi.fn(async () => Dialog).mockRejectedValueOnce(chunkError());
    render(<Page Modal={lazyModal<Props>(load)} />);
    fireEvent.click(screen.getByText("Card"));
    await act(async () => {});
    expect(screen.queryByText("Rules open")).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(1_000); });
    expect(screen.getByText("Rules open")).toBeInTheDocument();
  });

  it("while it is on its way the page is covered, and the player can close it and tap again", async () => {
    let arrive!: (component: typeof Dialog) => void;
    const Modal = lazyModal<Props>(() => new Promise((resolve) => { arrive = resolve; }));
    render(<Page Modal={Modal} />);
    fireEvent.click(screen.getByText("Card"));
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(screen.queryByRole("button", { name: /close/i })).toBeNull();
    await act(async () => { arrive(Dialog); });
    expect(screen.queryByText("Rules open")).toBeNull();
    fireEvent.click(screen.getByText("Card"));
    expect(screen.getByText("Rules open")).toBeInTheDocument();
  });

  it("code that arrives between the tap and its effect still replaces the cover", async () => {
    let arrive!: (component: typeof Dialog) => void;
    const Modal = lazyModal<Props>(() => new Promise((resolve) => { arrive = resolve; }));
    const Arrives = ({ when }: { when: boolean }) => { useLayoutEffect(() => { if (when) arrive(Dialog); }, [when]); return null; };
    const view = (open: boolean) => <><Modal isOpen={open} onOpenChange={noop} name="Rules" /><Arrives when={open} /></>;
    const { rerender } = render(view(false));
    await act(async () => { vi.advanceTimersByTime(2_000); });
    rerender(view(true));
    await act(async () => {});
    expect(screen.getByText("Rules open")).toBeInTheDocument();
  });

  it("code that cannot run closes the dialog, so the next tap starts over", async () => {
    const load = vi.fn(async () => Dialog).mockRejectedValueOnce(new TypeError("x is not a function"));
    render(<Page Modal={lazyModal<Props>(load)} />);
    fireEvent.click(screen.getByText("Card"));
    await act(async () => {});
    expect(screen.queryByRole("button", { name: /close/i })).toBeNull();
    fireEvent.click(screen.getByText("Card"));
    await act(async () => {});
    expect(screen.getByText("Rules open")).toBeInTheDocument();
  });
});
