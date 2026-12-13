import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";

/**
 * The clinic an AI call is made for, so its usage row (src/lib/ai-usage.ts)
 * can be attributed without threading an id through every feature function.
 */
const store = new AsyncLocalStorage<string>();

export function withAiClinic<T>(clinicId: string, fn: () => Promise<T>): Promise<T> {
  return store.run(clinicId, fn);
}

export function currentAiClinic(): string | null {
  return store.getStore() ?? null;
}
