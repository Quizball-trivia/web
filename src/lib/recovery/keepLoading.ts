import { isLoadFailure } from "./loadFailure";

const RETRY_MS = 1_000;
const RETRY_MAX_MS = 15_000;

/**
 * For a part the page works without (a pop-up's host, the 3D die): next/dynamic throws a failed download into the page
 * and the whole app is replaced by the error screen. This keeps trying until the connection is back.
 */
export async function keepLoading<T>(load: () => Promise<T>): Promise<T> {
  for (let wait = RETRY_MS; ; wait = Math.min(wait * 2, RETRY_MAX_MS)) {
    try {
      return await load();
    } catch (error) {
      if (!isLoadFailure(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
}
