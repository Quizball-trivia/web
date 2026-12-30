import type { QueryClient } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/config";
import { apiFetch } from "@/lib/api/client";
import { getSocket } from "@/lib/realtime/socket-client";

/**
 * Marks every player's name on the page as a person or a computer player, for an account the server lets ask
 * (`account_kinds` in its own profile). Nobody else's page loads this file.
 *
 * Names are drawn in over a hundred places, so none of them is changed: whatever the server sends is read for ids that
 * come with a name, the server is asked about those ids, and each element whose text is such a name gets an attribute
 * that a style rule turns into the mark. React's own nodes and text are never touched.
 */

export type Kind = "person" | "computer";
type Ask = (ids: string[]) => Promise<{ people: string[]; computers: string[] }>;

const ATTRIBUTE = "data-account-kind";
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const ID_KEYS = ["userId", "user_id", "playerId", "player_id", "id"];
const NAME_KEYS = ["username", "nickname", "displayName", "display_name"];
/** Fields that carry another player beside the object's own. */
const PREFIXES = ["opponent", "friend", "from", "to", "sender", "winner", "host"];
const ASK_AT_ONCE = 100;
const ASK_AFTER_MS = 80;
const MARK_AFTER_MS = 250;
const RETRY_MS = 5_000;

/** Every id that comes with a name in a payload. An id of null: a seat with a name but no account behind it. */
export function namedIds(payload: unknown, found: (id: string | null, name: string) => void): void {
  const seen = new Set<object>();
  const left: unknown[] = [payload];
  while (left.length > 0) {
    const value = left.pop();
    if (typeof value !== "object" || value === null || seen.has(value)) continue;
    seen.add(value);
    if (Array.isArray(value)) {
      left.push(...value);
      continue;
    }
    const record = value as Record<string, unknown>;
    const text = (keys: string[]) => keys.map((key) => record[key]).find((v): v is string => typeof v === "string" && v.trim() !== "");
    const uuid = (keys: string[]) => keys.map((key) => record[key]).find((v): v is string => typeof v === "string" && UUID.test(v));
    const name = text(NAME_KEYS);
    if (name) {
      const seatOfNobody = record.userId === null && typeof record.seatId === "string";
      const id = seatOfNobody ? null : uuid(ID_KEYS);
      if (id !== undefined) found(id, name.trim());
    }
    for (const prefix of PREFIXES) {
      const id = uuid([`${prefix}Id`, `${prefix}_id`, `${prefix}UserId`, `${prefix}_user_id`]);
      const its = id && text([`${prefix}Username`, `${prefix}_username`, `${prefix}Nickname`, `${prefix}_nickname`, `${prefix}Name`, `${prefix}_name`, `${prefix}DisplayName`]);
      if (id && its) found(id, its.trim());
    }
    left.push(...Object.values(record));
  }
}

export interface Marker {
  read: (payload: unknown) => void;
  stop: () => void;
}

/** Keeps the marks on `root` right as names arrive and the page changes. */
export function startMarker(root: HTMLElement, selfId: string, ask: Ask): Marker {
  const kinds = new Map<string, Kind | null>();
  const idsByName = new Map<string, Set<string>>();
  const nameless = new Set<string>();
  /** Names the account itself goes by: another player with the same one must not get its own name marked. */
  const ownNames = new Set<string>();
  const wanted = new Set<string>();
  const asked = new Set<string>();
  const marked = new Set<Element>();
  let askTimer: ReturnType<typeof setTimeout> | null = null;
  let markTimer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;

  /** Nothing while it is not known, or when players of both kinds go by the name. */
  const kindOf = (name: string): Kind | null => {
    if (ownNames.has(name)) return null;
    const all = new Set<Kind>(nameless.has(name) ? ["computer"] : []);
    for (const id of idsByName.get(name) ?? []) {
      const kind = kinds.get(id);
      if (kind) all.add(kind);
    }
    return all.size === 1 ? [...all][0] : null;
  };

  const mark = () => {
    markTimer = null;
    if (stopped) return;
    const now = new Map<Element, Kind>();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.nodeValue?.trim();
      const parent = node.parentElement;
      if (!text || !parent) continue;
      const kind = kindOf(text) ?? (text.startsWith("@") ? kindOf(text.slice(1)) : null);
      if (kind) now.set(parent, kind);
    }
    for (const element of marked) if (!now.has(element)) element.removeAttribute(ATTRIBUTE);
    marked.clear();
    for (const [element, kind] of now) {
      if (element.getAttribute(ATTRIBUTE) !== kind) element.setAttribute(ATTRIBUTE, kind);
      marked.add(element);
    }
  };
  const markSoon = () => {
    if (!stopped) markTimer ??= setTimeout(mark, MARK_AFTER_MS);
  };

  const askSoon = (after = ASK_AFTER_MS) => {
    if (!stopped) askTimer ??= setTimeout(() => void send(), after);
  };
  const send = async () => {
    askTimer = null;
    const ids = [...wanted].slice(0, ASK_AT_ONCE);
    if (ids.length === 0) return;
    for (const id of ids) {
      wanted.delete(id);
      asked.add(id);
    }
    try {
      const { people, computers } = await ask(ids);
      for (const id of ids) kinds.set(id, null);
      for (const id of people) kinds.set(id, "person");
      for (const id of computers) kinds.set(id, "computer");
      markSoon();
      if (wanted.size > 0) askSoon();
    } catch {
      ids.forEach((id) => wanted.add(id));
      askSoon(RETRY_MS);
    } finally {
      ids.forEach((id) => asked.delete(id));
    }
  };

  const observer = new MutationObserver(markSoon);
  observer.observe(root, { childList: true, subtree: true, characterData: true });

  return {
    read: (payload) => {
      if (stopped) return;
      namedIds(payload, (given, name) => {
        if (given === null) {
          nameless.add(name);
          return;
        }
        const id = given.toLowerCase();
        if (id === selfId.toLowerCase()) {
          ownNames.add(name);
          return;
        }
        const ids = idsByName.get(name) ?? new Set<string>();
        ids.add(id);
        idsByName.set(name, ids);
        if (!kinds.has(id) && !asked.has(id)) wanted.add(id);
      });
      if (wanted.size > 0) askSoon();
      markSoon();
    },
    stop: () => {
      stopped = true;
      observer.disconnect();
      if (askTimer) clearTimeout(askTimer);
      if (markTimer) clearTimeout(markTimer);
      for (const element of marked) element.removeAttribute(ATTRIBUTE);
      marked.clear();
    },
  };
}

const RULES = `[${ATTRIBUTE}]::before{margin-inline-end:.3em;font-size:.85em;font-style:normal;display:inline-block;transform:none}
[${ATTRIBUTE}="computer"]::before{content:"\\1F916"}
[${ATTRIBUTE}="person"]::before{content:"\\1F7E2"}`;

const askServer: Ask = (ids) =>
  // (Not in the generated API types: the route is there only for the accounts it is for.)
  apiFetch("post", "/api/v1/users/kinds" as never, { body: { ids } } as never) as unknown as ReturnType<Ask>;

/**
 * Reads everything the page is sent from now on, what its queries already hold and the socket messages that came
 * `early`, while this file was loading. Returns what takes it all off again.
 */
export function installMarks(client: QueryClient, selfId: string, early: unknown[] = []): () => void {
  const style = document.createElement("style");
  style.textContent = RULES;
  document.head.append(style);
  const marker = startMarker(document.body, selfId, askServer);

  marker.read(early);
  for (const query of client.getQueryCache().getAll()) marker.read(query.state.data);
  const unsubscribe = client.getQueryCache().subscribe((event) => {
    if (event.type === "updated" && event.action.type === "success") marker.read(event.query.state.data);
  });

  const socket = getSocket();
  const onMessage = (_event: string, ...args: unknown[]) => marker.read(args);
  socket.onAny(onMessage);

  // Screens that read the API without a query.
  const before = window.fetch;
  const reading: typeof window.fetch = async (...args) => {
    const response = await before(...args);
    if (response.ok && response.url.startsWith(API_BASE_URL) && response.headers.get("content-type")?.includes("application/json")) {
      void response.clone().json().then(marker.read, () => undefined);
    }
    return response;
  };
  window.fetch = reading;

  return () => {
    unsubscribe();
    socket.offAny(onMessage);
    // (Left in place if something has wrapped it since: a stopped marker reads nothing.)
    if (window.fetch === reading) window.fetch = before;
    marker.stop();
    style.remove();
  };
}
