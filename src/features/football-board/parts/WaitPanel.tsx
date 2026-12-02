/** Shown while someone else decides (or while your answer is in). */
export function WaitPanel({ text }: { text: string }) {
  return <p className="rounded-2xl bg-surface-page-alt px-4 py-4 text-center text-sm font-bold text-white/80">{text}</p>;
}
