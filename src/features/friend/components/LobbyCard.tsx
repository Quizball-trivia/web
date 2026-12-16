import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PublicLobby } from "@/lib/domain/lobby";
import { ArrowRight, Loader2, Users } from "lucide-react";
import { AvatarDisplay } from "@/components/AvatarDisplay";
import { SeatFlairAvatar, SeatFlairTitle } from "@/features/flair/SeatFlair";
import { useLocale } from "@/contexts/LocaleContext";
import { gameNames } from "@/lib/lobby/lobbyModes";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;

interface LobbyCardProps {
  lobby: PublicLobby;
  onJoin: (inviteCode: string) => void;
  isJoining?: boolean;
}

export function LobbyCard({ lobby, onJoin, isJoining }: LobbyCardProps) {
  const { t } = useLocale();
  const isFull = lobby.memberCount >= lobby.maxMembers;

  // Optimistic press: keep the spinner up for a minimum window so a fast
  // join (instant socket ack + route) still shows feedback on tap.
  const [pressed, setPressed] = useState(false);
  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
  }, []);
  const joining = isJoining || pressed;

  const handleClick = () => {
    if (isFull || joining) return;
    setPressed(true);
    pressTimerRef.current = setTimeout(() => setPressed(false), 800);
    onJoin(lobby.inviteCode);
  };

  return (
    <Card className="group relative overflow-hidden border-2 border-brand-green bg-transparent transition-all hover:bg-brand-green/5">
      <div className="flex items-center gap-2 p-3 sm:gap-3 sm:p-4">
        {/* Host Avatar */}
        <div className="relative shrink-0">
          <SeatFlairAvatar
            customization={lobby.host.avatarCustomization ?? { base: lobby.host.avatarUrl }}
            flair={lobby.host.flair}
            width={34}
            fallback={<AvatarDisplay customization={lobby.host.avatarCustomization ?? { base: lobby.host.avatarUrl }} size="sm" />}
          />
          <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-background border border-border shadow-sm">
            <Users className="size-3 text-muted-foreground" />
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
           <bdi title={lobby.displayName} className="block truncate text-base" style={poppins}>{lobby.displayName}</bdi>
           <div className="mb-1 text-xs text-white/75 [overflow-wrap:anywhere]">
             {t(gameNames[lobby.roomGame ?? lobby.duelGame ?? lobby.gameMode] ?? "friendHub.title")}
           </div>
           <SeatFlairTitle flair={lobby.host.flair} className="mb-1" />

           <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="font-mono bg-muted/50 px-1.5 py-0.5 rounded text-xs">
                {lobby.inviteCode}
              </span>
              <span className={cn("flex items-center gap-1 text-xs", isFull ? "text-brand-red-soft" : "text-brand-green")}>
                <div className={cn("size-1.5 rounded-full", isFull ? "bg-brand-red-soft" : "bg-brand-green animate-pulse")} />
                {lobby.memberCount}/{lobby.maxMembers}
              </span>
           </div>
        </div>

        {/* Action */}
        <Button
           size="sm"
           style={poppins}
           className={cn(
             "transition-all gap-2 disabled:cursor-not-allowed max-w-[40%] h-auto min-h-9 whitespace-normal [overflow-wrap:anywhere]",
             isFull
               ? "bg-transparent border-2 border-white/15 text-white/50"
               : "bg-brand-green text-white hover:bg-brand-green-deep"
           )}
           disabled={isFull || joining}
           aria-busy={joining}
           onClick={handleClick}
        >
           {isFull ? (
             t("friendsPanel.full")
           ) : joining ? (
             <>
               {t("friend.joining")} <Loader2 className="size-4 animate-spin" />
             </>
           ) : (
             <>
               {t("friendPlay.join")} <ArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
             </>
           )}
        </Button>
      </div>
      {!!lobby.participantAvatars?.length && (
        <div aria-hidden="true" className="flex flex-wrap gap-y-1 px-4 pb-3">
          {lobby.participantAvatars.slice(0, 9).map((avatar, seat) => (
            <AvatarDisplay
              key={seat}
              customization={avatar ?? {}}
              size="xs"
              className="relative -mr-1 bg-surface-page ring-2 ring-surface-page"
            />
          ))}
        </div>
      )}
    </Card>
  );
}
