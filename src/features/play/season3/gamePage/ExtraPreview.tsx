import { useReducedMotion } from "motion/react";
import { SnippetStage } from "@/features/play-redesign/v2/LazySnippetStage";
import { hasSnippet } from "@/features/play-redesign/v2/snippetSlugs";
import styles from "./ExtraPreview.module.css";

/** Older public games without a recording. These examples never start a real attempt. */
export default function ExtraPreview({ slug }: { slug: string }) {
  const reduced = useReducedMotion();
  if (hasSnippet(slug)) {
    return <div inert className="grid h-full place-items-center"><SnippetStage slug={slug} frame={reduced ? "still" : "resume"} /></div>;
  }
  const mines = slug === "mini-trivia-mines";
  const road = slug === "mini-road-to-goal";
  return (
    <div className={styles.stage} aria-hidden>
      {mines || road ? (
        <div className={mines ? styles.mines : styles.road}>
          {Array.from({ length: mines ? 25 : 11 }, (_, i) => {
            const step = mines ? [21, 16, 12, 7, 8].indexOf(i) : i;
            return <span key={i} data-step={step >= 0 || undefined} style={step >= 0 ? { animationDelay: step * (mines ? 0.65 : 0.32) + "s" } : undefined}>
              {step < 0 ? "?" : road && i === 10 ? "⚽" : "✓"}
            </span>;
          })}
        </div>
      ) : slug === "daily-footballLogic" ? (
        <><b>🇦🇷 + 🐐</b><span className={styles.reveal}>Lionel Messi</span></>
      ) : slug === "daily-highLow" ? (
        <><b>⚽ 2022 🏆</b><span>🇦🇷 Messi · 7</span><span className={styles.reveal}>🇫🇷 Mbappé · 8 ↑</span></>
      ) : (
        <><b>🇮🇹 Serie A</b><span>✓ Napoli　 ✓ Roma</span><span className={styles.reveal}>✗ Sevilla</span></>
      )}
    </div>
  );
}
