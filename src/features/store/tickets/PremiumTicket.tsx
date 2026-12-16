import type { ReactNode } from "react";
import { Infinity as Unlimited } from "lucide-react";
import { WinterMark } from "./WinterMark";
import styles from "./PremiumTicket.module.css";

export function isFestiveSeason(date = new Date()) {
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 7);
}

/** Keep the stub stationary while the top unfolds along the perforation. */
export function PremiumTicket({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return (
    <div className={`${styles.ticket} ${compact ? styles.compact : ""}`}>
      <div className={styles.brand}>
        <h3>Quizball <strong>Premium</strong></h3>
        {isFestiveSeason() ? <WinterMark /> : <Unlimited strokeWidth={3.1} aria-hidden />}
      </div>
      <div aria-hidden className={styles.perforation} />
      {children}
    </div>
  );
}
