import { cn } from "@/lib/utils";
import { DuelAvatar } from "@/features/duel/DuelAvatar";
import type { AvatarCustomization } from "@/types/game";
import { seatTone } from "../board.style";

/** A seat's round avatar in its seat colour (or on the page colour with `plain`); the name's first letter without an avatar. */
export function SeatAvatar({ seat, name, avatar, plain, className }: { seat: number; name: string; avatar?: AvatarCustomization; plain?: boolean; className?: string }) {
  return (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-full", plain ? "bg-surface-page" : seatTone(seat), className)}>
      {avatar ? <DuelAvatar size="xs" customization={avatar} /> : <span className="text-[10px] font-black text-white">{name.slice(0, 1)}</span>}
    </span>
  );
}
