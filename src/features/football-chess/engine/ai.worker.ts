/// <reference lib="webworker" />
import { botPlan } from "./engine";
import type { AiRequest, AiResponse } from "./aiClient";

// The computer plans its round off the main thread: { id, s, opts } in, { id, plan } out.
self.onmessage = (e: MessageEvent<AiRequest>) => {
  const d = e.data;
  let plan: AiResponse["plan"];
  try { plan = botPlan(d.s, d.side, d.opts); } catch { plan = { moves: [] }; }
  (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id: d.id, plan } satisfies AiResponse);
};
