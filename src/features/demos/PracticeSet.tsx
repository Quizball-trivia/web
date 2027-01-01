"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { DemoBackButton } from "./DemoBackButton";

/**
 * A practice round's questions: fetched when the round opens, so that neither the page nor another game downloads them.
 * While they load there is the placeholder of every practice layer; when they do not come, a way to try again and out.
 * A change of `id` (another language) loads the new set under the round that is on screen.
 */
export function PracticeSet<T>({ id, load, onExit, children }: { id: string; load: () => Promise<T>; onExit: () => void; children: (set: T) => ReactNode }) {
  const { t } = useLocale();
  const [set, setSet] = useState<{ value: T } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    load().then((value) => { if (current) setSet({ value }); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
    // `id` says what `load` loads; the function itself is a new one at every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, attempt]);

  if (set) return children(set.value);
  if (!failed) return <div data-practice-loading className="m-6 h-40 animate-pulse rounded-2xl bg-line/30" />;
  return (
    <section className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <DemoBackButton onClick={onExit} />
      <p role="alert" className="text-lg font-semibold">{t("play.toastQuestionsLoadFail")}</p>
      <button type="button" className="rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>
        {t("common.tryAgain")}
      </button>
    </section>
  );
}
