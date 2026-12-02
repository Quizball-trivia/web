/** A grant's scope as display params (the cabinet gets these from the server; the unlock list has only the scope). */
export function scopeParamsOf(scope: string): Record<string, string> {
  if (scope.startsWith("zone_match:")) return { category: scope.slice("zone_match:".length) };
  if (scope.startsWith("game:")) return { game: scope.slice(5) };
  if (/^S\d+$/.test(scope)) return { season: scope.slice(1) };
  if (scope.startsWith("M:")) return { month: scope.slice(2) };
  return {};
}
