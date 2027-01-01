"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { DemoBackButton } from "./DemoBackButton";

/**
 * A practice round's questions: fetched when the round opens, so that neither the page nor another game downloads them.
 * While they load there is the placeholder of every practice layer, after some seconds with a way out; when they do not
 * come, a way to try again. A change of `id` is the same round in another language: the one on screen goes on until the new
 * set is there.
 */
const SLOW_MS = 4_000;
const GIVE_UP_MS = 30_000;
export function PracticeSet<T>({ id, load, onExit, children }: { id: string; load: () => Promise<T>; onExit: () => void; children: (set: T) => ReactNode }) {
  const { t } = useLocale();
  const [set, setSet] = useState<{ id: string; value: T } | null>(null);
  /** Of which `id` the load failed, or takes long. */
  const [failed, setFailed] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    const waits = [window.setTimeout(() => setSlow(true), SLOW_MS), window.setTimeout(() => { if (current) setFailed(id); }, GIVE_UP_MS)];
    const end = () => { current = false; waits.forEach((wait) => window.clearTimeout(wait)); };
    load().then((value) => { if (current) { setSet({ id, value }); setFailed(null); end(); } }, () => { if (current) { setFailed(id); end(); } });
    return end;
    // `id` says what `load` loads; the function itself is a new one at every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, attempt]);

  const missing = failed === id && set?.id !== id;
  const again = () => { setFailed(null); setSlow(false); setAttempt((n) => n + 1); };
  // The round on screen goes on; only its other language is missing. (Always the same place in the tree, or it would begin anew.)
  if (set) return (
    <>
      <Fragment key="round">{children(set.value)}</Fragment>
      {missing && (
        <div key="missing" role="alert" className="fixed inset-x-4 bottom-4 z-[130] mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-surface p-3 text-sm font-semibold">
          {t("play.toastQuestionsLoadFail")}
          <button type="button" className="shrink-0 rounded-lg bg-primary px-3 py-2 font-bold text-primary-foreground" onClick={again}>{t("common.tryAgain")}</button>
        </div>
      )}
    </>
  );
  if (!missing) return <>{slow && <DemoBackButton onClick={onExit} />}<div data-practice-loading className="m-6 h-40 animate-pulse rounded-2xl bg-line/30" /></>;
  return (
    <section data-practice-loading className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <DemoBackButton onClick={onExit} />
      <p role="alert" className="text-lg font-semibold">{t("play.toastQuestionsLoadFail")}</p>
      <button type="button" className="rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground" onClick={again}>
        {t("common.tryAgain")}
      </button>
    </section>
  );
}
