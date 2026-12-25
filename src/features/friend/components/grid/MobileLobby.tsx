import { DuelAvatar, seatAvatar } from "@/features/duel/DuelAvatar";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { CheckCircle2, Copy, Link2, LogOut, Pause, Play, SlidersHorizontal, Users, X } from "lucide-react";
import { toast } from "sonner";
import type { LobbyMember } from "@/lib/realtime/socket.types";
import type { HeadToHeadSummary } from "@/lib/domain";
import { buildFriendInviteUrl } from "@/lib/auth/postAuthRedirect";
import { copyToClipboard } from "@/utils/clipboard";
import { trackFriendInviteSent } from "@/lib/analytics/game-events";
import { useLocale } from "@/contexts/LocaleContext";
import { useImmersiveStore } from "@/stores/immersive.store";
import { ConnectingPitch } from "./ConnectingPitch";
import { WinterPitch } from "./WinterPitch";
import { HostCrown } from "../host/HostControls";
import styles from "./mobile.module.css";

export function useGridNavigation(host: boolean) {
  const [section, setSection] = useState<"games" | "setup" | "players">(host ? "games" : "setup");
  const scroll = useRef<HTMLDivElement>(null);
  function navigate(next: typeof section) {
    setSection(next);
    scroll.current?.scrollTo?.(0, 0);
  }
  return { section, navigate, scroll, picker: {
    open: section === "games",
    setOpen: (open: boolean) => navigate(open ? "games" : "setup"),
  }};
}

interface Props {
  navigation: ReturnType<typeof useGridNavigation>;
  setup: ReactNode;
  controls: ReactNode;
  members: LobbyMember[];
  name?: string | null;
  code: string | null;
  capacity: number | null;
  host: boolean;
  ready: boolean;
  readyButton?: RefObject<HTMLButtonElement | null>;
  onReady: () => void;
  held?: boolean;
  disabled?: boolean;
  status?: string;
  start?: ReactNode;
  onLeave?: () => void;
  leaving?: boolean;
  h2h?: HeadToHeadSummary | null;
  resizeTeam?: (n: number) => void;
  myUserId?: string | null;
  /** "Host: Ana" / "Change host". */
  hostStrip?: ReactNode;
  /** The host taps another member to hand them the room; absent for everyone else. */
  onPickHost?: (userId: string) => void;
}

export function MobileLobby({ navigation, setup, controls, members, name, code, capacity, host, ready,
  readyButton, onReady, held, disabled, status, start, onLeave, leaving, h2h, resizeTeam, myUserId = null, hostStrip, onPickHost }: Props) {
  const { t } = useLocale();
  const { section, navigate, scroll } = navigation;
  const [paused, setPaused] = useState(false);
  const preview = useRef<HTMLDialogElement>(null);
  const count = members.length;
  useEffect(() => {
    if (resizeTeam) return;
    const { enter, leave } = useImmersiveStore.getState();
    enter();
    return leave;
  }, [resizeTeam]);

  async function copy(link: boolean) {
    if (!code) return;
    const value = link ? buildFriendInviteUrl(code) : code;
    if (!value || !await copyToClipboard(value)) {
      toast.error(t("friend.copyFailedGrid", { code }));
      return;
    }
    toast.success(t(link ? "friend.inviteLinkCopied" : "friend.roomCodeCopied"));
    if (!resizeTeam) trackFriendInviteSent(link ? "link_copy" : "code_copy");
  }

  return <div className={styles.phone} data-preview={!!resizeTeam}>
    {resizeTeam && <dialog ref={preview} aria-label="Preview controls">
      <header>Simulate players<button aria-label="Close preview controls" onClick={()=>preview.current?.close()}><X size={19}/></button></header>
      <div className={styles.counts}>{[1,2,4,6,10].map(n=><button key={n} aria-pressed={n===count} onClick={()=>{resizeTeam(n);preview.current?.close()}}>{n}</button>)}</div>
    </dialog>}
    <div ref={scroll} className={styles.scroll}>
      <header className={styles.top}>
        {onLeave && <button disabled={leaving} aria-label={t("friend.leaveLobby")} onClick={onLeave}><LogOut size={18} className="ltr:-scale-x-100"/></button>}
        <h1>{name || t("friend.friendlyLobby")}</h1>
        <button data-room-code="" disabled={!code} aria-label={t("friend.copyLobbyCode")} onClick={()=>copy(false)}>{code}<Copy size={15}/></button>
        <button disabled={!code} aria-label={t("friend.copyInviteLink")} onClick={()=>copy(true)}><Link2 size={17}/>{t("friend.gridInvite")}</button>
        {resizeTeam && <button aria-label="Preview controls" onClick={()=>preview.current?.showModal()}><SlidersHorizontal size={17}/></button>}
      </header>
      <div className={styles.scene}>
        {count ? <>
        <WinterPitch members={members} paused={paused} onPickHost={onPickHost} pickLabel={(name)=>t("lobbyHost.managePlayer",{name})}/>
        <button aria-expanded={section==="players"} aria-label={t("friend.lobbySize")+" "+count+(capacity===null?"":"/"+capacity)} onClick={()=>navigate(section==="players"?"setup":"players")}><Users size={15}/>{count}{capacity!==null&&`/${capacity}`}</button>
        <button aria-label={t(paused?"friend.gridPlay":"friend.gridPause")} onClick={()=>setPaused(!paused)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>
        </> : <ConnectingPitch message={t("friend.creatingRoom")}/> }
      </div>
      <nav className={styles.tabs} aria-label={t("friend.gameSetup")}>
        <button onClick={()=>navigate("games")} aria-pressed={section==="games"}>{t("friend.gridGames")}</button>
        <button onClick={()=>navigate("setup")} aria-pressed={section==="setup"}>{t("friend.gridSetup")}</button>
      </nav>
      {section==="players" && <div className={styles.roster}>
        {h2h && count===2 && h2h.total>0 && <p>{t("friend.headToHead")}<span>{h2h.winsA} – {h2h.winsB}</span></p>}
        {hostStrip}
        {members.map(m=>{
          const label = <><DuelAvatar customization={seatAvatar(m)} size="sm" flair={m.flair}/>
            <bdi className="min-w-0 flex-1 text-start">{m.username}{m.isGuest && <small className="ms-1">{t("friend.guestBadge")}</small>}</bdi>{m.isHost && <HostCrown className="ms-2 align-middle"/>}<span>{t(m.isReady?"friend.ready":"friend.waiting")}</span></>;
          return onPickHost && m.userId !== myUserId
            ? <div data-roster-row="" key={m.userId}><button type="button" data-pick-host={m.userId} aria-label={t("lobbyHost.managePlayer", { name: m.username })} onClick={()=>onPickHost(m.userId)} className="flex w-full items-center justify-between gap-2 text-start">{label}</button></div>
            : <div data-roster-row="" key={m.userId}>{label}</div>;
        })}
      </div>}
      <div hidden={section==="players"} data-browsing={section==="games"}>
        {hostStrip && <div className="mb-2">{hostStrip}</div>}
        {!host && <p className="mb-2 text-xs text-white/75">{t("friend.hostOnly")}</p>}
        {setup}
        <div className={styles.options}>{controls}</div>
      </div>
    </div>
    <footer className={styles.dock} data-lobby-dock={!resizeTeam || undefined}>
      <div aria-live="polite"><strong>{t("friend.ready")} · {members.filter(m=>m.isReady).length}/{count}</strong><small>{status}</small></div>
      <button ref={readyButton} aria-pressed={ready} aria-busy={held} disabled={disabled} onClick={onReady}><CheckCircle2 size={19}/>{t(held?"friend.savingSettings":ready?"friend.readyTapToUnready":"friend.markReady")}</button>
      {start}
    </footer>
  </div>;
}
