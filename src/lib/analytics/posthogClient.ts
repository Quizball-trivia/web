import type { PostHog } from 'posthog-js';
import { keepLoading } from '@/lib/recovery/keepLoading';

type Task = (client: PostHog) => void;

const MAX_WAITING = 500;
/** A page in the background never paints; its analytics still start. */
const PAINT_LIMIT_MS = 1_000;

let client: PostHog | null = null;
/** What to do once the SDK is here, in order. Null: this page collects nothing, so nothing is kept. */
let waiting: Task[] | null = null;

function afterFirstPaint(): Promise<void> {
  return new Promise((resolve) => {
    const limit = window.setTimeout(resolve, PAINT_LIMIT_MS);
    requestAnimationFrame(() => window.setTimeout(() => {
      window.clearTimeout(limit);
      resolve();
    }, 0));
  });
}

/** Fetches the SDK once the first screen is painted, so it never delays the page. Calls made before that wait for it. */
export async function startPostHog(init: Task): Promise<void> {
  if (client || waiting) return;
  waiting = [];
  await afterFirstPaint();
  const { default: loaded } = await keepLoading(() => import('posthog-js'));
  try {
    init(loaded);
  } catch (error) {
    console.error('PostHog initialization error:', error);
    waiting = null;
    return;
  }
  const tasks = waiting ?? [];
  waiting = null;
  client = loaded;
  for (const task of tasks) {
    try {
      task(loaded);
    } catch (error) {
      console.error('PostHog queued call error:', error);
    }
  }
}

/** Runs `task` with the SDK: now, or as soon as it has loaded. */
export function withPostHog(task: Task): void {
  if (client) task(client);
  else if (waiting && waiting.length < MAX_WAITING) waiting.push(task);
}

/** `run`'s answer, or `fallback` when it fails, or when the SDK is off or takes longer than `limitMs` to arrive. */
export function askPostHog<T>(limitMs: number, fallback: T, run: (client: PostHog) => Promise<T>): Promise<T> {
  const ask = async (loaded: PostHog): Promise<T> => {
    try {
      return await run(loaded);
    } catch (error) {
      console.error('PostHog question error:', error);
      return fallback;
    }
  };
  if (client) return ask(client);
  if (!waiting) return Promise.resolve(fallback);
  return new Promise((resolve) => {
    let expired = false;
    const limit = setTimeout(() => {
      expired = true;
      resolve(fallback);
    }, limitMs);
    withPostHog((loaded) => {
      if (expired) return;
      clearTimeout(limit);
      void ask(loaded).then(resolve);
    });
  });
}
