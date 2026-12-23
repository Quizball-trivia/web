"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DemoDailyChallenge } from "@/features/demos/DemoDailyChallenge";
import { DemoBackButton } from "@/features/demos/DemoBackButton";
import { PlayRoomWithFriendsButton } from "@/features/aproximado/PlayRoomWithFriendsButton";
import { StatSniperPageBoard } from "./StatSniperPageBoard";
import { guestFetch } from "@/lib/guest/guestSession";
import { useAuthStore } from "@/stores/auth.store";
import type { DailyChallengeSession } from "@/lib/domain/dailyChallenge";
import type { Locale } from "@/lib/i18n/locale";
import { attemptOf, guestAttemptTransport, noteAttemptArrival } from "@/features/daily/verified/attemptApi";

const COPY: Record<Locale, { resultCta: string; loadError: string; retry: string }> = {
  en: { resultCta: "Sign up to get on the leaderboard", loadError: "Today's game didn't load.", retry: "Try again" },
  es: { resultCta: "Crea tu cuenta y entra al ranking", loadError: "No pudimos cargar el juego de hoy.", retry: "Reintentar" },
  ka: { resultCta: "შექმენი ანგარიში და მოხვდი რეიტინგში", loadError: "დღევანდელი თამაში ვერ ჩაიტვირთა.", retry: "თავიდან ცდა" },
  tr: { resultCta: "Hesap oluştur, sıralamaya gir", loadError: "Bugünün oyunu yüklenemedi.", retry: "Tekrar dene" },
  ru: { resultCta: "Зарегистрируйся, чтобы попасть в рейтинг", loadError: "Сегодняшняя игра не загрузилась.", retry: "Попробуй ещё раз" },
  pt: { resultCta: "Crie sua conta para entrar no ranking", loadError: "O jogo de hoje não carregou.", retry: "Tente de novo" },
  de: { resultCta: "Registriere dich für die Rangliste", loadError: "Das heutige Spiel konnte nicht geladen werden.", retry: "Nochmal versuchen" },
  id: { resultCta: "Daftar untuk masuk ke papan peringkat", loadError: "Game hari ini gagal dimuat.", retry: "Coba lagi" },
  ar: { resultCta: "أنشئ حسابًا للوصول إلى لوحة الصدارة", loadError: "تعذّر تحميل لعبة اليوم.", retry: "حاول مجددًا" },
  it: { resultCta: "Iscriviti per entrare in classifica", loadError: "La partita di oggi non si è caricata.", retry: "Riprova" },
  fr: { resultCta: "Inscris-toi pour rejoindre le classement", loadError: "Le jeu du jour ne s’est pas chargé.", retry: "Réessayer" },
  el: { resultCta: "Κάνε εγγραφή για την κατάταξη", loadError: "Το σημερινό παιχνίδι δεν φορτώθηκε.", retry: "Δοκίμασε ξανά" },
};

/** One request per locale and load while it is in flight (a remount must not POST the rate-limited guest API twice). */
const inflight = new Map<string, Promise<DailyChallengeSession>>();
function loadSession(locale: Locale, attempt: number): Promise<DailyChallengeSession> {
  // The guest set changes at the UTC day boundary: a request still pending across midnight must not serve the new day.
  const key = `${new Date().toISOString().slice(0, 10)}:${locale}:${attempt}`;
  let promise = inflight.get(key);
  if (!promise) {
    promise = guestFetch<DailyChallengeSession>(`/api/v1/guest/daily-challenges/statSniper/session?locale=${encodeURIComponent(locale)}`, { method: "POST", locale }).then(noteAttemptArrival);
    inflight.set(key, promise);
    const clear = () => { if (inflight.get(key) === promise) inflight.delete(key); };
    promise.then(clear, clear);
  }
  return promise;
}

/**
 * Today's real Stat Sniper (Aproximado) for a guest on the public page: the guest API serves the day's set and
 * records the best score without a leaderboard row. The board itself is for accounts, so a sign-up card takes its place.
 */
export function StatSniperPublicPlay({ locale, modeId, pagePath, playPath, onExit, onEvent, onLeaveToRealGame, onMember }: {
  locale: Locale;
  modeId: string;
  pagePath: string;
  playPath: string;
  onExit: () => void;
  onEvent: (event: "start" | "complete" | "replay", detail?: { score?: number }) => void;
  onLeaveToRealGame: () => void;
  /** A signed-in player (known now or once auth resolves) plays the member daily instead. */
  onMember: () => void;
}) {
  const c = COPY[locale] ?? COPY.en;
  const [session, setSession] = useState<DailyChallengeSession | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const authStatus = useAuthStore((state) => state.status);
  const onMemberRef = useRef(onMember);
  useEffect(() => { onMemberRef.current = onMember; });
  useEffect(() => { if (authStatus === "authenticated") onMemberRef.current(); }, [authStatus]);
  const guest = authStatus === "anonymous" || authStatus === "banned";

  useEffect(() => {
    if (!guest) return;
    let live = true;
    loadSession(locale, attempt)
      .then((value) => {
        if (!live) return;
        if (value?.challengeType === "statSniper" && (attemptOf(value) || value.questions.length > 0)) setSession(value);
        else setFailed(true);
      })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [guest, locale, attempt]);

  const transport = useMemo(() => guestAttemptTransport(locale), [locale]);
  const complete = useCallback(async (score: number) => {
    // Season 3: a verified attempt was recorded by the server with its last answer.
    if (attemptOf(session)) return;
    const save = () => guestFetch("/api/v1/guest/daily-challenges/statSniper/complete", { method: "POST", body: { score }, locale });
    try { return await save(); } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return save();
    }
  }, [locale, session]);
  // "Play again" reloads the set: results left open past midnight must not replay yesterday's numbers as today's.
  const handleEvent = useCallback((event: "start" | "complete" | "replay", detail?: { score?: number }) => {
    onEvent(event, detail);
    if (event === "replay") { setSession(null); setAttempt((n) => n + 1); }
  }, [onEvent]);

  if (!session || !guest) {
    return (
      <>
        <DemoBackButton onClick={onExit} />
        <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center text-white">
          {failed ? (
            <>
              <p role="alert" className="text-base font-semibold">{c.loadError}</p>
              <button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }} className="inline-flex h-11 items-center rounded-full bg-brand-yellow px-6 text-sm font-bold uppercase tracking-wide text-black hover:bg-brand-yellow-deep">
                {c.retry}
              </button>
            </>
          ) : (
            <div className="h-40 w-full max-w-md animate-pulse rounded-2xl bg-white/5" />
          )}
        </div>
      </>
    );
  }

  const leave = { onBeforeLeave: onLeaveToRealGame };
  return (
    <DemoDailyChallenge
      type="statSniper"
      session={session}
      backHref={pagePath}
      onExit={onExit}
      onEvent={handleEvent}
      onRemoteComplete={complete}
      attemptTransport={transport}
      confirmQuit={false}
      boardSlot={<StatSniperPageBoard locale={locale} modeId={modeId} playPath={playPath} onSignUp={onLeaveToRealGame} className="mt-6 lg:mt-0" />}
      resultCta={{ modeId, returnTo: playPath, label: c.resultCta, ...leave }}
      resultExtra={<PlayRoomWithFriendsButton locale={locale} tone="white" onBeforeLeave={onLeaveToRealGame} />}
    />
  );
}
