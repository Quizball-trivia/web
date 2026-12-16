"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, RotateCcw, Volume2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLocale } from "@/contexts/LocaleContext";
import { isMuted, subscribeMuted } from "@/lib/sounds/gameSounds";
import type { Plan } from "./premiumBilling";
import styles from "./PremiumUnlock.module.css";

// The audio element exposes a blocked autoplay attempt, so a tap can start both tracks together.
function playStadiumRoar(audio: HTMLAudioElement, blocked: (value: boolean) => void) {
  if (document.hidden || isMuted()) return;
  audio.currentTime = 0;
  void audio.play()?.catch((error) => {
    if (error.name === "NotAllowedError") blocked(true);
  });
}

const sparks = Array.from({ length: 28 }, (_, i) => {
  const angle = (i * Math.PI) / 14;
  const radius = 38 + ((i * 17) % 26);
  return {
    "--x": Math.cos(angle) * radius + "cqw",
    "--y": Math.sin(angle) * radius * 0.7 - 8 + "cqw",
    "--turn": (i % 2 ? -1 : 1) * (270 + i * 13) + "deg",
    "--delay": 475 + (i % 5) * 20 + "ms",
  } as CSSProperties;
});

export function PremiumUnlock({ plan, onClose, test = true }: { plan: Plan; test?: boolean; onClose: () => void }) {
  const { t } = useLocale();
  const [run, setRun] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const sound = audio.current;
    if (!sound) return;
    // Keep audio outside the dialog portal. Its contents may mount after this effect.
    const frame = requestAnimationFrame(() => playStadiumRoar(sound, setBlocked));
    function stopIfSilent() {
      if (isMuted() || document.hidden) {
        sound?.pause();
        setBlocked(false);
      }
    }
    const unsubscribe = subscribeMuted(stopIfSilent);
    document.addEventListener("visibilitychange", stopIfSilent);
    return () => {
      cancelAnimationFrame(frame);
      sound.pause();
      unsubscribe();
      document.removeEventListener("visibilitychange", stopIfSilent);
    };
  }, []);

  function replay() {
    setBlocked(false);
    if (audio.current) playStadiumRoar(audio.current, setBlocked);
    setRun((previous) => previous + 1);
  }

  return (
    <>
      <audio ref={audio} src="/sounds/premium-stadium-roar.mp3" preload="auto" />
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent className={styles.modal}>
          <p className={styles.eyebrow}>{test ? t("premiumUnlock.test") : "Quizball Premium"}</p>
          <div key={run} className={styles.stage} aria-hidden>
            <div className={styles.rays} />
            {sparks.map((style, i) => (
              <i key={i} style={style} />
            ))}
            <div className={styles.ticket}>
              <div className={styles.face}>
                <svg
                  viewBox="0 0 112 52"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="11"
                  strokeLinecap="round"
                >
                  <path
                    pathLength="1"
                    d="M56 26 C68 10 75 6 86 6 a20 20 0 1 1 0 40 C63 46 50 6 26 6 a20 20 0 1 0 0 40 C37 46 44 42 56 26"
                  />
                </svg>
                Quizball<strong>Premium</strong>
              </div>
              <div className={styles.stub} />
              <div className={styles.stamp}>
                <Check strokeWidth={4} />
              </div>
            </div>
          </div>
          <DialogTitle className={styles.title}>{t("premiumUnlock.title")}</DialogTitle>
          <DialogDescription className={styles.detail}>
            {t(`premiumUnlock.${plan}`)} · {t("modeConfirm.unlimited")}
          </DialogDescription>
          <button type="button" className={styles.done} onClick={onClose}>
            {t("common.continue")}
          </button>
          <button type="button" className={styles.replay} onClick={replay}>
            {blocked ? <Volume2 size={17} /> : <RotateCcw size={16} />}
            {t(blocked ? "premiumUnlock.replaySound" : "premiumUnlock.replay")}
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
