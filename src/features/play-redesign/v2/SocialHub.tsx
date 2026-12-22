"use client";

/* eslint-disable @next/next/no-img-element */
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Gamepad2,
  Globe2,
  Lock,
  Plus,
  Search,
  MessageCircle,
  RotateCcw,
  Swords,
  ArrowRight,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { ART, library, ranked, SMALL_ART } from "@/features/play/season3/redesign/art";
import { useLocale } from "@/contexts/LocaleContext";
import "./SocialHub.css";

const presets = ["⚽", "🔥", "👏", "😂", "👋", "game", "again", "come"] as const;
type Preset = (typeof presets)[number];
const art = ["auction", "match", "mini-football-grid", "football-darts-501"].map(
  (slug) => [...ranked, ...library].find((item) => item.slug === slug)!,
);
const players = [
  "Nika",
  "Mariam",
  "Luka",
  "Ana",
  "Gio",
  "Sandro",
  "Leo10",
  "Salome",
  "GoalKing",
  "Gabi",
  "Kakha",
];
const standings = [
  [17, "Starting11", 2985], [27, "Academy", 260], [8, "Academy", 0],
  [21, "Captain", 3750], [15, "Rotation", 2170], [12, "Reserve", 1250],
  [24, "Key Player", 3150], [11, "Bench", 1820], [19, "Rotation", 2350],
  [9, "Academy", 350], [14, "Youth Prospect", 830],
] as const;
const capacities = [10, 2, 2, 4];
const roomNames = ["Elite Champions", "Friday Football", "Grid Masters", "Top Bins", "Transfer Club"];
const codes = ["RPFF7H", "KICK11", "GRID22", "DART50", "BIDS10"];
const rooms = [
  { game: 0, host: 6, seats: 10, guests: [2, 9, 0] },
  { game: 1, host: 1, seats: 2, guests: [] },
  { game: 2, host: 8, seats: 2, guests: [] },
  { game: 3, host: 7, seats: 4, guests: [3] },
  { game: 0, host: 10, seats: 10, guests: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
];
type Room = { game: number; host: number; seats: number; guests: number[] };
const occupancy = (room: Room) => 1 + room.guests.length;
const joinedCount = (room: Room) => occupancy(room) + Number(room.host >= 0);
const isMember = (room: Room, id: number) => room.host === id || room.guests.includes(id);
const kits = ["red", "blue", "yellow", "pink", "green", "violet"];
const hair = [
  "boy_basic",
  "girl_basic",
  "short_twists",
  "girl_basic",
  "hamsik",
  "ramos",
];
const skin = ["white", "white_alt", "dark", "dark_alt"];
const invitationRoom = rooms[1];
const playingGames = new Map([[3, 1]]);
const compactCount = (count: number) => count > 99 ? "99+" : count;
const online = (id: number) => id !== 4 && id !== 5;
function Avatar({ id }: { id: number }) {
  return (
    <span className="face">
      <img
        alt=""
        src={"/assets/store/avatars/avatar_male_" + skin[id % 4] + ".webp"}
      />
      <img alt="" src={"/assets/store/jersey_" + kits[id % 6] + ".webp"} />
      <img alt="" src={"/assets/store/hair_" + hair[id % 6] + ".webp"} />
    </span>
  );
}
function Art({ game, large = false }: { game: number; large?: boolean }) {
  return (
    <img
      className="art"
      alt=""
      src={(large ? ART : SMALL_ART) + art[game].image}
    />
  );
}

// Local fixtures only. No socket events or real friend requests from the playground.
export function SocialHub({ children }: { children?: ReactNode }) {
  const { locale, t } = useLocale();
  const games = [t("friend.auction"), t("playSeason3.quizMatch"), t("friend.footballGrid"), t("friend.roomTabDarts501")];
  const presetLabel = (key: Preset) =>
    key === "game" || key === "again" || key === "come" ? t(`friendsPanel.${key}`) : key;
  const friendTitle = t("socialScreen.friends");
  const onlineLabel = t("playSeason3.online");
  const offlineLabel = t("friendsPanel.offline");
  const [friendsExpanded, setFriendsExpanded] = useState(false);
  const [friends, setFriends] = useState([0, 1, 2, 3, 4, 5]);
  const [requests, setRequests] = useState([9, 10]);
  const [sent, setSent] = useState<number[]>([]);
  const [profile, setProfile] = useState<number | null>(null);
  const [find, setFind] = useState(false);
  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [game, setGame] = useState(0);
  const [create, setCreate] = useState(false);
  const [all, setAll] = useState(false);
  const [search, setSearch] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [publicRoom, setPublicRoom] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const visibleRooms = rooms.filter((r, i) =>
    (all || occupancy(r) < r.seats) &&
    [roomNames[i], games[r.game], codes[i], players[r.host]].some(text => text.toLowerCase().includes(search.trim().toLowerCase()))
  );
  const [tray, setTray] = useState(-1);
  const [room, setRoom] = useState<Room | null>(null);
  const [invited, setInvited] = useState<number[]>([]);
  const [messages, setMessages] = useState<Record<number, Preset[]>>({});
  const [invitation, setInvitation] = useState(true);
  const [friendSearch, setFriendSearch] = useState("");
  const [offline, setOffline] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [lobbyExpanded, setLobbyExpanded] = useState(true);
  const [mobileTarget, setMobileTarget] = useState<HTMLElement | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const open = room ? lobbyExpanded : expanded;
  const history = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [messages, tray, drawer, expanded, lobbyExpanded]);
  const preference = "qb.friends.expanded";
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try { setExpanded(localStorage.getItem(preference) === "true"); } catch { /* Session only. */ }
      setMobileTarget(document.getElementById("qb-mobile-friends"));
    });
    const desktop = window.matchMedia("(min-width: 761px)");
    const resize = () => { if (desktop.matches) setDrawer(false); };
    desktop.addEventListener("change", resize);
    return () => {
      cancelAnimationFrame(frame);
      desktop.removeEventListener("change", resize);
    };
  }, []);
  useEffect(() => {
    const panel = dialog.current;
    if (!drawer || !panel) return;
    panel.showModal();
    return () => panel.close();
  }, [drawer]);
  function toggle(next: boolean, focusId?: number) {
    if (focusId !== undefined) {
      setTray(-1);
      setOffline(false);
      setFriendSearch("");
    }
    if (room) setLobbyExpanded(next);
    else {
      setExpanded(next);
      try { localStorage.setItem(preference, String(next)); } catch { /* Session only. */ }
    }
    requestAnimationFrame(() => {
      const target = focusId === undefined ? null : document.getElementById("friend-" + focusId);
      (target ?? document.getElementById("friends-toggle"))?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "nearest" });
    });
  }
  const hostedRoom = (id: number) => !room && online(id)
    ? rooms.find(candidate => candidate.host === id)
    : undefined;
  const canJoin = (id: number) => {
    const hosted = hostedRoom(id);
    return hosted && occupancy(hosted) < hosted.seats;
  };
  const available = friends.filter(online).sort((a, b) => Number(!!canJoin(b)) - Number(!!canJoin(a)));
  const missing = friends.filter((id) => !online(id));
  const view = (id: number) => {
    setProfile(id);
    setDrawer(false);
  };
  function enter(next: Room | null) {
    setLobbyExpanded(true);
    setTray(-1);
    if (next?.host === invitationRoom.host) setInvitation(false);
    setRoom(next);
    setInvited([]);
    setDrawer(false);
    setFind(false);
    setProfile(null);
  }
  function ping(id: number, text: Preset) {
    setMessages(prev => ({ ...prev, [id]: [...(prev[id] ?? []), text] }));
  }
  function friendAction(id: number) {
    if (friends.includes(id))
      return (
        <span className="green">
          <Check /> Friends
        </span>
      );
    if (requests.includes(id))
      return (
        <button
          className="yellow"
          onClick={() => {
            setFriends([...friends, id]);
            setRequests(requests.filter((i) => i !== id));
          }}
        >
          Accept request
        </button>
      );
    return (
      <button
        disabled={sent.includes(id)}
        className="yellow"
        onClick={() => setSent([...sent, id])}
      >
        {sent.includes(id) ? (
          <>
            <Check />
            Request sent
          </>
        ) : (
          <>
            <UserPlus />
            Add friend
          </>
        )}
      </button>
    );
  }
  function invite(id: number) {
    if (!room) enter({ game, host: -1, seats: capacities[game], guests: [] });
    setProfile(null);
    setFind(false);
    setDrawer(false);
    setInvited([...invited, id]);
  }
  function playerRow(id: number) {
    const [level, tier, rp] = standings[id];
    const friend = friends.includes(id);
    const pending = requests.includes(id);
    const unavailable = room && (isMember(room, id) || joinedCount(room) >= room.seats);
    return (
      <div className="line playerRow" key={id}>
        <button className="identity" onClick={() => view(id)}>
          <TierFrameAvatar tier={tier} size="md" avatarCustomization={{
            skin: "skin_male_" + skin[id % skin.length],
            jersey: "jersey_" + kits[id % kits.length],
            hair: "hair_" + hair[id % hair.length],
          }} />
          <span className="playerName">{players[id]}
            <span className="playerDetails">
              <span>Lvl {level}</span> · <span className={rp ? "rankLabel" : "placement"}>{rp ? tier === "Starting11" ? "Starting 11" : tier : "Placement 0/3"}</span> · <span className="points">{rp} RP</span>
            </span>
          </span>
        </button>
        <div className="line playerActions">
          {friend ? <>
            <button className="challenge" aria-label={"Challenge " + players[id]} disabled={!!unavailable || invited.includes(id)} onClick={() => invite(id)}>
              <Swords /><span>{invited.includes(id) ? "Sent" : "Challenge"}</span>
            </button>
            <button className="remove" aria-label={"Remove " + players[id]} onClick={() => {
              if (!window.confirm("Remove " + players[id] + " from friends?")) return;
              setFriends(friends.filter(value => value !== id));
              if (tray === id) setTray(-1);
              if (id === 1) setInvitation(false);
            }}><X /></button>
          </> : friendAction(id)}
          {pending && <button className="remove" aria-label={"Decline " + players[id]} onClick={() => setRequests(requests.filter(value => value !== id))}><X /></button>}
        </div>
      </div>
    );
  }
  const term = query.trim().toLowerCase();
  const results = players.map((_, id) => id).filter(id => players[id].toLowerCase().includes(term));
  function presence(id: number) {
    if (!online(id)) return offlineLabel;
    if (room && isMember(room, id)) return t("friendsPanel.inRoom");
    const hosting = hostedRoom(id);
    if (hosting) return t("friendsPanel.hosting", { game: games[hosting.game] });
    const playing = playingGames.get(id);
    return playing === undefined ? onlineLabel : t("friendsPanel.playing", { game: games[playing] });
  }
  function person(id: number, compact = false) {
    const hosting = hostedRoom(id);
    const full = room && joinedCount(room) >= room.seats;
    const joined = room && isMember(room, id);
    const playing = playingGames.has(id) && !joined;
    const busy = playing || joined || !!full;
    const status = presence(id);
    const action = hosting ? (
      <button className="join" disabled={!canJoin(id)} onClick={() => enter(hosting)}>
        {canJoin(id) ? t("friendPlay.join") : t("friendsPanel.full")}
      </button>
    ) : (
      <button
        className="yellow"
        disabled={busy || invited.includes(id)}
        onClick={() => invite(id)}
      >
        {busy
          ? joined
            ? t("friendsPanel.joined")
            : full
              ? t("friendsPanel.full")
              : t("friendsPanel.busy")
          : invited.includes(id)
            ? t("socialScreen.sent") + " ✓"
            : t("friend.gridInvite")}
      </button>
    );
    if (compact) {
      return (
        <div className="dockEntry" key={id}>
          <button className="railFriend" aria-label={players[id] + " · " + status} onClick={() => toggle(true, id)}>
            <Avatar id={id} />
            <span className={hosting ? "hosting" : playing ? "playing" : ""}>{hosting && <Gamepad2 />}</span>
          </button>
          <div className="dockFlyout">
            <div className="line">
              <strong><bdi>{players[id]}</bdi><small className={playing ? "amber" : "green"}>{status}</small></strong>
              {action}
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="person" key={id}>
        <div className="line">
          <button className="identity" id={"friend-" + id} onClick={() => view(id)}>
            <Avatar id={id} />
            <span className="friendDetails">
              <bdi title={players[id]}>{players[id]}</bdi>
              <small title={status} className={playing ? "amber" : online(id) ? "green" : ""}>
                ● {status}
              </small>
            </span>
          </button>
          {online(id) && (
            <>
              <button
                className="square"
                aria-label={t("friendsPanel.chat", { name: players[id] })}
                onClick={() => setTray(id)}
              >
                <MessageCircle />
              </button>
              {action}
            </>
          )}
        </div>
      </div>
    );
  }
  const friendTerm = friendSearch.trim().toLocaleLowerCase(locale);
  const filteredFriends = friendTerm
    ? [...available, ...missing].filter(id => players[id].toLocaleLowerCase(locale).includes(friendTerm))
    : offline ? missing : available;
  const alerts = requests.length + Number(invitation && !room);
  const friendsPanel = (
    <>
        <div className="line">
          {tray < 0 ? <>
            <h2>{friendTitle}</h2>
            <span className="badge">{t("friendsPanel.count", { count: available.length })}</span>
          </> : <>
            <button aria-label={t("friendsPanel.back")} onClick={() => setTray(-1)}><ArrowLeft /></button>
            <Avatar id={tray} />
            <strong className="grow friendDetails"><bdi title={players[tray]}>{players[tray]}</bdi><small className="green">{presence(tray)}</small></strong>
          </>}
          {drawer ? (
            <button aria-label={t("friendsPanel.close")} onClick={() => setDrawer(false)}><X /></button>
          ) : (
            <button id="friends-toggle" aria-label={t("friendsPanel.collapse")} aria-expanded="true" onClick={() => toggle(false)}><ChevronRight /></button>
          )}
        </div>
        {tray >= 0 ? <div className="thread">
          <div ref={history} role="log" aria-label={t("friendsPanel.chat", { name: players[tray] })}>
            {!messages[tray]?.length && <p>{t("friendsPanel.hello", { name: players[tray] })}</p>}
            {messages[tray]?.map((text, index) => <div key={index}>{presetLabel(text)}</div>)}
          </div>
          <div className="quick">
            {presets.map(text =>
              <button key={text} onClick={() => ping(tray, text)}>{presetLabel(text)}</button>
            )}
          </div>
        </div> : <>
        {requests.length > 0 && (
          <button className="requests" onClick={() => {
            setFind(true);
            setProfile(null);
            setQuery("");
            setDrawer(false);
          }}>
            <UserPlus /> {t("friendsPanel.requests")} <b>{requests.length}</b><ChevronRight />
          </button>
        )}
        {invitation && !room && (
          <div className="line incoming">
            <Gamepad2 /> <span>{t("friendsPanel.invitation", { name: players[invitationRoom.host], game: games[invitationRoom.game] })}</span>
            <button aria-label={t("friendsPanel.dismiss")} onClick={() => setInvitation(false)}><X /></button>
          </div>
        )}
        <label className="roomSearch friendFilter">
          <Search />
          <input type="search" aria-label={t("friendsPanel.search")} placeholder={t("friendsPanel.search")}
            value={friendSearch} onChange={e => setFriendSearch(e.target.value)} />
        </label>
        <div className="presenceTabs">
          <button aria-pressed={!offline && !friendTerm} onClick={() => { setOffline(false); setFriendSearch(""); }}>{onlineLabel} · {available.length}</button>
          <button aria-pressed={offline && !friendTerm} onClick={() => { setOffline(true); setFriendSearch(""); }}>{offlineLabel} · {missing.length}</button>
        </div>
        <div className="friendScroll" key={friendTerm || (offline ? "offline" : "online")}>
          {filteredFriends.map(id => person(id))}
          {!filteredFriends.length && <p>{friendTerm ? t("friendsPanel.empty") : offline ? t("friendsPanel.noOffline") : t("friendsPanel.noOnline")}</p>}
        </div>
        </>}
    </>
  );
  const showPlay = children && !room && !find && profile === null;
  return (
    <div className="qbFriendsLayout" data-expanded={open}>
      {showPlay ? <div style={{ minWidth: 0 }}>{children}</div> : <div className="qbHub">

      <section className="center">
        <div className="line">
          <h1>Social</h1>

          <button
            className="find"
            aria-label={find ? "Show lobbies" : "Find players"}
            onClick={() => {
              setFind(!find);
              setProfile(null);
              setQuery("");
            }}
          >
            {find ? <Globe2 /> : <UserPlus />}
            {find ? (room ? "Lobby" : "Lobbies") : "Find players"}
          </button>
        </div>
        {profile !== null ? (
          <div className="profile">
            <button onClick={() => setProfile(null)}>
              <ArrowLeft />
              Back
            </button>
            <div className="bio">
              <Avatar id={profile} />
              <h2>{players[profile]}</h2>
              <p>
                Level {standings[profile][0]} · {standings[profile][2]} RP
              </p>
              {friendAction(profile)}
            </div>
            <h3>Season 3</h3>
            <div className="line stats">
              <span>
                Matches<b>{100 + profile}</b>
              </span>
              <span>
                Wins<b>{65 + profile}</b>
              </span>
              <span>
                Best streak<b>{5 + profile}</b>
              </span>
            </div>
          </div>
        ) : find ? (
          <>
            <label className="roomSearch playerSearch">
              <Search />
              <input
                type="search"
                placeholder="Search by username"
                aria-label="Search by username"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            {term ? <>
              <h3>Search results ({results.length})</h3>
              {results.map(playerRow)}
              {!results.length && <p>No players found</p>}
            </> : <>
              {requests.length > 0 && <>
                <h3>Friend requests ({requests.length})</h3>
                {requests.map(playerRow)}
              </>}
              {sent.length > 0 && <>
                <h3>Sent requests ({sent.length})</h3>
                {sent.map(playerRow)}
              </>}
              {friends.length ? <>
                <h3>
                  <button type="button" className="friendsDisclosure" aria-expanded={friendsExpanded}
                    onClick={() => setFriendsExpanded(value => !value)}>
                    Friends ({friends.length})
                    <ChevronDown aria-hidden />
                  </button>
                </h3>
                {friendsExpanded && friends.map(playerRow)}
              </> : <p>Search by username to add a friend.</p>}
            </>}
          </>
        ) : room ? (
          <div className="room">
            <button onClick={() => enter(null)}>
              <ArrowLeft />
              Leave lobby
            </button>
            <div className="bio">
              <Art game={room.game} large />
              {room.host < 0 ? (
                <select aria-label="Lobby game" value={room.game} onChange={e => {
                  const next = Number(e.target.value);
                  setGame(next);
                  setRoom({ ...room, game: next, seats: capacities[next] });
                }}>
                  {games.map((name, i) => <option key={name} value={i}>{name}</option>)}
                </select>
              ) : <h2>{games[room.game]}</h2>}
              <p>
                {room.host < 0
                  ? (publicRoom ? "Your public lobby" : "Your private lobby")
                  : players[room.host] + "’s public lobby"}{" "}
                · {joinedCount(room)}/{room.seats} players
              </p>
              {joinedCount(room) === room.seats
                ? "Lobby full"
                : "Waiting for players…"}
            </div>
            {invited.map((id) => (
              <div className="line tile" key={id}>
                <Avatar id={id} />
                {players[id]} · Invite sent
              </div>
            ))}
            <button className="mobile" onClick={() => setDrawer(true)}>
              <Users />
              Friends
            </button>
          </div>
        ) : (
          <>
            <div className="roomTabs" role="group" aria-label="Lobby options">
              <button aria-pressed={!create} onClick={() => setCreate(false)}>Browse rooms</button>
              <button aria-pressed={create} onClick={() => setCreate(true)}>Create / Join</button>
            </div>
            {create ? <div className="roomGrid setupGrid">
              <div className="setup">
                <h2>Start a new <span>lobby</span></h2>
                <p>Host a match and invite a friend, or open it up for anyone.</p>
                <label className="visibilitySetting">
                  <span>
                    <strong>{publicRoom ? <Globe2 /> : <Lock />} Public room</strong>
                    <small>{publicRoom ? "Anyone can find this room." : "Only people with the code can join."}</small>
                  </span>
                  <input type="checkbox" role="switch" aria-label="Public room" checked={publicRoom}
                    onChange={e => setPublicRoom(e.target.checked)} />
                </label>
                <button type="button" onClick={() => enter({ game, host: -1, seats: capacities[game], guests: [] })}>
                  <Plus /> Create lobby
                </button>
              </div>
              <form className="setup" onSubmit={e => {
                e.preventDefault();
                const target = rooms[codes.indexOf(code.trim().toUpperCase())];
                if (!target || occupancy(target) >= target.seats) {
                  setError(target ? "This room is full." : "Room not found. Check the code.");
                  return;
                }
                setCode("");
                enter(target);
              }}>
                <h2>Have a <span>code?</span></h2>
                <p>Enter your friend’s invite code and jump straight into their lobby.</p>
                <input aria-label="Room code" placeholder="Room code" maxLength={6} value={code}
                  onChange={e => { setCode(e.target.value.toUpperCase()); setError(""); }} />
                {error && <p role="alert">{error}</p>}
                <button type="submit" disabled={!code.trim()}><ArrowRight /> Join lobby</button>
              </form>
            </div> : <>
              <div className="roomToolbar">
                <label className="roomSearch"><Search />
                  <input type="text" aria-label="Search rooms" placeholder="SEARCH..." value={search} onChange={e => setSearch(e.target.value)} />
                </label>
                <div className="roomTabs" role="group" aria-label="Room availability">
                  <button aria-pressed={!all} onClick={() => setAll(false)}>Open</button>
                  <button aria-pressed={all} onClick={() => setAll(true)}>All</button>
                </div>
                <button className="refresh" aria-label="Refresh rooms" disabled={refreshing} onClick={() => {
                  setRefreshing(true);
                  window.setTimeout(() => setRefreshing(false), 400);
                }}><RotateCcw /></button>
              </div>
              {refreshing ? <p role="status">Finding rooms…</p> : !visibleRooms.length ? <p role="status">No rooms found</p> :
                <div className="roomGrid">
                  {visibleRooms.map(r => {
                    const i = rooms.indexOf(r);
                    const full = occupancy(r) >= r.seats;
                    return <div className="publicRoom" key={r.host}>
                      <div className="line">
                        <button className="identity" onClick={() => view(r.host)} aria-label={"View " + players[r.host]}>
                          <Avatar id={r.host} />
                          <span>{roomNames[i]}<small>{games[r.game]}</small>
                            <span className="roomMeta"><code>{codes[i]}</code> ● {occupancy(r)}/{r.seats}</span>
                          </span>
                        </button>
                        <button className="join" disabled={full} onClick={() => enter(r)}>
                          {full ? "Full" : <>Join <ArrowRight /></>}
                        </button>
                      </div>
                      {r.guests.length > 0 && (
                        <div className="seatAvatars" role="group" aria-label={roomNames[i] + " teammates"}>
                          {r.guests.map(id => (
                            <button key={id} title={players[id]} aria-label={"View " + players[id]} onClick={() => view(id)}>
                              <Avatar id={id} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>;
                  })}
                </div>}
            </>}
          </>
        )}
      </section>
      </div>}
      <div className="qbHub friendsColumn" lang={locale}>
        <aside aria-label={friendTitle} className={open ? "friendsList" : "friendsRail"}>
          {open ? !drawer && friendsPanel : (
            <>
              <button className="railToggle" id="friends-toggle" aria-label={t("friendsPanel.expand", { count: available.length, alerts })} aria-expanded="false" onClick={() => toggle(true)}>
                <Users /><span>{compactCount(available.length)}</span>
                {alerts > 0 && <b>{compactCount(alerts)}</b>}
              </button>
              {available.slice(0, 6).map(id => person(id, true))}
              {available.length > 6 && (
                <button className="railMore" aria-label={t("friendsPanel.more", { count: available.length - 6 })} onClick={() => toggle(true)}>
                  {available.length > 105 ? "99+" : "+" + (available.length - 6)}
                </button>
              )}
            </>
          )}
        </aside>
        {mobileTarget && createPortal(
          <button className="friendsTrigger" aria-label={t("friendsPanel.trigger", { count: available.length, alerts })} aria-expanded={drawer} onClick={() => setDrawer(true)}>
            <Users size={18} />{available.length}
            {alerts > 0 && <b>{compactCount(alerts)}</b>}
          </button>, mobileTarget)}
        <dialog ref={dialog} aria-label={friendTitle} onCancel={() => setDrawer(false)}
          onClick={e => { if (e.clientX < e.currentTarget.getBoundingClientRect().left && e.target === e.currentTarget) setDrawer(false); }}
          onTouchStart={e => {
            const touch = e.touches[0];
            start.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchEnd={e => {
            const touch = e.changedTouches[0];
            if (start.current && touch.clientX - start.current.x > 65 && Math.abs(touch.clientY - start.current.y) < 45) setDrawer(false);
            start.current = null;
          }}>
          {drawer && friendsPanel}
        </dialog>
      </div>
    </div>
  );
}
