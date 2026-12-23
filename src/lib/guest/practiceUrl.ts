/** A guest's Play Again after coming back to a match by another address: a reload during the wait must ask for the same thing. */
export function markPracticeSearchInUrl(): void {
  const params = new URLSearchParams(window.location.search);
  params.set('source', 'practice_bot');
  window.history.replaceState(null, '', `?${params}`);
}
