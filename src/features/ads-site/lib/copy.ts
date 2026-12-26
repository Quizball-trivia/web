/**
 * Words that describe the product: what each placement is, where it shows, how it is counted. Which placements are
 * on sale is the catalogue's decision: nothing here lists them, the words are looked up by the ids it sends. Every number an
 * advertiser pays for or is told to expect (traffic, prices per 1,000, estimates) comes from the API instead.
 */
import type { CampaignStatus, Goal, LedgerRow, PaceState, Role } from "../api/adsTypes";

export type SceneId = "k-q" | "k-attack" | "k-goal" | "k-pens" | "k-search" | "sky" | "ttt" | "m-q" | "m-goal" | "m-sky";

export type PlacementCopy = {
  id: string;
  name: string;
  goals: Goal[];
  line: string;
  where: string;
  counted: string;
  spec: string;
  scenes: SceneId[];
};

export const PLACEMENT_COPY: Record<string, PlacementCopy> = {
  boards: {
    id: "boards", name: "Stadium boards", goals: ["seen"],
    line: "Your brand on the LED boards round the pitch, in every match on a stadium stage.",
    where: "Kick Off, Tic Tac Toe, Sky Shot, friend rooms and the matchmaking stadium.",
    counted: "One viewable impression per game screen: at least half of one of your board panels in view and facing the camera for one continuous second. Later appearances on the same screen are reported as times shown and are not charged.",
    spec: "Image 1392 × 240 px (5.8 : 1), PNG or JPG, or type your name and we set it. No sound, no click.",
    scenes: ["k-q", "k-goal", "sky", "ttt", "k-pens", "k-search", "m-q", "m-goal", "m-sky"],
  },
  queue: {
    id: "queue", name: "Matchmaking screen", goals: ["seen", "moment"],
    line: "“Finding your opponent, with Brand” while a person waits for a match.",
    where: "The search screen before ranked Kick Off, Tic Tac Toe and Auction.",
    counted: "One impression each time the search screen is shown for at least one second.",
    spec: "Brand name (up to 18 letters) and a logo, 600 × 200 px on a transparent background.",
    scenes: ["k-search"],
  },
  result: {
    id: "result", name: "Full-time card", goals: ["visit", "moment"],
    line: "A card on the result screen after the final whistle. The one placement a person can tap.",
    where: "The result screen of every finished match. Brands take turns on it.",
    counted: "One impression when the card is at least half on screen for one second. Taps and code copies are counted too.",
    spec: "Headline up to 40 letters, one line up to 70, optional offer code, a link, a logo 240 × 240 px.",
    scenes: [],
  },
  daily: {
    id: "daily", name: "Daily game partner", goals: ["moment"],
    line: "“Today’s Football Grid, with Brand” on a daily game and on its share card.",
    where: "One of the three biggest daily games (Football Grid, Connections, Who Am I?).",
    counted: "One impression per play of the daily game.",
    spec: "Brand name and a logo, 600 × 200 px on a transparent background.",
    scenes: [],
  },
  home: {
    id: "home", name: "Home billboard", goals: ["visit", "seen"],
    line: "A wide tile on the play page, where every session starts.",
    where: "The play page on web and in the app. Brands take turns on it.",
    counted: "One impression when the tile is at least half on screen for one second. Taps are counted.",
    spec: "Image 1200 × 300 px, headline up to 40 letters, a link.",
    scenes: [],
  },
  tifo: {
    id: "tifo", name: "Kick-off tifo", goals: ["seen", "moment"],
    line: "The crowd holds up cards that spell your name as the match kicks off.",
    where: "The stand behind the players at kick-off in Kick Off, the 1v1 ranked match.",
    counted: "One impression per match in which the tifo was raised and on screen.",
    spec: "Up to 15 letters and two colours. We build it and send you a preview within one working day.",
    scenes: ["k-attack"],
  },
};

export function placementCopy(id: string, fallbackName?: string): PlacementCopy {
  return PLACEMENT_COPY[id] ?? {
    id, name: fallbackName ?? id, goals: [],
    line: "", where: "", counted: "", spec: "", scenes: [],
  };
}

/** Built with us and priced by proposal: they are not in the self-serve catalogue. */
export type CustomDeal = { id: string; name: string; line: string; where: string; counted: string; spec: string };
export const CUSTOM_DEALS: CustomDeal[] = [
  {
    id: "pack", name: "Brand question pack",
    line: "A labelled set of questions about your world, playable in friend rooms and as a daily special.",
    where: "Friend rooms and a daily special. Never in ranked matches.",
    counted: "Plays, completions and code redemptions.",
    spec: "Written with our content team in about five working days.",
  },
  {
    id: "cup", name: "Sponsored cup",
    line: "A weekend tournament in your name, with your prize, your boards and your tifo in every tie.",
    where: "A named cup on the events page, with every placement above inside it.",
    counted: "Entrants, matches played, people reached, and each agreed item ticked off.",
    spec: "Planned with our team. Prizes in kind are welcome.",
  },
  {
    id: "kit", name: "Kit drop",
    line: "A free kit in your colours that people claim in the store and wear in their matches.",
    where: "The store, the locker and every match its owners play.",
    counted: "Claims, people wearing it, matches played in it.",
    spec: "Designed with our art team. No club crests or league marks.",
  },
];

export const GOALS: { id: Goal; name: string; line: string; metric: string }[] = [
  { id: "seen", name: "Be seen in the stadium", line: "Brand awareness. Your name on the pitch while people play.", metric: "People reached and time on screen" },
  { id: "moment", name: "Own a moment", line: "One named moment that belongs to you and nobody else.", metric: "Times shown and people reached" },
  { id: "visit", name: "Send people to you", line: "A tap, a code or a visit after the final whistle.", metric: "Taps and code copies" },
];

export type Industry = { id: string; name: string; blocked?: string };
export const INDUSTRIES: Industry[] = [
  { id: "telecom", name: "Telecom and internet" }, { id: "retail", name: "Retail and e-commerce" },
  { id: "food", name: "Food, drinks and delivery" }, { id: "sport", name: "Sportswear and equipment" },
  { id: "bank", name: "Banking and payments" }, { id: "auto", name: "Cars and mobility" },
  { id: "media", name: "Media, games and streaming" }, { id: "travel", name: "Travel" },
  { id: "betting", name: "Betting and gambling", blocked: "We cannot run betting or gambling advertising in the self-serve tool: it is banned or tightly licensed in most of our markets. Talk to us and we will tell you what is possible in your country." },
  { id: "alcohol", name: "Alcohol, tobacco or vaping", blocked: "We do not run alcohol, tobacco or vaping advertising. Our audience includes under-18s." },
  { id: "crypto", name: "Crypto and trading", blocked: "We do not run crypto or trading advertising in the self-serve tool. Talk to us if you are a licensed firm." },
  { id: "other", name: "Something else" },
];

export type Tone = "mute" | "warn" | "info" | "good" | "bad";
export const CAMPAIGN_STATUS: Record<CampaignStatus, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "mute" },
  review: { label: "In review", tone: "warn" },
  scheduled: { label: "Scheduled", tone: "info" },
  running: { label: "Running", tone: "good" },
  paused: { label: "Paused", tone: "mute" },
  done: { label: "Finished", tone: "mute" },
  rejected: { label: "Changes needed", tone: "bad" },
  cancelled: { label: "Cancelled", tone: "mute" },
};

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Account owner",
  manager: "Campaign manager",
  creative: "Creative only",
  billing: "Billing only",
  viewer: "View only",
};
export const ROLE_HELP: Record<Role, string> = {
  owner: "Everything, including people and billing.",
  manager: "Builds, submits and pauses campaigns. Sees reports. No billing.",
  creative: "Uploads and edits creatives. Cannot submit or spend.",
  billing: "Top-ups, invoices and tax details.",
  viewer: "Reports, nothing else. Good for an agency client.",
};

export const can = {
  campaigns: (role: Role) => role === "owner" || role === "manager",
  creatives: (role: Role) => role === "owner" || role === "manager" || role === "creative",
  billing: (role: Role) => role === "owner" || role === "billing",
  team: (role: Role) => role === "owner",
};

/** How the budget is doing against an even spread over the dates, in plain words. */
export const PACE: Record<PaceState, { label: string; tone: Tone; line: string }> = {
  not_started: { label: "Not started", tone: "mute", line: "Nothing is shown before the first day." },
  ahead: { label: "Ahead", tone: "info", line: "More impressions than an even spread over the dates. Delivery slows down so the budget lasts to the last day." },
  on_track: { label: "On track", tone: "good", line: "Close to an even spread over the dates. At this rate the budget is used by the last day." },
  behind: { label: "Behind", tone: "warn", line: "Fewer impressions than an even spread over the dates. If the audience stays this size, part of the budget will not be used and goes back to your balance." },
  finished: { label: "Finished", tone: "mute", line: "The campaign has ended. What was not spent went back to your balance." },
};

export const LEDGER_LABEL: Record<string, string> = {
  topup: "Top-up",
  pilot_credit: "Pilot credit",
  match_credit: "First top-up matched by QuizBall",
  goodwill_credit: "Credit from QuizBall",
  // Written only under the earlier weekly prices; kept so old rows still read.
  shortfall_credit: "Delivery credit",
  hold: "Budget held",
  release: "Returned to your balance",
  refund: "Refund",
  credit_expiry: "Credit expired",
};

/** One line of the billing activity. The settlement's own note ("Unspent budget returned") says it better than the kind does. */
export function ledgerText(row: Pick<LedgerRow, "kind" | "note">): { label: string; note: string } {
  const label = LEDGER_LABEL[row.kind] ?? "Adjustment";
  // The API writes "Budget held: <campaign>" and "Unspent budget returned: <campaign>": the words before the colon are the label.
  const own = /^(budget held|unspent budget returned)\s*:?\s*(.*)$/i.exec(row.note.trim());
  if (own && row.kind === "hold") return { label: "Budget held", note: own[2] };
  if (own && row.kind === "release" && /^unspent/i.test(own[1])) return { label: "Unspent budget returned", note: own[2] };
  return { label, note: row.note };
}

export const BOARD_COLORS = ["#E4002B", "#1645FF", "#0A7D4F", "#101828", "#FF6C0A", "#7A2BF5", "#FFE500", "#FFFFFF"];
/** Dark lettering on the two light boards, white on the rest. */
export const inkFor = (bg: string) => (["#FFE500", "#FFFFFF"].includes(bg.toUpperCase()) ? "#0B1430" : "#FFFFFF");

export const LEAD_WANTS: { id: string; label: string }[] = [
  { id: "cup", label: "A sponsored cup or event" },
  { id: "pack", label: "A brand question pack" },
  { id: "kit", label: "A kit drop" },
  { id: "tifo", label: "Kick-off tifo" },
  { id: "show", label: "The Monday live show (Georgia)" },
  { id: "year", label: "A season-long partnership" },
];
export const LEAD_BUDGETS = ["Under $1,500", "$1,500 – $5,000", "$5,000 – $15,000", "Over $15,000"];

/** The scene names the game reports with its events (`features/ads/sponsors` in the game): the stadium scenes, then the 2D screens. */
export const GAME_LABEL: Record<string, string> = {
  kickoff: "Kick Off", "tic-tac-toe": "Tic Tac Toe", "sky-shot": "Sky Shot", stage: "Other stadium games",
  search: "Matchmaking screen", "full-time": "Full-time screen", play: "Play page", daily: "Daily games",
};
export const DEVICE_LABEL: Record<string, string> = { phone: "Phone", computer: "Computer", tablet: "Tablet" };

/** "room_zone_match" → "Room zone match" for keys the lists above do not name. */
export function labelFor(key: string, known: Record<string, string>): string {
  if (known[key]) return known[key];
  const text = key.replace(/[_-]+/g, " ").trim();
  return text ? text[0].toUpperCase() + text.slice(1) : "Other";
}
