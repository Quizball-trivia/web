import { beforeEach, describe, expect, it, vi } from "vitest";

/** An in-memory stand-in for the server's intents: one pending id per member + crate, settled once. */
const server = vi.hoisted(() => {
  type Row = { requestId: string; account: string; crateId: string; version: number; status: "pending" | "opened" | "refused"; code?: string };
  const s = {
    rows: [] as Row[],
    coins: new Map<string, number>(),
    charges: 0,
    seq: 0,
    /** Commits, then loses the reply (once per id listed). */
    loseReply: new Set<string>(),
    /** Holds the next open that would run (not a replay) until released. */
    hold: null as Promise<void> | null,
    reset() {
      s.hold = null;
      s.rows = [];
      s.coins = new Map();
      s.charges = 0;
      s.seq = 0;
      s.loseReply = new Set();
    },
  };
  return s;
});

vi.mock("../crates.api", async (orig) => {
  const real = await orig<typeof import("../crates.api")>();
  const receipt = (r: { requestId: string; crateId: string; version: number }, replayed: boolean) => ({
    wallet: {}, receipt: { requestId: r.requestId, crateId: r.crateId, version: r.version, prize: {}, duplicate: false, coinsSpent: 300, coinsBack: 0, coinsToDebt: 0, replayed },
  });
  return {
    ...real,
    createCrateIntent: vi.fn(async (crateId: string, version: number, owner: string) => {
      await Promise.resolve();
      let row = server.rows.find((r) => r.account === owner && r.crateId === crateId && r.status === "pending");
      if (!row) {
        row = { requestId: `id-${++server.seq}`, account: owner, crateId, version, status: "pending" };
        server.rows.push(row);
      }
      return { requestId: row.requestId, crateId, version: row.version };
    }),
    fetchPendingCrates: vi.fn(async (owner: string) =>
      server.rows.filter((r) => r.account === owner && r.status === "pending").map(({ requestId, crateId, version }) => ({ requestId, crateId, version }))),
    openCrate: vi.fn(async (crateId: string, _v: number, requestId: string, owner: string, opts: { replayOnly?: boolean } = {}) => {
      await Promise.resolve();
      const row = server.rows.find((r) => r.requestId === requestId && r.account === owner);
      if (!row) throw new real.CrateOpenError("CONFLICT", "no intent", 409, "intent_required");
      if (row.crateId !== crateId) throw new real.CrateOpenError("request_id_reused", "reused", 409);
      if (row.status === "opened") return receipt(row, true);
      if (row.status === "refused") throw new real.CrateOpenError(row.code!, "refused", 400, null, true);
      if (opts.replayOnly) throw new real.CrateOpenError("CONFLICT", "pending", 409, "intent_pending");
      if (server.hold) {
        const h = server.hold;
        server.hold = null;
        await h;
        // Settled meanwhile by another copy: replay it (the server's intent lock).
        if ((row.status as string) === "opened") return receipt(row, true);
      }
      const coins = server.coins.get(owner) ?? 0;
      if (coins < 300) {
        Object.assign(row, { status: "refused", code: "not_enough_coins" });
        throw new real.CrateOpenError("not_enough_coins", "refused", 400, null, true);
      }
      server.coins.set(owner, coins - 300);
      server.charges++;
      row.status = "opened";
      if (server.loseReply.delete(requestId)) throw new TypeError("Failed to fetch");
      return receipt(row, false);
    }),
  };
});
vi.mock("@/stores/auth.store", () => ({ useAuthStore: { getState: () => ({ status: "authenticated", user: { id: "user-a" } }) } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.resetModules();
  window.localStorage.clear();
  server.reset();
  server.coins.set("user-a", 1000);
});

/** A fresh copy of the module, as in another tab (the server and localStorage are shared). */
const tab = () => import("../crateIntent");

describe("crate opens with server-owned intents", () => {
  it("two tabs confirming the same crate at once get the same id from the server: one charge", async () => {
    const a = await tab();
    vi.resetModules();
    const b = await tab();
    expect(a).not.toBe(b);
    const [ra, rb] = await Promise.all([a.confirmOpen("user-a", "kickoff", 2), b.confirmOpen("user-a", "kickoff", 2)]);
    expect(ra.receipt.requestId).toBe(rb.receipt.requestId);
    expect([ra.receipt.replayed, rb.receipt.replayed].sort()).toEqual([false, true]);
    expect(server.charges).toBe(1);
    expect(server.coins.get("user-a")).toBe(700);
  });

  it("tab B retries while tab A's open of the same id is still in flight: B resumes that id, never a new one; one charge", async () => {
    let release!: () => void;
    server.hold = new Promise<void>((r) => { release = r; });
    const a = await tab();
    const fromA = a.confirmOpen("user-a", "kickoff", 2);
    await vi.waitFor(() => expect(a.sentCrateOpens("user-a").map((i) => i.requestId)).toEqual(["id-1"]));
    vi.resetModules();
    const b = await tab();
    const api = await import("../crates.api");
    const fromB = await b.confirmOpen("user-a", "kickoff", 2);
    release();
    const resA = await fromA;
    expect(fromB.receipt.requestId).toBe("id-1");
    expect(resA.receipt.requestId).toBe("id-1");
    expect([fromB.receipt.replayed, resA.receipt.replayed].sort()).toEqual([false, true]);
    expect(server.charges).toBe(1);
    expect(server.rows).toHaveLength(1);
    expect(vi.mocked(api.createCrateIntent)).toHaveBeenCalledTimes(1);
  });

  it("a known id whose replay check fails without an answer: no new intent is asked for", async () => {
    const m = await tab();
    server.loseReply.add("id-1");
    await expect(m.confirmOpen("user-a", "kickoff", 2)).rejects.toThrow();
    const api = await import("../crates.api");
    vi.mocked(api.openCrate).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(m.confirmOpen("user-a", "kickoff", 2)).rejects.toThrow("Failed to fetch");
    expect(vi.mocked(api.createCrateIntent)).toHaveBeenCalledTimes(1);
    expect(server.charges).toBe(1);
  });

  it("one in flight per crate per tab: a second confirm joins the first", async () => {
    const m = await tab();
    const [x, y] = [m.confirmOpen("user-a", "kickoff", 2), m.confirmOpen("user-a", "kickoff", 2)];
    expect(x).toBe(y);
    await x;
    expect(server.charges).toBe(1);
  });

  it("a paid open whose reply was lost: the next confirm returns that receipt, nothing new is opened", async () => {
    const m = await tab();
    server.loseReply.add("id-1");
    await expect(m.confirmOpen("user-a", "kickoff", 2)).rejects.toThrow("Failed to fetch");
    expect(m.sentCrateOpens("user-a").map((i) => i.requestId)).toEqual(["id-1"]);
    const again = await m.confirmOpen("user-a", "kickoff", 2);
    expect(again.receipt).toMatchObject({ requestId: "id-1", replayed: true });
    expect(server.charges).toBe(1);
    expect(server.rows).toHaveLength(1);
    expect(m.sentCrateOpens("user-a")).toEqual([]);
  });

  it("a receipt is kept for recovery until its card turns; a new open of that crate meanwhile is a new one", async () => {
    const m = await tab();
    const first = await m.confirmOpen("user-a", "kickoff", 2);
    expect(m.sentCrateOpens("user-a")).toEqual([]);
    vi.resetModules();
    const later = await tab();
    expect((await later.recoverOpens("user-a", false)).map((r) => r.receipt)).toEqual([expect.objectContaining({ requestId: first.receipt.requestId, replayed: true })]);
    const second = await later.confirmOpen("user-a", "kickoff", 2);
    expect(second.receipt).toMatchObject({ requestId: "id-2", replayed: false });
    expect(server.charges).toBe(2);
    later.markRevealed("user-a", "id-1");
    later.markRevealed("user-a", "id-2");
    expect(await later.recoverOpens("user-a", false)).toEqual([]);
  });

  it("storage that refuses writes: the note lives in memory, a retry in the same tab still replays", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
    try {
      const m = await tab();
      server.loseReply.add("id-1");
      await expect(m.confirmOpen("user-a", "kickoff", 2)).rejects.toThrow();
      expect((await m.confirmOpen("user-a", "kickoff", 2)).receipt.replayed).toBe(true);
      expect(server.charges).toBe(1);
    } finally {
      setItem.mockRestore();
    }
  });

  it("a refusal is the server's for good: every copy sees it; the next confirm gets a new id", async () => {
    server.coins.set("user-a", 100);
    const m = await tab();
    await expect(m.confirmOpen("user-a", "kickoff", 2)).rejects.toMatchObject({ code: "not_enough_coins", settled: true });
    server.coins.set("user-a", 1000);
    // A delayed copy of the same id still gets the refusal, and charges nothing.
    const api = await import("../crates.api");
    await expect(api.openCrate("kickoff", 2, "id-1", "user-a")).rejects.toMatchObject({ code: "not_enough_coins" });
    expect(server.charges).toBe(0);
    expect(m.sentCrateOpens("user-a")).toEqual([]);
    expect((await m.confirmOpen("user-a", "kickoff", 2)).receipt.requestId).toBe("id-2");
    expect(server.charges).toBe(1);
  });

  it("recovery where the shelf is off: a never-paid pending open is not run; a paid one with a lost reply is revealed", async () => {
    const m = await tab();
    server.rows.push({ requestId: "id-p", account: "user-a", crateId: "derby", version: 2, status: "pending" });
    server.loseReply.add("id-1");
    await expect(m.confirmOpen("user-a", "kickoff", 2)).rejects.toThrow();
    vi.resetModules();
    const reloaded = await tab();
    const out = await reloaded.recoverOpens("user-a", false);
    expect(out.map((r) => r.receipt.requestId)).toEqual(["id-1"]);
    expect(server.rows.find((r) => r.requestId === "id-p")?.status).toBe("pending");
    expect(server.charges).toBe(1);
  });

  it("recovery where the shelf is usable runs the server's pending open (confirmed, never sent)", async () => {
    server.rows.push({ requestId: "id-p", account: "user-a", crateId: "derby", version: 2, status: "pending" });
    const m = await tab();
    const out = await m.recoverOpens("user-a", true);
    expect(out.map((r) => [r.receipt.requestId, r.receipt.replayed])).toEqual([["id-p", false]]);
    expect(server.charges).toBe(1);
  });

  it("notes are per account: recovery for one never sends another's id", async () => {
    const m = await tab();
    window.localStorage.setItem("qb.crate.sent.user-b", JSON.stringify([{ requestId: "id-b", crateId: "kickoff", version: 2 }]));
    const api = await import("../crates.api");
    await m.recoverOpens("user-a", true);
    expect(vi.mocked(api.openCrate).mock.calls.every((c) => c[3] === "user-a" && c[2] !== "id-b")).toBe(true);
  });
});
