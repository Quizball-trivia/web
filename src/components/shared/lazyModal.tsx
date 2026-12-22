"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { keepLoading } from "@/lib/recovery/keepLoading";

interface ModalProps { isOpen: boolean; onOpenChange: (open: boolean) => void }

/** Stands in for a dialog still on its way: covers the page like the dialog will, so no second one opens behind it, and closes. */
function Opening({ onClose }: { onClose: () => void }) {
  const { t } = useLocale();
  return createPortal(
    <button type="button" autoFocus aria-label={t("common.close")} onClick={onClose} onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}
      className="fixed inset-0 z-50 flex cursor-default items-center justify-center bg-black/50 text-white outline-none">
      <Loader2 className="size-8 animate-spin" aria-hidden />
    </button>,
    document.body,
  );
}

/**
 * A dialog whose code stays out of the page: loaded when the page is idle, or at once when it is opened first. It mounts
 * with its first opening and then stays, so closing it keeps its state and animation. A failed download is tried again
 * for as long as it is wanted; anything else closes it, so the next tap starts over.
 */
export function lazyModal<P extends ModalProps>(load: () => Promise<ComponentType<P>>): ComponentType<P> {
  let Loaded: ComponentType<P> | null = null;
  let loading: Promise<void> | null = null;
  const start = () => Loaded ? Promise.resolve() : (loading ??= keepLoading(load).then((component) => { Loaded = component; }).finally(() => { loading = null; }));

  return function LazyModal(props: P) {
    const { isOpen, onOpenChange } = props;
    const [opened, setOpened] = useState(isOpen);
    const [ready, setReady] = useState(Loaded !== null);
    if (isOpen && !opened) setOpened(true);
    const close = useRef(onOpenChange);
    useEffect(() => { close.current = onOpenChange; }, [onOpenChange]);

    useEffect(() => {
      if (Loaded) return;
      const ahead = () => void start().catch(() => undefined);
      if (typeof window.requestIdleCallback === "function") {
        const id = window.requestIdleCallback(ahead);
        return () => window.cancelIdleCallback(id);
      }
      const timer = window.setTimeout(ahead, 2_000);
      return () => window.clearTimeout(timer);
    }, []);

    useEffect(() => {
      if (!isOpen || ready) return;
      let alive = true;
      start().then(() => { if (alive) setReady(true); }, () => { if (alive) close.current(false); });
      return () => { alive = false; };
    }, [isOpen, ready]);

    if (Loaded && opened) return <Loaded {...props} />;
    return isOpen && !ready && typeof document !== "undefined" ? <Opening onClose={() => onOpenChange(false)} /> : null;
  };
}
