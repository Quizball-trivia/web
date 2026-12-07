import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { retryableModule } from "../app-shell/shellChromeLoader";
import { useShellPopupIntent } from "../app-shell/useShellPopupIntent";

function promise<T>() { let resolve!: (value: T) => void; let reject!: (error: Error) => void; const pending = new Promise<T>((yes, no) => { resolve = yes; reject = no; }); return { pending, resolve, reject }; }
function Fixture({ loader, name = "menu" }: { loader: { load: () => Promise<string> }; name?: string }) {
  const state = useShellPopupIntent(loader);
  return <>
    <button aria-busy={state.pending} onClick={event => state.activate(event.currentTarget)}>{name}</button>
    {state.ready && <div role="menu">{state.ready.module}</div>}
    {state.failed && <div role="alert">failed</div>}
  </>;
}

describe("retryable shell module imports", () => {
  it("deduplicates pending work, caches only success, and retries a failure", async () => {
    const first = promise<string>(); const load = vi.fn().mockImplementationOnce(() => first.pending).mockResolvedValueOnce("ready");
    const loader = retryableModule(load);
    const a = loader.load(); const b = loader.load();
    expect(a).toBe(b); expect(load).toHaveBeenCalledTimes(1);
    first.reject(new Error("offline")); await expect(a).rejects.toThrow("offline"); await expect(b).rejects.toThrow("offline");
    expect(loader.peek()).toBeUndefined(); expect(await loader.load()).toBe("ready"); expect(await loader.load()).toBe("ready"); expect(load).toHaveBeenCalledTimes(2);
  });
});

describe("first-intent shell popup delivery", () => {
  it.each(["Escape"])("a late import cannot reopen after %s", async reason => {
    const load = promise<string>(); render(<><Fixture loader={{ load: () => load.pending }} /><button>other</button></>);
    const trigger = screen.getByRole("button", { name: "menu" }); trigger.focus(); fireEvent.click(trigger);
    if (reason === "Escape") fireEvent.keyDown(document, { key: "Escape" });
    if (reason === "outside pointer") fireEvent.pointerDown(screen.getByRole("button", { name: "other" }));
    if (reason === "outside focus") act(() => screen.getByRole("button", { name: "other" }).focus());
    if (reason === "popstate") fireEvent.popState(window);
    await act(async () => load.resolve("too late")); expect(screen.queryByRole("menu")).toBeNull(); expect(trigger).toHaveAttribute("aria-busy", "false");
    if (reason === "Escape") expect(trigger).toHaveFocus();
  });

  it("repeated activation while pending is idempotent and opens exactly once", async () => {
    const request = promise<string>(); const load = vi.fn(() => request.pending);
    render(<Fixture loader={{ load }} />); const trigger = screen.getByRole("button"); trigger.focus();
    fireEvent.click(trigger); fireEvent.click(trigger); fireEvent.click(trigger);
    expect(load).toHaveBeenCalledTimes(1); expect(trigger).toHaveAttribute("aria-busy", "true");
    await act(async () => request.resolve("opened once")); expect(screen.getAllByRole("menu")).toHaveLength(1);
  });
});
