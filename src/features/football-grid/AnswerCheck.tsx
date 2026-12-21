import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Search } from "lucide-react";
import { poppins } from "@/features/wordgames/ui";

/** Most answers come back at once; only a real wait is worth a card. */
const SHOW_AFTER_S = 0.35;
/** Past this the list did not know the answer and it is being looked up. */
const LOOKING_UP_MS = 2_500;

/**
 * Shown while a typed answer is being checked: what was typed, a light running over it, and that the clock waits.
 * Nothing is rendered (or read out) for an answer that comes back at once; `immediate` for a check already running
 * (a reload). `notice` replaces the clock line when there is something more urgent to say (the connection is gone).
 */
export function AnswerCheck({ text, copy, immediate = false, notice }: { text: string; copy: Record<"sending" | "lookingUp" | "clockPaused", string>; immediate?: boolean; notice?: string | null }) {
  const [lookingUp, setLookingUp] = useState(false);
  const [shown, setShown] = useState(immediate);
  const reduce = useReducedMotion();
  useEffect(() => {
    const look = window.setTimeout(() => setLookingUp(true), LOOKING_UP_MS);
    const show = window.setTimeout(() => setShown(true), SHOW_AFTER_S * 1000);
    return () => { window.clearTimeout(look); window.clearTimeout(show); };
  }, []);
  if (!shown) return null;
  return (
    <motion.div data-sky-shot-checking
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1, transition: reduce ? { duration: 0.15 } : { type: "spring", stiffness: 360, damping: 26 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}
      className="relative mx-auto flex w-full max-w-sm items-center gap-3 overflow-hidden rounded-3xl bg-white p-3 pe-4 text-start text-black shadow-2xl shadow-black/40">
      <span aria-hidden className="relative flex size-12 shrink-0 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-4 border-black/10" />
        <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-brand-blue motion-reduce:animate-none" />
        <motion.span animate={lookingUp && !reduce ? { x: [0, 3, 0, -3, 0], y: [-3, 0, 3, 0, -3] } : { x: 0, y: 0 }} transition={lookingUp && !reduce ? { duration: 1.4, repeat: Infinity, ease: "linear" } : undefined}>
          <Search className="size-5 text-brand-blue" strokeWidth={3} />
        </motion.span>
      </span>
      <span className="min-w-0 flex-1">
        {text && <span className="block truncate text-lg font-black leading-tight" style={poppins}><bdi>{text}</bdi></span>}
        <span className="block text-sm font-bold leading-snug text-black/75">{lookingUp ? copy.lookingUp : copy.sending}</span>
        <span className={notice ? "block text-xs font-bold text-brand-red" : "block text-xs font-semibold text-black/55"}>{notice ?? copy.clockPaused}</span>
      </span>
      {/* The light that reads the answer. */}
      <motion.span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-brand-blue/20 to-transparent motion-reduce:hidden"
        initial={{ x: "-100%" }} animate={reduce ? { x: "-100%" } : { x: "300%" }} transition={{ duration: 1.3, repeat: Infinity, ease: "easeInOut" }} />
    </motion.div>
  );
}


// Mount an empty live region first. Never announce typed text to the rival.
export function CheckStatus({ message }: { message: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), SHOW_AFTER_S * 1000);
    return () => window.clearTimeout(timer);
  }, []);
  return <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{ready ? message : ''}</span>;
}
