/** The open section of the Store lives in the address (`/store#balls`). */

/** Old links: a whole group lands on a slot of it, the toxic shelves on the one they are under. */
export const STORE_ALIAS: Record<string, string> = { kit: "boots", accessories: "earwear", toxic: "toxic-celebrations", "toxic-goals": "toxic-celebrations", "toxic-moments": "toxic-celebrations", "toxic-emotes": "toxic-celebrations" };
const HASH_EVENT = "dressing-room:hash";

export const subscribeStoreHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  window.addEventListener(HASH_EVENT, onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener(HASH_EVENT, onChange);
  };
};
export const readStoreHash = () => {
  const id = decodeURIComponent(window.location.hash.slice(1));
  return STORE_ALIAS[id] ?? id;
};
export function writeStoreHash(id: string) {
  const url = new URL(window.location.href);
  url.hash = STORE_ALIAS[id] ?? id;
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  window.dispatchEvent(new Event(HASH_EVENT));
}

/** To the tabs and the picked section, just under the search bar, past the offers above them. */
export function toStoreRoom() {
  document.querySelector<HTMLElement>("[data-dressing-room]")?.scrollIntoView?.({ block: "start" });
}

/** Opens a section of the Store from anywhere on its page. */
export function openStoreSection(id: string) {
  writeStoreHash(id);
  requestAnimationFrame(toStoreRoom);
}
