import { botPlan } from "./engine";
import type { BotOptions, MatchState, Plan } from "./types";

export interface AiRequest { id: number; s: MatchState; side: number; opts: BotOptions }
export interface AiResponse { id: number; plan: Plan }

const TIMEOUT_MS = 9000;

const onMainThread = (s: MatchState, side: number, opts: BotOptions): Plan => {
  try { return botPlan(s, side, opts); } catch { return { moves: [] }; }
};

/**
 * Asks the computer for its plan in a Web Worker. If the worker can't start, errors or takes longer than 9 s, it is dropped
 * and every waiting request (and every later one) is answered on the main thread instead.
 */
export class AiClient {
  private worker: Worker | null = null;
  private nextId = 0;
  private waits = new Map<number, { res: (p: Plan) => void; req: Omit<AiRequest, "id">; to: ReturnType<typeof setTimeout> }>();

  constructor(useWorker = true) {
    if (!useWorker || typeof window === "undefined" || typeof Worker === "undefined") return;
    try {
      this.worker = new Worker(new URL("./ai.worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = (e: MessageEvent<AiResponse>) => {
        const w = this.waits.get(e.data.id);
        if (!w) return;
        this.waits.delete(e.data.id);
        clearTimeout(w.to);
        w.res(e.data.plan);
      };
      this.worker.onerror = (ev) => { ev.preventDefault?.(); this.drop(); };
    } catch {
      this.worker = null;
    }
  }

  get usesWorker() { return this.worker !== null; }

  plan(s: MatchState, side: number, opts: BotOptions): Promise<Plan> {
    return new Promise((res) => {
      if (!this.worker) { setTimeout(() => res(onMainThread(s, side, opts)), 20); return; }
      const id = ++this.nextId;
      const req = { s, side, opts };
      this.waits.set(id, { res, req, to: setTimeout(() => { if (this.waits.has(id)) this.drop(); }, TIMEOUT_MS) });
      try { this.worker.postMessage({ id, ...req } satisfies AiRequest); } catch { this.drop(); }
    });
  }

  private drop() {
    try { this.worker?.terminate(); } catch { /* already gone */ }
    this.worker = null;
    for (const [id, w] of this.waits) {
      this.waits.delete(id);
      clearTimeout(w.to);
      setTimeout(() => w.res(onMainThread(w.req.s, w.req.side, w.req.opts)), 20);
    }
  }

  dispose() {
    for (const w of this.waits.values()) clearTimeout(w.to);
    this.waits.clear();
    try { this.worker?.terminate(); } catch { /* already gone */ }
    this.worker = null;
  }
}
