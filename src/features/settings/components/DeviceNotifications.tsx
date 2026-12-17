"use client";
import { useEffect, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";

type Permission = { label: string; description: string; disabled: boolean };

function notify(prompt = false) {
  const bridge = (window as Window & { quizball?: { send: (message: unknown) => void } }).quizball;
  bridge?.send({ type: "notifications", prompt });
}

export function DeviceNotifications() {
  const { locale } = useLocale();
  const [state, setState] = useState<Permission>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const refresh = () => notify();
    const update = (event: Event) => {
      setState((event as CustomEvent<Permission>).detail);
      setBusy(false);
    };
    window.addEventListener("quizball-notifications", update);
    window.addEventListener("focus", refresh);
    refresh();
    return () => {
      window.removeEventListener("quizball-notifications", update);
      window.removeEventListener("focus", refresh);
    };
  }, [locale]);
  if (!state) return null;
  return (
    <button type="button" className="block min-h-12 w-full border-b border-border/40 p-3 text-start"
      disabled={busy || state.disabled} onClick={() => { setBusy(true); notify(true); }}>
      <span className="block text-sm font-semibold">{state.label}</span>
      <span className="block text-xs leading-relaxed text-muted-foreground">{state.description}</span>
    </button>
  );
}
