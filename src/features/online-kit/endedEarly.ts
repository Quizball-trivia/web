/** The match stopped before its last round because the score could no longer be caught (not because someone left). */
export function endedEarly(view: { decided?: boolean; results?: unknown[]; totalRounds?: number; seatStatus?: string[] }): boolean {
  return view.decided === true && (view.results?.length ?? 0) < (view.totalRounds ?? 0) && !view.seatStatus?.includes("withdrawn");
}
