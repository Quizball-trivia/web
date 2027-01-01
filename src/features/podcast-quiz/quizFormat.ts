/** "4:07": how long a run's answers took. */
export function quizTime(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** A typed number ("1500", "1 500", "1,500") as the server takes it; null when it is not a whole number. */
export function typedNumber(text: string): number | null {
  const t = text.trim();
  if (!/^(\d+|\d{1,3}([\s.,]\d{3})+)$/.test(t)) return null;
  const n = Number(t.replace(/\D/g, ''));
  return n <= 1_000_000_000 ? n : null;
}
