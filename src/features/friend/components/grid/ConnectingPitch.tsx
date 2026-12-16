import { memo } from "react";
import { Loader2 } from "lucide-react";
import { useGuestPrincipalStore } from "@/lib/realtime/realtime-principal";
import { useAuthStore } from "@/stores/auth.store";
import { WinterPitch } from "./WinterPitch";

// Preview only the local player. Room membership and controls still come from the server.
export const ConnectingPitch = memo(function ConnectingPitch({ message }: { message: string }) {
  const user = useAuthStore(state => state.user);
  const guest = useGuestPrincipalStore(state => state.guest);
  const id = user?.id ?? guest?.userId;
  return (
    <div className="relative overflow-hidden rounded-[20px]" aria-busy="true">
      <WinterPitch paused={false} members={id ? [{
        userId: id,
        username: (user ? user.nickname : guest?.nickname) ?? "",
        avatarCustomization: user ? user.avatar_customization : guest?.avatarCustomization,
        avatarUrl: null,
        isReady: false,
        isHost: false,
      }] : []} />
      <span role="status" className="absolute top-2 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-black/75 px-4 py-2 text-sm font-semibold text-white">
        <Loader2 className="size-4 motion-safe:animate-spin text-brand-yellow" />
        {message}
      </span>
    </div>
  );
});
