const FRIEND_MATCH_KEY = "qb.grid.friend-match";

/** The friend-room match being played, so coming back to it stays a friends' match and not a ranked one. */
export function noteFriendGridMatch(matchId: string): void {
  try {
    window.localStorage.setItem(FRIEND_MATCH_KEY, matchId);
  } catch {
    // storage unavailable (private mode): the match still resumes
  }
}

/** The address back into a running match. Neither source ever starts a search. */
export function gridRejoinHref(matchId: string): string {
  try {
    if (window.localStorage.getItem(FRIEND_MATCH_KEY) === matchId) return "/tic-tac-toe?source=friend_lobby";
  } catch {
    // storage unavailable: resume without it
  }
  return "/tic-tac-toe?source=rejoin";
}
