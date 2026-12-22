"use client";

import { AddOpponentFriendButton } from "@/features/game/results/AddOpponentFriendButton";
import { useAuthStore } from "@/stores/auth.store";
import { cn } from "@/lib/utils";

/** The account behind a seat that this player can befriend; null for themselves, guests and empty seats. */
export function seatFriendId(who: { userId: string; isGuest: boolean } | null | undefined, selfUserId: string): string | null {
  return who && !who.isGuest && who.userId !== selfUserId ? who.userId : null;
}

/** Add friend / sent / accept / friends for one seat of a finished match. Nothing for a guest viewer or a seat without an account. */
export function SeatFriendButton({ friendId, name, className }: { friendId?: string | null; name: string; className?: string }) {
  const signedIn = useAuthStore((state) => state.status === "authenticated");
  if (!friendId || !signedIn) return null;
  // The button picks its icon, short or full label from this box's width.
  return (
    <div className={cn("@container flex w-full justify-center", className)} data-seat-friend>
      <AddOpponentFriendButton compact opponentId={friendId} opponentUsername={name} />
    </div>
  );
}
